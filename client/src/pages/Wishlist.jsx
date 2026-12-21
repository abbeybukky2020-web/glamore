import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Price from '../components/ui/Price';
import Badge from '../components/ui/Badge';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { CATEGORY_LABELS } from '../lib/constants';

export default function Wishlist() {
  const { items, count, remove } = useWishlist();
  const toast = useToast();

  return (
    <div className="bg-cream/40 pb-20">
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-9 sm:py-12">
          <nav className="flex items-center gap-1.5 text-xs font-medium text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition hover:text-gold-700">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-ink">Wishlist</span>
          </nav>
          <h1 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
            Your Wishlist {count > 0 && <span className="text-ink-300">({count})</span>}
          </h1>
          <p className="mt-2 text-sm text-muted">Pieces you&rsquo;ve saved for later — kept safely on this device.</p>
        </div>
      </section>

      <div className="container-lux mt-8">
        {items.length === 0 ? (
          <div className="card-lux">
            <EmptyState
              icon={Heart}
              title="Nothing saved yet"
              description="Tap the heart on any product to keep it here while you decide."
              action={
                <Button to="/shop" variant="primary" size="lg">
                  Discover pieces
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => {
              const soldOut = item.totalStock <= 0;
              return (
                <article key={item.id} className="group relative">
                  <Link to={`/product/${item.slug}`} className="block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-cream">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted">No image</div>
                      )}
                      {soldOut && (
                        <div className="absolute inset-x-0 bottom-0 bg-ink/85 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                          Sold out
                        </div>
                      )}
                      {!soldOut && item.compareAtPrice > item.price && (
                        <div className="absolute left-3 top-3">
                          <Badge tone="ink">
                            −{Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)}%
                          </Badge>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          remove(item.id);
                          toast.info('Removed from your wishlist.');
                        }}
                        aria-label={`Remove ${item.name} from wishlist`}
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3.5 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-600">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </p>
                      <h3 className="line-clamp-1 text-sm font-bold text-ink transition group-hover:text-gold-700">
                        {item.name}
                      </h3>
                      <Price price={item.price} compareAtPrice={item.compareAtPrice} size="sm" />
                    </div>
                  </Link>
                  <Button to={`/product/${item.slug}`} variant="outline" size="sm" fullWidth className="mt-3">
                    <ShoppingBag className="h-3.5 w-3.5" /> Choose options
                  </Button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
