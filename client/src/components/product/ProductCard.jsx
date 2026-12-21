import { Link } from 'react-router-dom';
import { Heart, Plus, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import Price from '../ui/Price';
import RatingStars from '../ui/RatingStars';
import Badge from '../ui/Badge';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_LABELS } from '../../lib/constants';
import { cn, discountPercent } from '../../lib/utils';

export function ProductCard({ product, index = 0 }) {
  const { addItem, openDrawer } = useCart();
  const { has, toggle } = useWishlist();
  const toast = useToast();

  const [primary, secondary] = product.images || [];
  const soldOut = product.totalStock <= 0;
  const discount = discountPercent(product.price, product.compareAtPrice);
  const wishlisted = has(product.id);

  const quickAdd = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const variant = (product.variants || []).find((item) => item.stock > 0);
    if (!variant) {
      toast.error('This piece is currently out of stock.');
      return;
    }
    const result = addItem(product, variant, 1);
    if (result.ok) {
      if (result.capped) toast.info(`Only ${variant.stock} left — quantity adjusted in your bag.`);
      else toast.success(`${product.name} added to your bag.`);
      openDrawer();
    } else {
      toast.error('This piece is currently out of stock.');
    }
  };

  const onToggleWishlist = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const added = toggle(product);
    toast.success(added ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25) }}
      className="group relative"
    >
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-cream">
          {primary?.url ? (
            <img
              src={primary.url}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted">No image available</div>
          )}
          {secondary?.url && (
            <img
              src={secondary.url}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />

          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {discount > 0 && !soldOut && <Badge tone="ink">−{discount}%</Badge>}
            {product.isFeatured && discount === 0 && !soldOut && <Badge tone="gold">Featured</Badge>}
          </div>

          <button
            type="button"
            onClick={onToggleWishlist}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            className={cn(
              'absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-soft backdrop-blur transition',
              wishlisted
                ? 'bg-gold text-ink'
                : 'bg-white/90 text-ink hover:bg-white hover:text-gold-600'
            )}
          >
            <Heart className="h-4 w-4" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>

          {soldOut ? (
            <div className="absolute inset-x-0 bottom-0 bg-ink/85 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              Sold out
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={quickAdd}
                className="absolute inset-x-3 bottom-3 hidden h-11 translate-y-2 items-center justify-center gap-2 rounded-full bg-white/95 text-xs font-bold tracking-wide text-ink opacity-0 shadow-lux backdrop-blur transition duration-300 hover:bg-gold focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
              >
                <ShoppingBag className="h-4 w-4" />
                Quick add
              </button>
              <button
                type="button"
                onClick={quickAdd}
                aria-label={`Quick add ${product.name} to bag`}
                className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft backdrop-blur transition active:scale-95 sm:hidden"
              >
                <Plus className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        <div className="mt-3.5 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-600">
            {CATEGORY_LABELS[product.category] || product.category}
          </p>
          <h3 className="line-clamp-1 text-sm font-bold text-ink transition group-hover:text-gold-700">{product.name}</h3>
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          {product.ratingCount > 0 && (
            <RatingStars value={product.ratingAverage} count={product.ratingCount} className="pt-0.5" />
          )}
        </div>
      </Link>
    </motion.article>
  );
}

export default ProductCard;
