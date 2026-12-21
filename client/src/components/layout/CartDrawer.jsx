import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import Drawer from '../ui/Drawer';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../hooks/useSettings';
import { formatNaira } from '../../lib/utils';

export function FreeShippingProgress({ subtotal, className = '' }) {
  const { settings } = useSettings();
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const remaining = Math.max(0, threshold - subtotal);
  const progress = threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;

  if (threshold <= 0) return null;

  return (
    <div className={className}>
      <div className="flex items-start gap-2 text-xs font-medium text-ink-600">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
        {remaining > 0 ? (
          <span>
            You&rsquo;re <strong className="text-ink">{formatNaira(remaining)}</strong> away from complimentary shipping.
          </span>
        ) : (
          <span className="font-semibold text-emerald-700">You&rsquo;ve unlocked complimentary shipping! ✦</span>
        )}
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-600 transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { items, isOpen, closeDrawer, updateQuantity, removeItem, subtotal, count } = useCart();
  const navigate = useNavigate();

  const goTo = (path) => {
    closeDrawer();
    navigate(path);
  };

  return (
    <Drawer
      open={isOpen}
      onClose={closeDrawer}
      title={`Your Bag${count ? ` (${count})` : ''}`}
      description={items.length ? 'Reserved at checkout — not held until then.' : undefined}
      footer={
        items.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-base">
              <span className="font-semibold text-ink">Subtotal</span>
              <span className="font-bold text-ink">{formatNaira(subtotal)}</span>
            </div>
            <p className="text-xs text-muted">Shipping, coupons and any discounts are calculated at checkout.</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => goTo('/cart')}>
                View Bag
              </Button>
              <Button variant="primary" onClick={() => goTo('/checkout')}>
                Checkout
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Discover something beautiful — new arrivals drop every week."
          action={
            <Button variant="primary" onClick={() => goTo('/shop')}>
              Start shopping
            </Button>
          }
        />
      ) : (
        <>
          <div className="border-b border-line/70 bg-cream/50 px-6 py-4">
            <FreeShippingProgress subtotal={subtotal} />
          </div>
          <ul className="divide-y divide-line/70 px-6">
            {items.map((item) => (
              <li key={item.key} className="flex gap-4 py-5">
                <Link
                  to={`/product/${item.slug}`}
                  onClick={closeDrawer}
                  className="block h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-cream"
                >
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  ) : null}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-bold leading-snug text-ink hover:text-gold-700"
                      >
                        {item.name}
                      </Link>
                      {item.variantLabel && item.variantLabel !== 'Default' && (
                        <p className="mt-1 text-xs text-muted">
                          {item.optionName || 'Option'}: <span className="font-semibold text-ink-600">{item.variantLabel}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="rounded-full p-1.5 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${item.name} from bag`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item.maxStock <= 0 ? (
                    <p className="mt-1.5 text-xs font-semibold text-red-600">Out of stock — please remove</p>
                  ) : item.maxStock <= 3 ? (
                    <p className="mt-1.5 text-xs font-semibold text-amber-700">Only {item.maxStock} left in stock</p>
                  ) : null}

                  <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                    <div className="inline-flex items-center rounded-full border border-line">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        disabled={item.quantity <= 1 || item.maxStock <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-ink">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock || item.maxStock <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-ink">{formatNaira(item.price * item.quantity)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Drawer>
  );
}

export default CartDrawer;
