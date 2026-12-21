import Order from '../../models/Order.js';
import Product from '../../models/Product.js';
import Coupon from '../../models/Coupon.js';
import { emitToAdmins, emitToUser } from '../../config/socket.js';
import { verifyTransaction } from '../../config/paystack.js';
import { badRequest, forbidden, notFound } from '../../utils/ApiError.js';
import { reserveStock, restockOrderItems } from '../../services/inventory.service.js';
import { orderConfirmationEmail, sendEmail } from '../../services/email.service.js';

function orderEventPayload(order) {
  return {
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    userId: String(order.user),
    status: order.status,
    paymentStatus: order.payment.status,
    total: order.total,
    updatedAt: order.updatedAt,
  };
}

/** Pushes an order update to the customer's room and the admin room. */
export function notifyOrder(order, { created = false } = {}) {
  const payload = orderEventPayload(order);
  emitToUser(order.user, 'order:updated', payload);
  emitToAdmins(created ? 'order:created' : 'order:updated', payload);
}

/**
 * Marks an order as paid and moves it into processing. Idempotent: calling it twice
 * for the same reference has no additional side effects.
 */
export async function markOrderPaid(reference, info = {}) {
  let order = await Order.findOne({ 'payment.reference': reference });
  if (!order) return null;
  if (order.payment.status === 'paid') return order;

  // Payment arrived after the order was cancelled/expired. Try to honour it by re-reserving stock.
  if (order.status === 'cancelled') {
    let reReserved = false;
    try {
      await reserveStock(
        order.items.map((item) => ({
          productId: item.product,
          variantId: item.variantId,
          quantity: item.quantity,
          name: item.name,
          variantLabel: item.variantLabel,
        }))
      );
      reReserved = true;
    } catch {
      console.warn(`Late payment for ${order.orderNumber}: stock unavailable for reinstatement.`);
    }

    if (!reReserved) {
      const now = new Date();
      const flagged = await Order.findOneAndUpdate(
        { _id: order._id, 'payment.status': { $ne: 'paid' } },
        {
          $set: {
            'payment.status': 'paid',
            'payment.paidAt': now,
            'payment.channel': info.channel || '',
            'payment.gatewayResponse': 'paid_after_cancel',
            'payment.amountPaid': info.amountPaid ?? order.total,
          },
          $push: {
            timeline: {
              status: 'payment',
              note: 'Payment received after the order was cancelled. Stock is unavailable — our team will contact you about a refund.',
              at: now,
            },
          },
        },
        { new: true }
      );
      if (flagged) {
        emitToAdmins('order:paid_after_cancel', { orderId: String(flagged._id), orderNumber: flagged.orderNumber });
        emitToUser(flagged.user, 'order:updated', orderEventPayload(flagged));
      }
      return flagged;
    }

    // Stock was re-reserved: reopen the order and continue with normal fulfilment.
    await Order.updateOne(
      { _id: order._id, 'payment.status': { $ne: 'paid' } },
      { $set: { status: 'pending_payment', stockRestored: false } }
    );
    order = await Order.findById(order._id);
    if (!order || order.payment.status === 'paid') return order;
  }

  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, 'payment.status': { $ne: 'paid' } },
    {
      $set: {
        'payment.status': 'paid',
        'payment.paidAt': now,
        'payment.channel': info.channel || '',
        'payment.gatewayResponse': info.gatewayResponse || '',
        'payment.amountPaid': info.amountPaid ?? order.total,
        status: 'processing',
      },
      $push: {
        timeline: {
          status: 'processing',
          note: 'Payment confirmed. Your order is being prepared with care.',
          at: now,
        },
      },
    },
    { new: true }
  );

  if (!updated) return Order.findById(order._id); // Concurrent confirmation won the race.
  order = updated;

  // Side effects run only once because the atomic update above only succeeds once.
  const bulk = order.items.map((item) => ({
    updateOne: { filter: { _id: item.product }, update: { $inc: { soldCount: item.quantity } } },
  }));
  if (bulk.length) {
    await Product.bulkWrite(bulk).catch((error) => console.error(`soldCount update failed for ${order.orderNumber}:`, error));
  }
  if (order.coupon?.code) {
    await Coupon.updateOne(
      { code: order.coupon.code },
      { $inc: { usedCount: 1 }, $addToSet: { usedBy: order.user } }
    ).catch((error) => console.error(`Coupon usage update failed for ${order.orderNumber}:`, error));
  }

  notifyOrder(order);
  emitToAdmins('order:new', orderEventPayload(order));
  sendEmail({ to: order.shippingAddress.email, ...orderConfirmationEmail(order) }).catch(() => {});
  return order;
}

