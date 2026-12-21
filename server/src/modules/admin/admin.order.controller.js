import Order from '../../models/Order.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, parsePagination } from '../../utils/helpers.js';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../utils/constants.js';
import { restockOrderItems } from '../../services/inventory.service.js';
import { orderStatusEmail, sendEmail } from '../../services/email.service.js';
import { notifyOrder } from '../payments/payment.service.js';
import { serializeOrder } from '../orders/order.serializer.js';

const ALLOWED_TRANSITIONS = {
  pending_payment: ['cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

/** GET /api/admin/orders */
export const listAdminOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = {};

  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.paymentStatus && PAYMENT_STATUSES.includes(req.query.paymentStatus)) {
    filter['payment.status'] = req.query.paymentStatus;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      { 'shippingAddress.email': regex },
      { 'shippingAddress.phone': regex },
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email')
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items: orders.map(serializeOrder), pagination: paginationMeta(total, page, limit) },
  });
});

/** GET /api/admin/orders/:id */
export const getAdminOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone isActive createdAt')
    .lean();
  if (!order) throw notFound('Order not found.');
  res.json({ success: true, data: { order: serializeOrder(order) } });
});

/**
 * PATCH /api/admin/orders/:id
 * Moves an order through its lifecycle, manages tracking details and releases
 * reserved stock when an order is cancelled. Invalid transitions are rejected.
 */
export const updateAdminOrder = asyncHandler(async (req, res) => {
  const { status: requestedStatus, tracking, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found.');

  const previousStatus = order.status;
  const target = requestedStatus || order.status;
  const allowed = ALLOWED_TRANSITIONS[previousStatus] || [];

  if (target !== previousStatus && !allowed.includes(target)) {
    throw badRequest(
      `An order that is "${previousStatus.replace(/_/g, ' ')}" cannot be moved to "${target.replace(/_/g, ' ')}".`
    );
  }

  const now = new Date();
  const noteParts = [];

  if (target !== previousStatus) {
    if (target === 'shipped') {
      if (tracking?.carrier?.trim()) order.tracking.carrier = tracking.carrier.trim();
      if (tracking?.number?.trim()) order.tracking.number = tracking.number.trim();
      order.tracking.shippedAt = order.tracking.shippedAt || now;
      noteParts.push(
        order.tracking.number
          ? `Order shipped${order.tracking.carrier ? ` via ${order.tracking.carrier}` : ''} (${order.tracking.number}).`
          : 'Order shipped.'
      );
    } else if (target === 'delivered') {
      order.tracking.deliveredAt = now;
      noteParts.push('Order delivered to the customer.');
    } else if (target === 'cancelled') {
      if (previousStatus === 'pending_payment') {
        order.payment.status = 'failed';
        order.payment.gatewayResponse = 'cancelled_by_admin';
        noteParts.push('Order cancelled by GLAMORE before payment was completed.');
      } else {
        noteParts.push(
          'Order cancelled by GLAMORE. The payment was received — any refund is processed separately via Paystack.'
        );
      }
      if (!order.stockRestored) {
        order.stockRestored = true;
        try {
          await restockOrderItems(order.items);
          noteParts.push('Reserved stock released.');
        } catch (error) {
          order.stockRestored = false;
          throw error;
        }
      }
    }
    order.status = target;
  }

  // Tracking details can be added or corrected while an order is processing or shipped.
  if (tracking && ['processing', 'shipped', 'delivered'].includes(order.status)) {
    let trackingChanged = false;
    if (tracking.carrier !== undefined && tracking.carrier.trim() !== order.tracking.carrier) {
      order.tracking.carrier = tracking.carrier.trim();
      trackingChanged = true;
    }
    if (tracking.number !== undefined && tracking.number.trim() !== order.tracking.number) {
      order.tracking.number = tracking.number.trim();
      trackingChanged = true;
    }
    if (trackingChanged) noteParts.push('Tracking details updated.');
  }

  const extraNote = (note || '').trim();
  if (extraNote) noteParts.push(extraNote);

  const statusChanged = target !== previousStatus;
  if (!statusChanged && noteParts.length === 0) {
    throw badRequest('Nothing to update. Choose a new status, adjust tracking details, or add a note.');
  }

  order.timeline.push({ status: order.status, note: noteParts.filter(Boolean).join(' ') || 'Order updated.', at: now });
  await order.save();

  notifyOrder(order);
  if (statusChanged && ['shipped', 'delivered', 'cancelled'].includes(order.status)) {
    sendEmail({ to: order.shippingAddress.email, ...orderStatusEmail(order, order.status) }).catch(() => {});
  }

  res.json({ success: true, message: 'Order updated successfully.', data: { order: serializeOrder(order) } });
});
