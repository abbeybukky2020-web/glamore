import Order from '../../models/Order.js';
import Product from '../../models/Product.js';
import Coupon from '../../models/Coupon.js';
import Settings from '../../models/Settings.js';
import User from '../../models/User.js';
import { env } from '../../config/env.js';
import { initializeTransaction } from '../../config/paystack.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import ApiError, { badRequest, notFound } from '../../utils/ApiError.js';
import {
  formatOrderNumber,
  generateReference,
  paginationMeta,
  parsePagination,
  roundMoney,
} from '../../utils/helpers.js';
import { formatNaira } from '../../services/email.service.js';
import { reserveStock, restockOrderItems } from '../../services/inventory.service.js';
import {
  markOrderPaid,
  notifyOrder,
  releaseOrderStockAndCancel,
} from '../payments/payment.service.js';
import { serializeOrder, serializeTrackedOrder } from './order.serializer.js';

/** Returns a human-readable error message if the coupon cannot be used, otherwise null. */
function couponError(coupon, subtotal, userId) {
  if (!coupon) return 'That coupon code is not valid.';
  if (!coupon.isActive) return 'That coupon is no longer active.';
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) return 'That coupon has expired.';
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return 'That coupon has reached its usage limit.';
  if (subtotal < coupon.minSubtotal) {
    return `This coupon requires a minimum order of ${formatNaira(coupon.minSubtotal)}.`;
  }
  if ((coupon.usedBy || []).some((id) => String(id) === String(userId))) {
    return 'You have already used this coupon.';
  }
  return null;
}

function calculateDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  return roundMoney(Math.min(raw, subtotal));
}

/**
 * POST /api/orders/checkout
 * Validates the bag server-side, reserves stock atomically, creates the order and
 * starts a Paystack transaction. The client never supplies prices or totals.
 */
