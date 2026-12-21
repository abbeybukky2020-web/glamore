import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Hash, Mail, PackageSearch, Search, Truck } from 'lucide-react';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import { OrderStatusBadge, PaymentStatusBadge, OrderTimeline } from '../components/order/OrderStatus';
import { orderApi } from '../api/endpoints';
import { formatDate, formatNaira, getErrorMessage } from '../lib/utils';

const schema = z.object({
  orderNumber: z.string().trim().min(4, 'Please enter your order number').max(40, 'Order number is too long'),
  email: z.string().trim().min(1, 'Email is required').email('Please enter a valid email address'),
});

export default function TrackOrder() {
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      orderNumber: searchParams.get('order') || '',
      email: searchParams.get('email') || '',
    },
  });

  const onSubmit = async (values) => {
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const tracked = await orderApi.track({ orderNumber: values.orderNumber.trim(), email: values.email.trim() });
      setOrder(tracked);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn\u2019t find that order. Please check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-cream/40 pb-20">
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-10 sm:py-14">
          <nav className="flex items-center gap-1.5 text-xs font-medium text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition hover:text-gold-700">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-ink">Track Order</span>
          </nav>
          <p className="eyebrow mt-6">Order Tracking</p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">Where&rsquo;s my order?</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Enter your order number and the email address you used at checkout to see live status updates.
          </p>
        </div>
      </section>

      <div className="container-lux mt-8 grid gap-8 lg:grid-cols-[400px_minmax(0,1fr)]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card-lux h-fit p-6 sm:p-7">
          <h2 className="font-display text-xl font-semibold text-ink">Find your order</h2>
          <div className="mt-5 space-y-4">
            <Input
              label="Order number"
              required
              placeholder="e.g. GLM-261221-A1B2C3"
              icon={Hash}
              autoCapitalize="characters"
              error={errors.orderNumber?.message}
              {...register('orderNumber')}
            />
            <Input
              label="Email address"
              type="email"
              required
              placeholder="you@example.com"
              icon={Mail}
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth className="mt-6" loading={loading}>
            <Search className="h-4 w-4" /> Track my order
          </Button>

          <p className="mt-5 text-xs leading-relaxed text-muted">
            You&rsquo;ll find your order number in your confirmation email. Signed in?{' '}
            <Link to="/account/orders" className="font-bold text-gold-700 underline-offset-4 hover:underline">
              View all your orders
            </Link>
            .
          </p>
        </form>

        <div>
          {!order ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/70 px-6 py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                <PackageSearch className="h-7 w-7" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-medium text-ink">Your order status will appear here</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                From confirmation to delivery, follow every step of your GLAMORE order in one place.
              </p>
            </div>
          ) : (
            <div className="card-lux overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 p-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Order</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-ink">{order.orderNumber}</p>
                  <p className="mt-1 text-xs text-muted">
                    Placed {formatDate(order.createdAt)} {order.destination ? `· Destination: ${order.destination}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <div className="grid gap-8 p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">Progress</h3>
                  <div className="mt-4">
                    <OrderTimeline timeline={order.timeline} />
                  </div>

                  {order.tracking?.number && (
                    <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line/80 bg-cream/60 p-4">
                      <Truck className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                      <div className="text-sm">
                        <p className="font-bold text-ink">
                          {order.tracking.carrier || 'Courier'} · {order.tracking.number}
                        </p>
                        {order.tracking.shippedAt && (
                          <p className="mt-0.5 text-xs text-muted">Shipped on {formatDate(order.tracking.shippedAt)}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">Items</h3>
                  <ul className="mt-3 space-y-3">
                    {order.items.map((item, index) => (
                      <li key={`${item.name}-${index}`} className="flex items-center gap-3">
                        <span className="block h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                          {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1 block text-sm font-bold text-ink">{item.name}</span>
                          <span className="block text-xs text-muted">
                            {item.variantLabel && item.variantLabel !== 'Default' ? `${item.variantLabel} · ` : ''}Qty {item.quantity}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-5 space-y-2 border-t border-line/70 pt-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted">Subtotal</dt>
                      <dd className="font-semibold text-ink">{formatNaira(order.itemsTotal)}</dd>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-muted">Discount</dt>
                        <dd className="font-semibold text-emerald-700">−{formatNaira(order.discount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-muted">Shipping</dt>
                      <dd className="font-semibold text-ink">{order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-line/70 pt-3">
                      <dt className="font-bold text-ink">Total</dt>
                      <dd className="text-lg font-bold text-ink">{formatNaira(order.total)}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="border-t border-line/70 bg-cream/40 px-6 py-4 text-xs text-muted">
                Need an update?{' '}
                <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  Contact our support team
                </Link>{' '}
                with your order number and we&rsquo;ll be happy to help.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
