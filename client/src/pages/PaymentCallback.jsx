import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Home,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Spinner } from '../components/ui/Loading';
import { paymentApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { formatNaira, getErrorMessage } from '../lib/utils';

const POLL_INTERVAL_MS = 3500;
const MAX_POLLS = 4;

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get('reference') || searchParams.get('trxref') || '';
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  const [state, setState] = useState('verifying'); // verifying | paid | pending | cancelled | error
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState('');
  const polls = useRef(0);
  const timer = useRef(null);

  const verify = useCallback(
    async ({ silent = false } = {}) => {
      if (!reference) {
        setState('error');
        setMessage('No payment reference was provided. If you have already paid, please check your orders.');
        return;
      }
      if (!silent) setState('verifying');
      try {
        const response = await paymentApi.verify(reference);
        const { order: verifiedOrder, paid } = response.data;
        setOrder(verifiedOrder);
        setMessage(response.message || '');

        if (paid) {
          setState('paid');
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          queryClient.invalidateQueries({ queryKey: ['admin'] });
          return;
        }
        if (verifiedOrder.status === 'cancelled') {
          setState('cancelled');
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          return;
        }
        // Payment may still be confirming — poll a few times before asking the customer to retry.
        if (polls.current < MAX_POLLS) {
          polls.current += 1;
          setState('pending');
          timer.current = setTimeout(() => verify({ silent: true }), POLL_INTERVAL_MS);
          return;
        }
        setState('pending');
      } catch (error) {
        setState('error');
        setMessage(getErrorMessage(error, 'We could not verify your payment right now.'));
      }
    },
    [reference, queryClient]
  );

  useEffect(() => {
    polls.current = 0;
    verify();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [verify]);

  const retry = () => {
    polls.current = 0;
    if (timer.current) clearTimeout(timer.current);
    verify();
  };

  const referenceForOrder = order?.id || '';
  const orderLink = referenceForOrder ? `/account/orders/${referenceForOrder}` : '/account/orders';

  return (
    <div className="bg-cream/40 py-12 sm:py-16">
      <div className="container-lux">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-2xl"
        >
          <div className="card-lux overflow-hidden">
            {/* Verifying */}
            {state === 'verifying' && (
              <div className="flex flex-col items-center px-6 py-16 text-center sm:px-10">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                  <Spinner className="h-9 w-9" />
                </div>
                <h1 className="mt-6 font-display text-3xl font-medium text-ink">Confirming your payment…</h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                  Please don&rsquo;t close this page. We&rsquo;re securely verifying your transaction with Paystack.
                </p>
                <div className="mt-8 flex items-center gap-2 text-xs text-muted">
                  <CreditCard className="h-4 w-4 text-gold-600" /> Reference: <span className="font-mono text-ink">{reference || '—'}</span>
                </div>
              </div>
            )}

            {/* Paid */}
            {state === 'paid' && order && (
              <div>
                <div className="flex flex-col items-center bg-gradient-to-b from-emerald-50 to-white px-6 pb-8 pt-12 text-center sm:px-10">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
                  >
                    <CheckCircle2 className="h-10 w-10" />
                  </motion.div>
                  <p className="mt-5 eyebrow text-emerald-700">Payment confirmed</p>
                  <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">Thank you for your order!</h1>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                    Your payment was successful and your order is now being prepared with care. A confirmation email is on its way.
                  </p>
                </div>

                <div className="border-t border-line/80 px-6 py-6 sm:px-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Order number</p>
                      <p className="mt-0.5 font-display text-xl font-semibold text-ink">{order.orderNumber}</p>
                    </div>
                    <Badge tone="green">Paid</Badge>
                  </div>

                  <ul className="mt-5 divide-y divide-line/70 rounded-2xl border border-line/80">
                    {order.items.map((item) => (
                      <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 p-3.5">
                        <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-cream">
                          {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm font-bold text-ink">{item.name}</p>
                          <p className="text-xs text-muted">
                            {item.variantLabel && item.variantLabel !== 'Default' ? `${item.variantLabel} · ` : ''}
                            Qty {item.quantity}
                          </p>
                        </div>
                        <p className="text-sm font-bold text-ink">{formatNaira(item.lineTotal ?? item.unitPrice * item.quantity)}</p>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-5 space-y-2 text-sm">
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
                      <dt className="text-base font-bold text-ink">Total paid</dt>
                      <dd className="font-display text-2xl font-semibold text-ink">{formatNaira(order.payment.amountPaid || order.total)}</dd>
                    </div>
                  </dl>

                  <div className="mt-6 rounded-2xl bg-cream/70 p-4 text-xs leading-relaxed text-ink-600">
                    <span className="font-bold text-ink">Delivering to:</span> {order.shippingAddress.fullName},{' '}
                    {order.shippingAddress.line1}
                    {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}, {order.shippingAddress.city},{' '}
                    {order.shippingAddress.state}.
                  </div>

                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button to={orderLink} variant="primary" size="lg" fullWidth>
                      View order details
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button to="/shop" variant="outline" size="lg" fullWidth>
                      Continue shopping
                    </Button>
                  </div>
                  {!isAuthenticated && (
                    <p className="mt-4 text-center text-xs text-muted">
                      <Link to="/login" state={{ from: orderLink }} className="font-bold text-gold-700 underline-offset-4 hover:underline">
                        Sign in
                      </Link>{' '}
                      to track this order from your account.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Pending */}
            {state === 'pending' && (
              <div className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <Clock className="h-9 w-9" />
                </div>
                <h1 className="mt-6 font-display text-3xl font-medium text-ink">Payment not confirmed yet</h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                  {message ||
                    'We haven\u2019t received confirmation from Paystack yet. If you completed payment, it can take a moment to reflect. Your order is reserved for 30 minutes.'}
                </p>
                {order && (
                  <p className="mt-4 rounded-full bg-cream px-4 py-1.5 text-xs font-semibold text-ink-600">
                    Order {order.orderNumber} · {formatNaira(order.total)}
                  </p>
                )}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  {order?.payment?.authorizationUrl && (
                    <Button href={order.payment.authorizationUrl} variant="gold" size="lg">
                      <CreditCard className="h-4 w-4" /> Complete payment
                    </Button>
                  )}
                  <Button variant="outline" size="lg" onClick={retry}>
                    <RefreshCw className="h-4 w-4" /> Check again
                  </Button>
                </div>
                <Link
                  to={orderLink}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-gold-700 underline-offset-4 hover:underline"
                >
                  Go to my orders <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            {/* Cancelled */}
            {state === 'cancelled' && (
              <div className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <XCircle className="h-9 w-9" />
                </div>
                <h1 className="mt-6 font-display text-3xl font-medium text-ink">Payment not completed</h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                  {message ||
                    'This order was cancelled because payment wasn\u2019t completed in time. Any items you selected have been returned to stock, and you have not been charged.'}
                </p>
                {order && (
                  <p className="mt-4 rounded-full bg-cream px-4 py-1.5 text-xs font-semibold text-ink-600">
                    Order {order.orderNumber}
                  </p>
                )}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button to="/cart" variant="primary" size="lg">
                    <ShoppingBag className="h-4 w-4" /> Return to bag
                  </Button>
                  <Button to="/shop" variant="outline" size="lg">
                    Continue shopping
                  </Button>
                </div>
              </div>
            )}

            {/* Error */}
            {state === 'error' && (
              <div className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <AlertTriangle className="h-9 w-9" />
                </div>
                <h1 className="mt-6 font-display text-3xl font-medium text-ink">We couldn&rsquo;t verify your payment</h1>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                  {message || 'Something went wrong while confirming your transaction.'} If you were charged, your order will
                  still be confirmed automatically — you can check its status in your account at any time.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button variant="primary" size="lg" onClick={retry}>
                    <RefreshCw className="h-4 w-4" /> Try again
                  </Button>
                  <Button to={orderLink} variant="outline" size="lg">
                    View my orders
                  </Button>
                  <Button to="/" variant="ghost" size="lg">
                    <Home className="h-4 w-4" /> Home
                  </Button>
                </div>
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-muted">
            Need help with your order?{' '}
            <Link to="/contact" className="font-bold text-ink underline-offset-4 hover:underline">
              Contact support
            </Link>{' '}
            and quote your order number.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