/**
 * Cancels a pending order, releases its reserved stock and marks the payment as failed.
 * Guarded by `status: 'pending_payment'` so stock is released at most once.
 */
export async function releaseOrderStockAndCancel(orderId, { note, paymentStatus = 'failed', gatewayResponse = '' } = {}) {
  const now = new Date();
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'pending_payment' },
    {
      $set: {
        status: 'cancelled',
        'payment.status': paymentStatus,
        'payment.gatewayResponse': gatewayResponse,
        stockRestored: true,
      },
      $push: {
        timeline: { status: 'cancelled', note: note || 'Order cancelled.', at: now },
      },
    },
    { new: true }
  );
  if (!order) return null;

  try {
    await restockOrderItems(order.items);
  } catch (error) {
    console.error(`Failed to restock order ${order.orderNumber}:`, error);
  }
  notifyOrder(order);
  return order;
}

/**
 * Verifies a payment with Paystack and synchronises the order state.
 * Used by both the browser callback and (indirectly) by the webhook.
 */
export async function verifyAndSyncPayment(reference, { userId, isAdmin = false } = {}) {
  if (!reference || typeof reference !== 'string') throw badRequest('Payment reference is required.');

  const order = await Order.findOne({ 'payment.reference': reference });
  if (!order) throw notFound('We could not find an order for that payment reference.');
  if (!isAdmin && userId && String(order.user) !== String(userId)) {
    throw forbidden('You do not have permission to verify this payment.');
  }

  // Already settled — return as-is (idempotent).
  if (order.payment.status === 'paid') return order;
  // Cancelled/failed orders need no gateway round-trip.
  if (order.status !== 'pending_payment') return order;

  const data = await verifyTransaction(reference);
  const expectedKobo = Math.round(order.total * 100);
  const amountKobo = Number(data.amount);

  if (data.status === 'success') {
    if (amountKobo !== expectedKobo || (data.currency || 'NGN') !== order.currency) {
      console.error(
        `Payment mismatch for ${order.orderNumber}: expected ${expectedKobo} ${order.currency}, received ${amountKobo} ${data.currency}`
      );
      await releaseOrderStockAndCancel(order._id, {
        note: 'Payment could not be verified because the amount did not match. Please contact support if you were debited.',
        paymentStatus: 'failed',
        gatewayResponse: 'amount_mismatch',
      });
      throw badRequest(
        'We could not verify your payment amount. If you were debited, please contact support with your order number.'
      );
    }
    return markOrderPaid(reference, {
      channel: data.channel,
      gatewayResponse: data.gateway_response,
      amountPaid: order.total,
    });
  }

  if (data.status === 'failed') {
    const cancelled = await releaseOrderStockAndCancel(order._id, {
      note: 'Payment failed. Your order was cancelled and the items have been returned to stock.',
      paymentStatus: 'failed',
      gatewayResponse: data.gateway_response || 'failed',
    });
    return cancelled || (await Order.findById(order._id));
  }

  // 'ongoing', 'pending' or 'abandoned': leave stock reserved until the expiry job runs.
  return order;
}
