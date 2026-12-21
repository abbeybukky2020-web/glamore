import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Mail,
  MapPin,
  MessageSquarePlus,
  Package,
  Phone,
  RotateCcw,
  Save,
  Truck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { OrderStatusBadge, PaymentStatusBadge, OrderTimeline } from '../../components/order/OrderStatus';
import { ConfirmDialog } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { cn, formatDate, formatNaira, getErrorMessage } from '../../lib/utils';

/** Mirrors the transition rules enforced on the server. */
const NEXT_STATUSES = {
  pending_payment: ['cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const CANCEL_COPY = {
  pending_payment: {
    title: 'Cancel this unpaid order?',
    description: 'The customer will not be charged.',
    confirmLabel: 'Cancel order',
    body: 'The order will be closed, the payment marked as failed and the reserved items returned to stock so other shoppers can buy them.',
  },
  processing: {
    title: 'Cancel this paid order?',
    description: 'This does not refund the customer automatically.',
    confirmLabel: 'Cancel & release stock',
    body: 'The items will be returned to stock and the customer will be notified. Because payment was already received, you must process any refund separately in your Paystack dashboard.',
  },
  shipped: {
    title: 'Cancel this shipped order?',
    description: 'This does not refund the customer automatically.',
    confirmLabel: 'Cancel & release stock',
    body: 'The items will be returned to stock and the customer will be notified. Because payment was already received, you must process any refund separately in your Paystack dashboard.',
  },
};

function SectionCard({ title, icon: Icon, children, className, action }) {
  return (
    <section className={cn('card-lux p-5 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          {Icon && <Icon className="h-4 w-4 text-gold-600" />}
          {title}
        </h3>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function AdminOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'order', id],
    queryFn: () => adminApi.order(id),
  });

  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [note, setNote] = useState('');
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [copied, setCopied] = useState(false);

  // Keep the tracking inputs in sync with saved order data.
  useEffect(() => {
    if (!order) return;
    setCarrier(order.tracking?.carrier || '');
    setTrackingNumber(order.tracking?.number || '');
  }, [order?.id, order?.tracking?.carrier, order?.tracking?.number]);

  const mutation = useMutation({
    mutationFn: (payload) => adminApi.updateOrder(id, payload),
    onSuccess: (updatedOrder, payload) => {
      toast.success(
        payload.status === 'shipped'
          ? `Order marked as shipped${updatedOrder.tracking?.number ? ` — ${updatedOrder.tracking.number}` : ''}.`
          : payload.status === 'delivered'
            ? 'Order marked as delivered.'
            : payload.status === 'cancelled'
              ? 'Order cancelled and stock released.'
              : 'Order updated.'
      );
      setConfirmStatus(null);
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Unable to update this order.'));
      setConfirmStatus(null);
    },
  });

  const copyReference = async () => {
    if (!order?.payment?.reference) return;
    try {
      await navigator.clipboard.writeText(order.payment.reference);
      setCopied(true);
      toast.success('Payment reference copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — please select and copy the reference manually.');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">Order not found</h2>
        <p className="mt-2 text-sm text-muted">This order may have been removed, or the link is incorrect.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/admin/orders" variant="primary">
            Back to orders
          </Button>
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const nextStatuses = NEXT_STATUSES[order.status] || [];
  const canShip = nextStatuses.includes('shipped');
  const canDeliver = nextStatuses.includes('delivered');
  const canCancel = nextStatuses.includes('cancelled');
  const canTrack = ['processing', 'shipped', 'delivered'].includes(order.status);
  const busy = mutation.isPending;
  const pendingStatus = mutation.isPending ? mutation.variables?.status : null;

  const savedCarrier = order.tracking?.carrier || '';
  const savedNumber = order.tracking?.number || '';
  const trackingDirty = carrier.trim() !== savedCarrier || trackingNumber.trim() !== savedNumber;

  const markShipped = () => {
    mutation.mutate({
      status: 'shipped',
      tracking: { carrier: carrier.trim(), number: trackingNumber.trim() },
    });
  };

  const saveTracking = () => {
    if (!trackingDirty) {
      toast.info('Tracking details are already up to date.');
      return;
    }
    mutation.mutate({ tracking: { carrier: carrier.trim(), number: trackingNumber.trim() } });
  };

  const addNote = () => {
    const trimmed = note.trim();
    if (!trimmed) {
      toast.error('Write a note before adding it to the timeline.');
      return;
    }
    mutation.mutate({ note: trimmed });
  };

  const cancelCopy = CANCEL_COPY[order.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All orders
        </Link>
        {order.user?.id && (
          <Link
            to={`/admin/customers?search=${encodeURIComponent(order.user.email || '')}`}
            className="text-xs font-bold text-gold-700 underline-offset-4 hover:underline"
          >
            View customer profile
          </Link>
        )}
      </div>

      {/* Header */}
      <section className="card-lux p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Order</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">{order.orderNumber}</h2>
            <p className="mt-1.5 text-xs text-muted">
              Placed {formatDate(order.createdAt, { hour: 'numeric', minute: '2-digit' })} · Last updated{' '}
              {formatDate(order.updatedAt, { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment.status} />
          </div>
        </div>

        {order.status === 'pending_payment' && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p className="leading-relaxed">
              This order is awaiting payment. Items are reserved
              {order.expiresAt ? ` until ${formatDate(order.expiresAt, { hour: 'numeric', minute: '2-digit' })}` : ''} and are
              released automatically if the customer does not pay in time.
            </p>
          </div>
        )}

        {order.status === 'cancelled' && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="leading-relaxed">
              This order was cancelled. Reserved items were returned to stock.
              {order.payment.status === 'paid' &&
                ' Payment had already been received — remember to process any refund in your Paystack dashboard.'}
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left column */}
        <div className="min-w-0 space-y-6">
          {/* Items */}
          <section className="card-lux overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-4 sm:px-6">
              <h3 className="font-display text-lg font-semibold text-ink">Items</h3>
              <span className="text-xs text-muted">
                {order.items.reduce((sum, item) => sum + item.quantity, 0)} units
              </span>
            </div>
            <ul className="divide-y divide-line/70">
              {order.items.map((item, index) => (
                <li key={`${item.productId}-${item.variantId}-${index}`} className="flex gap-4 px-5 py-4 sm:px-6">
                  <Link
                    to={`/admin/products/${item.productId}`}
                    className="block h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-line/70"
                  >
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <Link
                      to={`/admin/products/${item.productId}`}
                      className="text-sm font-bold leading-snug text-ink transition hover:text-gold-700"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.variantLabel && item.variantLabel !== 'Default' ? `Option: ${item.variantLabel} · ` : ''}
                      {item.sku ? `SKU: ${item.sku} · ` : ''}
                      {formatNaira(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 self-center text-sm font-bold text-ink">
                    {formatNaira(item.lineTotal ?? item.unitPrice * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2.5 border-t border-line/70 bg-cream/40 px-5 py-4 text-sm sm:px-6">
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
                <dd className="font-semibold text-ink">
                  {order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line/70 pt-3">
                <dt className="text-base font-bold text-ink">Total</dt>
                <dd className="font-display text-2xl font-semibold text-ink">{formatNaira(order.total)}</dd>
              </div>
            </dl>
            {order.customerNote && (
              <div className="border-t border-line/70 px-5 py-4 sm:px-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Customer note</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-600">{order.customerNote}</p>
              </div>
            )}
          </section>

          {/* Timeline */}
          <SectionCard title="Order timeline">
            {order.timeline?.length ? (
              <OrderTimeline timeline={order.timeline} />
            ) : (
              <p className="text-sm text-muted">No timeline entries yet.</p>
            )}
          </SectionCard>

          {/* Note */}
          <SectionCard title="Add an internal update" icon={MessageSquarePlus}>
            <Textarea
              label="Timeline note"
              placeholder="e.g. Customer confirmed the delivery address by phone."
              rows={3}
              maxLength={300}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              hint={`${note.length}/300 · Visible to the customer on their order timeline.`}
            />
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={addNote}
              loading={busy && !pendingStatus && Boolean(mutation.variables?.note)}
              disabled={busy || !note.trim()}
            >
              Add note
            </Button>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Next actions */}
          <SectionCard title="Manage order">
            {nextStatuses.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl bg-cream/60 p-4 text-sm text-ink-600">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                <p>
                  {order.status === 'delivered'
                    ? 'This order has been delivered. No further status changes are possible.'
                    : 'This order is cancelled and closed. No further status changes are possible.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {canShip && (
                  <Button variant="primary" fullWidth onClick={markShipped} loading={pendingStatus === 'shipped'} disabled={busy}>
                    <Truck className="h-4 w-4" /> Mark as shipped
                  </Button>
                )}
                {canDeliver && (
                  <Button
                    variant={order.status === 'processing' ? 'outline' : 'primary'}
                    fullWidth
                    onClick={() => setConfirmStatus('delivered')}
                    loading={pendingStatus === 'delivered'}
                    disabled={busy}
                  >
                    <Package className="h-4 w-4" /> Mark as delivered
                  </Button>
                )}
                {canCancel && (
                  <Button
                    variant="ghost"
                    fullWidth
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setConfirmStatus('cancelled')}
                    loading={pendingStatus === 'cancelled'}
                    disabled={busy}
                  >
                    <XCircle className="h-4 w-4" /> Cancel order
                  </Button>
                )}
                {canShip && (
                  <p className="pt-1 text-xs leading-relaxed text-muted">
                    Add the courier and tracking number below before marking as shipped, or update them at any time while the
                    order is in transit.
                  </p>
                )}
              </div>
            )}
          </SectionCard>

          {/* Tracking */}
          {canTrack && (
            <SectionCard title="Tracking details" icon={Truck}>
              <div className="space-y-4">
                <Input
                  label="Courier / carrier"
                  placeholder="e.g. DHL, GIG Logistics, Kwik"
                  value={carrier}
                  onChange={(event) => setCarrier(event.target.value)}
                  maxLength={80}
                  disabled={busy}
                />
                <Input
                  label="Tracking number"
                  placeholder="e.g. 1234567890"
                  value={trackingNumber}
                  onChange={(event) => setTrackingNumber(event.target.value)}
                  maxLength={80}
                  disabled={busy}
                />
                {order.tracking?.shippedAt && (
                  <p className="text-xs text-muted">Shipped on {formatDate(order.tracking.shippedAt, { hour: 'numeric', minute: '2-digit' })}</p>
                )}
                {order.tracking?.deliveredAt && (
                  <p className="text-xs text-muted">
                    Delivered on {formatDate(order.tracking.deliveredAt, { hour: 'numeric', minute: '2-digit' })}
                  </p>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={saveTracking}
                  loading={busy && !pendingStatus && Boolean(mutation.variables?.tracking)}
                  disabled={busy || !trackingDirty}
                >
                  <Save className="h-3.5 w-3.5" /> Save tracking
                </Button>
              </div>
            </SectionCard>
          )}

          {/* Customer & delivery */}
          <SectionCard title="Customer & delivery" icon={MapPin}>
            <div className="space-y-0.5 text-sm text-ink-600">
              <p className="font-bold text-ink">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}
              </p>
              <p>{order.shippingAddress.country || 'Nigeria'}</p>
              <p className="flex items-center gap-1.5 pt-2 text-xs">
                <Phone className="h-3.5 w-3.5 text-gold-600" />
                <a href={`tel:${order.shippingAddress.phone}`} className="hover:underline">
                  {order.shippingAddress.phone}
                </a>
              </p>
              <p className="flex items-center gap-1.5 text-xs">
                <Mail className="h-3.5 w-3.5 text-gold-600" />
                <a href={`mailto:${order.shippingAddress.email}`} className="break-all hover:underline">
                  {order.shippingAddress.email}
                </a>
              </p>
              {order.user?.name && (
                <p className="flex items-center gap-1.5 pt-2 text-xs text-muted">
                  <UserIcon className="h-3.5 w-3.5 text-gold-600" /> Account: {order.user.name}
                </p>
              )}
            </div>
          </SectionCard>

          {/* Payment */}
          <SectionCard title="Payment" icon={CreditCard}>
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Status</dt>
                <dd>
                  <PaymentStatusBadge status={order.payment.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Method</dt>
                <dd className="text-right font-semibold capitalize text-ink">
                  {order.payment.channel ? order.payment.channel.replace(/_/g, ' ') : order.payment.provider}
                </dd>
              </div>
              {order.payment.paidAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Paid on</dt>
                  <dd className="text-right font-semibold text-ink">{formatDate(order.payment.paidAt)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Amount paid</dt>
                <dd className="text-right font-bold text-ink">{formatNaira(order.payment.amountPaid || 0)}</dd>
              </div>
              {order.payment.reference && (
                <div>
                  <dt className="text-muted">Reference</dt>
                  <dd className="mt-1 flex items-center gap-2 rounded-lg bg-cream/70 px-3 py-2">
                    <span className="min-w-0 flex-1 break-all font-mono text-xs text-ink-600">{order.payment.reference}</span>
                    <button
                      type="button"
                      onClick={copyReference}
                      className="shrink-0 rounded-full p-1.5 text-ink-400 transition hover:bg-white hover:text-ink"
                      aria-label="Copy payment reference"
                      title={copied ? 'Copied!' : 'Copy reference'}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </dd>
                </div>
              )}
              {order.payment.gatewayResponse && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Gateway response</dt>
                  <dd className="max-w-[180px] truncate text-right text-xs font-semibold text-ink-600" title={order.payment.gatewayResponse}>
                    {order.payment.gatewayResponse}
                  </dd>
                </div>
              )}
              {order.payment.status === 'paid' && order.status === 'processing' && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-800">
                  <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>Refunds are not automatic. If you cancel this paid order, process the refund from your Paystack dashboard.</span>
                </div>
              )}
            </dl>
          </SectionCard>
        </div>
      </div>

      {/* Status confirmations */}
      <ConfirmDialog
        open={confirmStatus === 'delivered'}
        onClose={() => setConfirmStatus(null)}
        onConfirm={() => mutation.mutate({ status: 'delivered' })}
        loading={busy}
        title="Mark this order as delivered?"
        description="The customer will be notified that their order has arrived."
        confirmLabel="Yes, mark delivered"
        tone="primary"
      >
        <p className="text-sm leading-relaxed text-ink-600">
          Order <span className="font-bold text-ink">{order.orderNumber}</span> for {order.shippingAddress.fullName} will be
          marked as delivered. This is the final step and cannot be undone.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmStatus === 'cancelled'}
        onClose={() => setConfirmStatus(null)}
        onConfirm={() => mutation.mutate({ status: 'cancelled' })}
        loading={busy}
        title={cancelCopy?.title || 'Cancel this order?'}
        description={cancelCopy?.description}
        confirmLabel={cancelCopy?.confirmLabel || 'Cancel order'}
      >
        <p className="text-sm leading-relaxed text-ink-600">{cancelCopy?.body}</p>
      </ConfirmDialog>
    </div>
  );
}
