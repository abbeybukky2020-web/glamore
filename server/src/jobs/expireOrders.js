import Order from '../models/Order.js';
import { releaseOrderStockAndCancel } from '../modules/payments/payment.service.js';

/**
 * Cancels unpaid orders whose payment window has elapsed and returns their
 * reserved stock to the catalogue. Safe to run concurrently: stock is released
 * at most once per order.
 */
export async function expirePendingOrders() {
  const expired = await Order.find({ status: 'pending_payment', expiresAt: { $lte: new Date() } })
    .select('_id')
    .limit(50)
    .lean();

  let cancelled = 0;
  for (const { _id } of expired) {
    // eslint-disable-next-line no-await-in-loop
    const result = await releaseOrderStockAndCancel(_id, {
      note: 'Payment window expired. The order was cancelled and the items were returned to stock.',
      paymentStatus: 'failed',
      gatewayResponse: 'expired',
    });
    if (result) cancelled += 1;
  }
  if (cancelled) console.log(`⏱  Cancelled ${cancelled} expired unpaid order(s) and released reserved stock.`);
  return cancelled;
}

export function startJobs() {
  const run = () => {
    expirePendingOrders().catch((error) => console.error('Order expiry job failed:', error));
  };
  const initial = setTimeout(run, 10_000);
  initial.unref?.();
  const timer = setInterval(run, 2 * 60 * 1000);
  timer.unref?.();
  return timer;
}
