import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Copy, CreditCard, Mail, MapPin, Phone, XCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Loading';
import { OrderStatusBadge, PaymentStatusBadge, OrderTimeline } from '../../components/order/OrderStatus';
import { orderApi } from '../../api/endpoints';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatNaira, getErrorMessage } from '../../lib/utils';

export default function AccountOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderApi.get(id),
  });

  // Live order updates (payment confirmed, admin shipped, etc.).
  useSocketEvent('order:updated', (payload) => {
    if (payload?.orderId === id || payload?.orderId === order?.id) {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    }
  });

  const cancelMutation = useMutation({
    mutationFn: () => orderApi.cancel(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Your order has been cancelled.');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setCancelOpen(false);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setCancelOpen(false);
    },
  });

  const copyOrderNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      toast.success('Order number copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — please select and copy manually.');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">Order not found</h2>
        <p className="mt-2 text-sm text-muted">We couldn&rsquo;t find this order in your account.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/account/orders" variant="primary">
            Back to my orders
          </Button>
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const isPending = order.status === 'pending_payment' && order.payment.status !== 'paid';
  const canPay = isPending && order.payment.status === 'pending' && order.payment.authorizationUrl;

  return (
    <div className="space-y-6">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      {/* Header */}
      <section className="card-lux p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Order number</p>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">{order.orderNumber}</h2>
              <button
                type="button"
                onClick={copyOrderNumber}
                className="rounded-full p-1.5 text-ink-400 transition hover:bg-cream hover:text-ink"
                aria-label="Copy order number"
                title={copied ? 'Copied!' : 'Copy order number'}
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-muted">
              Placed on {formatDate(order.createdAt, { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment.status} />
          </div>
        </div>

        {isPending && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="flex-1">
                <p className="text-sm font-bold text-amber-900">Complete your payment to confirm this order</p>
                <p className="mt-1 text-sm leading-relaxed text-amber-800">
                  {order.expiresAt
                    ? `Your items are reserved until ${formatDate(order.expiresAt, { hour: 'numeric', minute: '2-digit' })}. After that, the order is released automatically.`
                    : 'Complete payment soon to keep your items reserved.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {canPay && (
                    <Button href={order.payment.authorizationUrl} variant="gold">
                      <CreditCard className="h-4 w-4" /> Complete payment
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => refetch()}>
                    I&rsquo;ve paid — refresh status
                  </Button>
                  <Button variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setCancelOpen(true)}>
                    <XCircle className="h-4 w-4" /> Cancel order
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {order.status === 'cancelled' && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="leading-relaxed">
              This order was cancelled and the items were returned to stock. If you completed a payment for it, our team
              will contact you about a refund.
            </p>
          </div>
        )}

        {order.tracking?.number && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-cream/60 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-700">Tracking</p>
              <p className="mt-1 text-sm font-bold text-ink">
                {order.tracking.carrier || 'Courier'} · {order.tracking.number}
              </p>
            </div>
            {order.tracking.shippedAt && (
              <p className="text-xs text-muted">Shipped {formatDate(order.tracking.shippedAt)}</p>
            )}
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Items */}
        <section className="card-lux overflow-hidden">
          <div className="border-b border-line/70 px-6 py-4">
            <h3 className="font-display text-lg font-semibold text-ink">Items in this order</h3>
          </div>
          <ul className="divide-y divide-line/70">
            {order.items.map((item, index) => (
              <li key={`${item.productId}-${item.variantId}-${index}`} className="flex gap-4 p-5">
                <Link to={`/product/${item.slug}`} className="block h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    to={`/product/${item.slug}`}
                    className="text-sm font-bold leading-snug text-ink transition hover:text-gold-700"
                  >
                    {item.name}
                  </Link>
                  {item.variantLabel && item.variantLabel !== 'Default' && (
                    <p className="mt-0.5 text-xs text-muted">Option: {item.variantLabel}</p>
                  )}
                  <p className="mt-0.5 text-xs text-muted">
                    {formatNaira(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-ink">
                  {formatNaira(item.lineTotal ?? item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2.5 border-t border-line/70 bg-cream/40 px-6 py-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-ink">{formatNaira(order.itemsTotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Discount {order.couponCode ? `(${order.couponCode})` : ''}</dt>
                <dd className="font-semibold text-emerald-700">−{formatNaira(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd className="font-semibold text-ink">{order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line/70 pt-3">
              <dt className="text-base font-bold text-ink">Total</dt>
              <dd className="font-display text-2xl font-semibold text-ink">{formatNaira(order.total)}</dd>
            </div>
          </dl>
          {order.customerNote && (
            <div className="border-t border-line/70 px-6 py-4 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Order note</p>
              <p className="mt-1 text-ink-600">{order.customerNote}</p>
            </div>
          )}
        </section>

        {/* Sidebar */}
        <div className="space-y-6">
          <section className="card-lux p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <MapPin className="h-4 w-4 text-gold-600" /> Delivery address
            </h3>
            <div className="mt-3 space-y-0.5 text-sm text-ink-600">
              <p className="font-bold text-ink">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}
              </p>
              <p>{order.shippingAddress.country || 'Nigeria'}</p>
              <p className="flex items-center gap-1.5 pt-2 text-xs">
                <Phone className="h-3.5 w-3.5 text-gold-600" /> {order.shippingAddress.phone}
              </p>
              <p className="flex items-center gap-1.5 text-xs">
                <Mail className="h-3.5 w-3.5 text-gold-600" /> {order.shippingAddress.email}
              </p>
            </div>
          </section>

          <section className="card-lux p-6">
            <h3 className="font-display text-lg font-semibold text-ink">Payment</h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Status</dt>
                <dd>
                  <PaymentStatusBadge status={order.payment.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Method</dt>
                <dd className="text-right font-semibold capitalize text-ink">
                  {order.payment.channel ? order.payment.channel.replace(/_/g, ' ') : 'Paystack'}
                </dd>
              </div>
              {order.payment.paidAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Paid on</dt>
                  <dd className="text-right font-semibold text-ink">{formatDate(order.payment.paidAt)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Reference</dt>
                <dd className="max-w-[170px] truncate font-mono text-xs text-ink-600" title={order.payment.reference}>
                  {order.payment.reference}
                </dd>
              </div>
            </dl>
          </section>

          <section className="card-lux p-6">
            <h3 className="font-display text-lg font-semibold text-ink">Order timeline</h3>
            <div className="mt-4">
              <OrderTimeline timeline={order.timeline} />
            </div>
          </section>
        </div>
      </div>

      <p className="text-center text-xs text-muted">
        Need help with this order?{' '}
        <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
          Contact support
        </Link>{' '}
        and quote {order.orderNumber}.
      </p>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this order?"
        description="This action cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelMutation.isPending}>
              Keep my order
            </Button>
            <Button variant="danger" onClick={() => cancelMutation.mutate()} loading={cancelMutation.isPending}>
              Yes, cancel order
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-600">
          If you haven&rsquo;t completed payment yet, cancelling releases your items back to stock so someone else can
          shop them. You&rsquo;ll need to place a new order if you change your mind.
        </p>
      </Modal>
    </div>
  );
}
