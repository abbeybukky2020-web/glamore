import { Link } from 'react-router-dom';
import { Check, Circle, Clock, Package, Truck, XCircle } from 'lucide-react';
import Badge from '../ui/Badge';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../lib/constants';
import { cn, formatDate, formatNaira } from '../../lib/utils';

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || { label: status, tone: 'neutral' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function PaymentStatusBadge({ status }) {
  const meta = PAYMENT_STATUS_META[status] || { label: status, tone: 'neutral' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const TIMELINE_ICONS = {
  pending_payment: Clock,
  payment: Check,
  processing: Package,
  shipped: Truck,
  delivered: Check,
  cancelled: XCircle,
};

/** Vertical history of everything that has happened to an order. */
export function OrderTimeline({ timeline = [] }) {
  if (!timeline.length) return null;
  return (
    <ol className="relative space-y-0">
      {timeline.map((entry, index) => {
        const Icon = TIMELINE_ICONS[entry.status] || Circle;
        const last = index === timeline.length - 1;
        const cancelled = entry.status === 'cancelled';
        return (
          <li key={`${entry.status}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span className="absolute left-[1.125rem] top-9 h-[calc(100%-2.25rem)] w-px bg-line" aria-hidden="true" />}
            <span
              className={cn(
                'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-4 ring-white',
                cancelled ? 'bg-red-100 text-red-600' : last ? 'bg-ink text-gold' : 'bg-gold-50 text-gold-700'
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 pt-1">
              <p className="text-sm font-bold text-ink">
                {ORDER_STATUS_META[entry.status]?.label || entry.status}
                {entry.status === 'payment' && <span className="ml-2 text-xs font-semibold text-emerald-700">Payment received</span>}
              </p>
              {entry.note && <p className="mt-0.5 text-sm leading-relaxed text-ink-600">{entry.note}</p>}
              <p className="mt-1 text-xs text-muted">{formatDate(entry.at, { hour: 'numeric', minute: '2-digit' })}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Compact order row used on the customer's orders list. */
export function OrderCard({ order }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const preview = order.items.slice(0, 3);
  return (
    <Link
      to={`/account/orders/${order.id}`}
      className="block rounded-2xl border border-line/80 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lux"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Order</p>
          <p className="mt-0.5 font-display text-lg font-semibold text-ink">{order.orderNumber}</p>
          <p className="mt-0.5 text-xs text-muted">Placed {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <OrderStatusBadge status={order.status} />
          <span className="text-xs text-muted">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-line/70 pt-4">
        <div className="flex items-center gap-2">
          {preview.map((item, index) => (
            <span
              key={`${item.productId}-${item.variantId}-${index}`}
              className="block h-14 w-12 overflow-hidden rounded-lg bg-cream ring-1 ring-line/70"
            >
              {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
            </span>
          ))}
          {order.items.length > preview.length && (
            <span className="flex h-14 w-12 items-center justify-center rounded-lg bg-cream text-xs font-bold text-muted ring-1 ring-line/70">
              +{order.items.length - preview.length}
            </span>
          )}
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Total</p>
          <p className="text-lg font-bold text-ink">{formatNaira(order.total)}</p>
        </div>
      </div>
    </Link>
  );
}

export default OrderStatusBadge;