export const checkout = asyncHandler(async (req, res) => {
  const { items, shippingAddress, couponCode, customerNote, saveAddress } = req.body;
  const settings = await Settings.getSettings();

  // Merge duplicate lines (same product + variant).
  const merged = new Map();
  for (const item of items) {
    const key = `${item.productId}:${item.variantId}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += item.quantity;
    else merged.set(key, { ...item });
  }
  const lines = [...merged.values()];

  // Re-price every line from the database.
  const productIds = [...new Set(lines.map((line) => line.productId))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((product) => [String(product._id), product]));

  const orderItems = [];
  for (const line of lines) {
    const product = productMap.get(line.productId);
    if (!product || !product.isPublished) {
      throw badRequest('One of the items in your bag is no longer available. Please remove it and try again.');
    }
    const variant = product.variants.id(line.variantId);
    if (!variant) {
      throw badRequest(`The selected option for "${product.name}" is no longer available. Please update your bag.`);
    }
    if (line.quantity > 20) throw badRequest('You can order a maximum of 20 units per item.');
    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0]?.url || '',
      variantId: variant._id,
      variantLabel: variant.label,
      sku: variant.sku || '',
      unitPrice: variant.price ?? product.price,
      quantity: line.quantity,
    });
  }

  const itemsTotal = roundMoney(orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  if (itemsTotal <= 0) throw badRequest('Your bag total is invalid.');

  // Coupon
  let coupon = null;
  let discount = 0;
  const code = (couponCode || '').trim().toUpperCase();
  if (code) {
    coupon = await Coupon.findOne({ code }).select('+usedBy');
    const error = couponError(coupon, itemsTotal, req.user._id);
    if (error) throw badRequest(error);
    discount = calculateDiscount(coupon, itemsTotal);
  }

  const qualifiesForFreeShipping = itemsTotal >= settings.freeShippingThreshold;
  const shippingFee = qualifiesForFreeShipping ? 0 : settings.shippingFee;
  const total = roundMoney(Math.max(0, itemsTotal - discount + shippingFee));

  // Reserve stock atomically (rolls back automatically if any item is short).
  await reserveStock(
    orderItems.map((item) => ({
      productId: item.product,
      variantId: item.variantId,
      quantity: item.quantity,
      name: item.name,
      variantLabel: item.variantLabel,
    }))
  );

  const now = new Date();
  const reference = generateReference();
  let order;
  try {
    order = await Order.create({
      orderNumber: formatOrderNumber(now),
      user: req.user._id,
      items: orderItems,
      itemsTotal,
      shippingFee,
      discount,
      total,
      currency: settings.currency || 'NGN',
      coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value } : undefined,
      shippingAddress,
      customerNote: customerNote || '',
      payment: { reference, status: 'pending' },
      status: 'pending_payment',
      timeline: [{ status: 'pending_payment', note: 'Order placed. Awaiting payment confirmation.', at: now }],
      expiresAt: new Date(now.getTime() + env.orderExpiryMinutes * 60 * 1000),
    });
  } catch (error) {
    // Order could not be saved — give the reserved stock back.
    await restockOrderItems(orderItems.map((item) => ({ product: item.product, variantId: item.variantId, quantity: item.quantity }))).catch(
      (restockError) => console.error('Stock release after order failure failed:', restockError)
    );
    throw error;
  }

  notifyOrder(order, { created: true });

  // Optionally save the shipping address to the customer's address book (best effort).
  if (saveAddress) {
    try {
      const user = await User.findById(req.user._id);
      const duplicate = user.addresses.some(
        (address) =>
          address.line1.toLowerCase() === shippingAddress.line1.toLowerCase() &&
          address.city.toLowerCase() === shippingAddress.city.toLowerCase() &&
          address.phone === shippingAddress.phone
      );
      if (user && !duplicate && user.addresses.length < 10) {
        user.addresses.push({
          label: 'Shipping',
          fullName: shippingAddress.fullName,
          phone: shippingAddress.phone,
          line1: shippingAddress.line1,
          line2: shippingAddress.line2 || '',
          city: shippingAddress.city,
          state: shippingAddress.state,
          country: shippingAddress.country || 'Nigeria',
          isDefault: user.addresses.length === 0,
        });
        await user.save();
      }
    } catch (error) {
      console.error('Saving address after checkout failed:', error.message);
    }
  }

  // Free order (coupon covered the entire total): confirm immediately without Paystack.
  if (total <= 0) {
    const paidOrder = (await markOrderPaid(reference, {
      channel: 'free',
      gatewayResponse: 'Free order — covered by coupon',
      amountPaid: 0,
    })) || order;
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: {
        order: serializeOrder(paidOrder),
        authorizationUrl: `${env.clientUrl}/payment/callback?reference=${reference}`,
      },
    });
  }

  // Start the Paystack transaction. If this fails, cancel the order and release stock.
  let initialized;
  try {
    initialized = await initializeTransaction({
      email: req.user.email,
      amountKobo: Math.round(total * 100),
      reference,
      callbackUrl: `${env.clientUrl}/payment/callback`,
      metadata: {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
        userId: String(req.user._id),
      },
    });
  } catch (error) {
    await releaseOrderStockAndCancel(order._id, {
      note: 'We could not start the payment. Your order was cancelled and the items were returned to stock. Please try again.',
      paymentStatus: 'failed',
      gatewayResponse: 'initialization_failed',
    });
    throw error;
  }

  if (!initialized?.authorization_url) {
    await releaseOrderStockAndCancel(order._id, {
      note: 'We could not start the payment. Your order was cancelled and the items were returned to stock. Please try again.',
      paymentStatus: 'failed',
      gatewayResponse: 'initialization_failed',
    });
    throw new ApiError(502, 'Paystack did not return a payment link. Please try again.');
  }

  order.payment.authorizationUrl = initialized.authorization_url;
  order.payment.accessCode = initialized.access_code || '';
  await order.save();

  res.status(201).json({
    success: true,
    message: 'Order created. Redirecting you to secure payment…',
    data: { order: serializeOrder(order), authorizationUrl: initialized.authorization_url },
  });
});

/** GET /api/orders — the signed-in customer's orders. */
export const listMyOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 30 });
  const filter = { user: req.user._id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: { items: orders.map(serializeOrder), pagination: paginationMeta(total, page, limit) },
  });
});

/** GET /api/orders/:id */
export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found.');
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw notFound('Order not found.');
  }
  res.json({ success: true, data: { order: serializeOrder(order) } });
});

/** POST /api/orders/:id/cancel — customer cancels an unpaid order. */
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found.');
  if (String(order.user) !== String(req.user._id)) throw notFound('Order not found.');
  if (order.status !== 'pending_payment') {
    throw badRequest('This order can no longer be cancelled. Please contact support for help.');
  }
  const cancelled = await releaseOrderStockAndCancel(order._id, {
    note: 'Order cancelled by customer.',
    paymentStatus: 'failed',
    gatewayResponse: 'cancelled_by_customer',
  });
  if (!cancelled) throw badRequest('This order can no longer be cancelled. It may have just been paid.');
  res.json({ success: true, message: 'Your order has been cancelled.', data: { order: serializeOrder(cancelled) } });
});

/** POST /api/orders/track — guest-friendly tracking using order number + email. */
export const trackOrder = asyncHandler(async (req, res) => {
  const orderNumber = req.body.orderNumber.toUpperCase();
  const email = req.body.email.toLowerCase();
  const order = await Order.findOne({ orderNumber }).lean();
  if (!order || order.shippingAddress?.email?.toLowerCase() !== email) {
    throw notFound('No order matches that order number and email. Please check and try again.');
  }
  res.json({ success: true, data: { order: serializeTrackedOrder(order) } });
});
