import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { FreeShippingProgress } from '../components/layout/CartDrawer';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../hooks/useSettings';
import { useToast } from '../context/ToastContext';
import { formatNaira } from '../lib/utils';

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, count, hasStockIssues, outOfStockItems, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const toast = useToast();

  const threshold = Number(settings.freeShippingThreshold) || 0;
  const qualifies = threshold > 0 ? subtotal >= threshold : true;
  const estimatedShipping = qualifies ? 0 : Number(settings.shippingFee) || 0;
  const estimatedTotal = subtotal + estimatedShipping;
  const canCheckout = items.length > 0 && !hasStockIssues;

  const proceed = () => {
    if (!canCheckout) {
      toast.error('Please remove or adjust out-of-stock items before checking out.');
      return;
    }
    if (!isAuthenticated) {
      toast.info('Please sign in to complete your order.');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="bg-cream/40 pb-20">
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-9 sm:py-12">
          <nav className="flex items-center gap-1.5 text-xs font-medium text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition hover:text-gold-700">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-ink">Shopping Bag</span>
          </nav>
          <h1 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
            Your Shopping Bag {count > 0 && <span className="text-ink-300">({count})</span>}
          </h1>
          <p className="mt-2 text-sm text-muted">Review your pieces before heading to our secure checkout.</p>
        </div>
      </section>

      <div className="container-lux mt-8">
        {items.length === 0 ? (
          <div className="card-lux">
            <EmptyState
              icon={ShoppingBag}
              title="Your bag is feeling light"
              description="Explore the collection and add a few pieces you love — they'll be waiting for you here."
              action={
                <Button to="/shop" variant="primary" size="lg">
                  Start shopping
                  <ArrowRight className="h-4 w-4" />
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Items */}
            <div>
              <div className="hidden rounded-t-2xl border border-b-0 border-line/80 bg-white px-5 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted sm:grid sm:grid-cols-[minmax(0,1fr)_130px_120px]">
                <span>Product</span>
                <span className="text-center">Quantity</span>
                <span className="text-right">Total</span>
              </div>
              <ul className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-soft sm:rounded-t-none sm:shadow-none">
                {items.map((item) => {
                  const out = item.maxStock <= 0;
                  const overStock = !out && item.quantity > item.maxStock;
                  return (
                    <li
                      key={item.key}
                      className="grid gap-4 border-b border-line/70 p-5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_130px_120px] sm:items-center"
                    >
                      {/* Product */}
                      <div className="flex gap-4">
                        <Link
                          to={`/product/${item.slug}`}
                          className="block h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-cream"
                        >
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                          ) : null}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.slug}`}
                            className="line-clamp-2 text-sm font-bold leading-snug text-ink transition hover:text-gold-700"
                          >
                            {item.name}
                          </Link>
                          {item.variantLabel && item.variantLabel !== 'Default' && (
                            <p className="mt-1 text-xs text-muted">
                              {item.optionName || 'Option'}:{' '}
                              <span className="font-semibold text-ink-600">{item.variantLabel}</span>
                            </p>
                          )}
                          <p className="mt-1.5 text-sm font-semibold text-ink">{formatNaira(item.price)}</p>
                          {out ? (
                            <p className="mt-1 text-xs font-semibold text-red-600">
                              This option is out of stock — please remove it.
                            </p>
                          ) : overStock ? (
                            <p className="mt-1 text-xs font-semibold text-amber-700">
                              Only {item.maxStock} available — quantity adjusted to the available stock.
                            </p>
                          ) : item.maxStock <= 3 ? (
                            <p className="mt-1 text-xs font-semibold text-amber-700">Only {item.maxStock} left in stock</p>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 transition hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>

                      {/* Quantity */}
                      <div className="flex items-center justify-between gap-3 sm:justify-center">
                        <div className="inline-flex items-center rounded-full border border-line">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                            disabled={item.quantity <= 1 || out}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-bold text-ink">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            disabled={item.quantity >= item.maxStock || out}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-ink sm:hidden">{formatNaira(item.price * item.quantity)}</span>
                      </div>

                      {/* Line total */}
                      <div className="hidden text-right sm:block">
                        <p className="text-base font-bold text-ink">{formatNaira(item.price * item.quantity)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 text-sm font-bold text-ink transition hover:text-gold-700"
                >
                  <ArrowLeft className="h-4 w-4" /> Continue shopping
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    toast.info('Your bag has been cleared.');
                  }}
                  className="text-xs font-bold text-muted underline-offset-4 transition hover:text-red-600 hover:underline"
                >
                  Clear bag
                </button>
              </div>
            </div>

            {/* Summary */}
            <aside className="h-fit lg:sticky lg:top-28">
              <div className="card-lux p-6">
                <h2 className="font-display text-xl font-semibold text-ink">Order Summary</h2>

                <div className="mt-5">
                  <FreeShippingProgress subtotal={subtotal} />
                </div>

                <dl className="mt-5 space-y-3 border-t border-line/70 pt-5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt>
                    <dd className="font-bold text-ink">{formatNaira(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Estimated shipping</dt>
                    <dd className="font-bold text-ink">{estimatedShipping === 0 ? 'Free' : formatNaira(estimatedShipping)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Discounts</dt>
                    <dd className="text-xs font-medium text-muted">Applied at checkout</dd>
                  </div>
                </dl>

                <div className="mt-5 flex items-baseline justify-between border-t border-line/70 pt-5">
                  <span className="text-base font-bold text-ink">Estimated total</span>
                  <span className="font-display text-2xl font-semibold text-ink">{formatNaira(estimatedTotal)}</span>
                </div>

                {hasStockIssues && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-700">
                    {outOfStockItems.length > 0
                      ? `Please remove the ${outOfStockItems.length} out-of-stock ${outOfStockItems.length === 1 ? 'item' : 'items'} from your bag to continue.`
                      : 'Some quantities exceed available stock. Please adjust your bag to continue.'}
                  </div>
                )}

                <Button
                  variant="gold"
                  size="lg"
                  fullWidth
                  className="mt-5"
                  disabled={!canCheckout}
                  onClick={proceed}
                >
                  {isAuthenticated ? 'Proceed to checkout' : 'Sign in to checkout'}
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                  Secure payment via Paystack — card, transfer or USSD
                </p>
              </div>

              <p className="mt-4 px-2 text-center text-xs leading-relaxed text-muted">
                Have a coupon? You&rsquo;ll be able to apply it on the checkout page.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
