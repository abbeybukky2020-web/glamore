import Order from '../../models/Order.js';
import { verifySignature } from '../../config/paystack.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { markOrderPaid, releaseOrderStockAndCancel, verifyAndSyncPayment } from './payment.service.js';
import { serializeOrder } from '../orders/order.serializer.js';

/** POST /api/payments/verify — called by the browser when Paystack redirects back. */
export const verifyPayment = asyncHandler(async (req, res) => {
  const { reference } = req.body;
  const order = await verifyAndSyncPayment(reference, {
    userId: req.user?._id,
    isAdmin: req.user?.role === 'admin',
  });

  const paid = order.payment.status === 'paid';
  res.json({
    success: true,
    message: paid
      ? 'Payment confirmed. Thank you for shopping with GLAMORE!'
      : order.status === 'cancelled'
        ? 'This order was cancelled and no payment was captured.'
        : 'Your payment has not been completed yet. If you have paid, please wait a moment and refresh this page.',
    data: { order: serializeOrder(order), paid },
  });
});

/**
 * POST /api/payments/webhook — Paystack server-to-server notifications.
 * Mounted with express.raw() so the signature can be checked against the exact body bytes.
 */
export const paystackWebhook = async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');

  if (!signature || !verifySignature(raw, signature)) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature.' });
  }

  // Acknowledge immediately so Paystack does not retry needlessly.
  res.status(200).json({ success: true, received: true });

  let event;
  try {
    event = JSON.parse(raw.toString('utf8'));
  } catch {
    return;
  }

  const data = event?.data || {};
  try {
    if (event.event === 'charge.success' && data.reference) {
      const order = await Order.findOne({ 'payment.reference': data.reference });
      if (!order) return;
      if (data.status && data.status !== 'success') return;

      const amountMatches = Number(data.amount) === Math.round(order.total * 100);
      const currencyMatches = (data.currency || 'NGN') === order.currency;
      if (!amountMatches || !currencyMatches) {
        console.error(
          `Webhook mismatch for ${order.orderNumber}: expected ${Math.round(order.total * 100)} ${order.currency}, received ${data.amount} ${data.currency}`
        );
        return;
      }
      await markOrderPaid(data.reference, {
        channel: data.channel,
        gatewayResponse: data.gateway_response,
        amountPaid: order.total,
      });
    } else if (event.event === 'charge.failed' && data.reference) {
      const order = await Order.findOne({ 'payment.reference': data.reference });
      if (order) {
        await releaseOrderStockAndCancel(order._id, {
          note: 'Payment failed. Your order was cancelled and the items have been returned to stock.',
          paymentStatus: 'failed',
          gatewayResponse: data.gateway_response || 'failed',
        });
      }
    }
  } catch (error) {
    console.error(`Webhook processing error (${event?.event}):`, error);
  }
};
