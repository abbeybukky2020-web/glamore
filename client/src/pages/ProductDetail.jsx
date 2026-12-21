import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Heart,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import ProductGrid from '../components/product/ProductGrid';
import SectionHeading from '../components/product/SectionHeading';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Price from '../components/ui/Price';
import RatingStars from '../components/ui/RatingStars';
import EmptyState from '../components/ui/EmptyState';
import { Textarea, Input } from '../components/ui/FormControls';
import { Skeleton } from '../components/ui/Loading';
import { productApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { useSettings } from '../hooks/useSettings';
import { CATEGORY_LABELS } from '../lib/constants';
import { cn, discountPercent, formatDate, formatNaira, getErrorMessage, getFieldErrors, initials } from '../lib/utils';

function StockNote({ stock }) {
  if (stock <= 0) {
    return <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">Out of stock</span>;
  }
  if (stock <= 3) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
        Only {stock} left — order soon
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      In stock — ready to ship
    </span>
  );
}

function Gallery({ images, name }) {
  const [active, setActive] = useState(0);
  const list = images?.length ? images : [{ url: '', publicId: null }];
  const current = list[Math.min(active, list.length - 1)];

  useEffect(() => {
    setActive(0);
  }, [name]);

  return (
    <div className="flex flex-col-reverse gap-4 sm:flex-row">
      {list.length > 1 && (
        <div className="flex gap-3 overflow-x-auto no-scrollbar sm:flex-col sm:overflow-visible">
          {list.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1} of ${list.length}`}
              className={cn(
                'h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-cream transition sm:h-24 sm:w-20',
                active === index ? 'border-gold' : 'border-transparent hover:border-line'
              )}
            >
              {image.url && <img src={image.url} alt="" className="h-full w-full object-cover" />}
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1 overflow-hidden rounded-3xl bg-cream">
        <div className="aspect-[4/5] w-full">
          {current.url ? (
            <motion.img
              key={current.url}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              src={current.url}
              alt={`${name} — view ${active + 1}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted">No image available</div>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewForm({ slug, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload) => productApi.createReview(slug, payload),
    onSuccess: (response) => {
      toast.success(response.message || 'Thank you for your review!');
      queryClient.invalidateQueries({ queryKey: ['reviews', slug] });
      setRating(0);
      setTitle('');
      setComment('');
      setErrors({});
      onDone?.();
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    },
  });

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!rating) nextErrors.rating = 'Please select a rating';
    if (comment.trim().length < 3) nextErrors.comment = 'Please write a few words about the product';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    mutation.mutate({ rating, title: title.trim(), comment: comment.trim() });
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line/80 bg-cream/50 p-5 sm:p-6">
      <h3 className="font-display text-xl font-semibold text-ink">Share your experience</h3>
      <p className="mt-1 text-sm text-muted">Reviews are published after a quick check by our team.</p>

      <div className="mt-5">
        <span className="block text-sm font-semibold text-ink">
          Your rating <span className="text-gold-600">*</span>
        </span>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setRating(value);
                setErrors((previous) => ({ ...previous, rating: undefined }));
              }}
              onMouseEnter={() => setHover(value)}
              aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
              className="rounded-full p-1 transition hover:scale-110"
            >
              <Star
                className={cn('h-7 w-7 transition', (hover || rating) >= value ? 'text-gold-500' : 'text-ink-200')}
                fill="currentColor"
                strokeWidth={0}
              />
            </button>
          ))}
        </div>
        {errors.rating && <p className="mt-1 text-xs font-medium text-red-600">{errors.rating}</p>}
      </div>

      <div className="mt-5 grid gap-4">
        <Input
          label="Review title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Beautiful quality and fast delivery"
          maxLength={100}
          error={errors.title}
        />
        <Textarea
          label="Your review"
          required
          value={comment}
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((previous) => ({ ...previous, comment: undefined }));
          }}
          placeholder="What did you love about this piece?"
          maxLength={1000}
          rows={4}
          error={errors.comment}
        />
      </div>

      <Button type="submit" variant="primary" loading={mutation.isPending} className="mt-5">
        Submit review
      </Button>
    </form>
  );
}

function ReviewsSection({ slug, product }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => productApi.reviews(slug),
  });

  const distribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((review) => {
      if (review.rating >= 1 && review.rating <= 5) counts[review.rating - 1] += 1;
    });
    return counts;
  }, [reviews]);

  return (
    <section className="border-t border-line/70 pt-12">
      <div className="grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div>
          <p className="eyebrow">Reviews</p>
          <h2 className="mt-2 font-display text-2xl font-medium text-ink sm:text-3xl">What customers say</h2>
          <div className="mt-5 flex items-end gap-3">
            <span className="font-display text-5xl font-semibold text-ink">{Number(product.ratingAverage || 0).toFixed(1)}</span>
            <div className="pb-1">
              <RatingStars value={product.ratingAverage || 0} size="md" />
              <p className="mt-1 text-xs text-muted">
                Based on {product.ratingCount || 0} approved {product.ratingCount === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            {[5, 4, 3, 2, 1].map((value) => {
              const count = distribution[value - 1];
              const percent = reviews.length ? (count / reviews.length) * 100 : 0;
              return (
                <div key={value} className="flex items-center gap-3 text-xs text-muted">
                  <span className="w-8 font-semibold text-ink">{value} ★</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
                    <div className="h-full rounded-full bg-gold-500" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="w-6 text-right">{count}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-7">
            {!isAuthenticated ? (
              <p className="text-sm text-muted">
                <Link to="/login" state={{ from: `/product/${slug}` }} className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  Sign in
                </Link>{' '}
                to write a review for this product.
              </p>
            ) : isAdmin ? (
              <p className="text-sm text-muted">Administrators cannot submit customer reviews.</p>
            ) : (
              <Button variant={showForm ? 'outline' : 'primary'} onClick={() => setShowForm((open) => !open)}>
                {showForm ? 'Close review form' : 'Write a review'}
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {showForm && isAuthenticated && !isAdmin && (
            <ReviewForm slug={slug} onDone={() => setShowForm(false)} />
          )}

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map((item) => (
                <Skeleton key={item} className="h-32 w-full rounded-2xl" />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews yet"
              description="Be the first to share your thoughts on this piece."
              className="rounded-2xl border border-dashed border-line bg-cream/40"
            />
          ) : (
            <ul className="space-y-4">
              {reviews.map((review) => (
                <li key={review.id} className="rounded-2xl border border-line/80 bg-white p-5 shadow-soft sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-gold">
                        {initials(review.name)}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">{review.name}</p>
                        <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
                      </div>
                    </div>
                    {review.isVerifiedPurchase && <Badge tone="green">Verified purchase</Badge>}
                  </div>
                  <div className="mt-3">
                    <RatingStars value={review.rating} />
                    {review.title && <h4 className="mt-1.5 font-display text-lg font-medium text-ink">{review.title}</h4>}
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{review.comment}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {user && !isAdmin && showForm && <p className="text-xs text-muted">Signed in as {user.email}</p>}
        </div>
      </div>
    </section>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="container-lux py-8 lg:py-12">
      <Skeleton className="h-4 w-56" />
      <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <Skeleton className="aspect-[4/5] w-full rounded-3xl" />
          <div className="mt-4 flex gap-3">
            <Skeleton className="h-20 w-16 rounded-xl" />
            <Skeleton className="h-20 w-16 rounded-xl" />
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { addItem, openDrawer } = useCart();
  const { has, toggle } = useWishlist();
  const { settings } = useSettings();

  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [liveVariants, setLiveVariants] = useState(null);
  const variantInitialised = useRef(false);

  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productApi.get(slug),
    retry: (failureCount, err) => err?.response?.status !== 404 && failureCount < 2,
  });

  const relatedQuery = useQuery({
    queryKey: ['product', slug, 'related'],
    queryFn: () => productApi.related(slug, 4),
    enabled: Boolean(product),
  });

  const variants = liveVariants || product?.variants || [];
  const selectedVariant = variants.find((variant) => variant.id === variantId) || null;
  const productStock = variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  const soldOut = variants.length > 0 && productStock <= 0;

  // Reset local state when navigating between products.
  useEffect(() => {
    setLiveVariants(null);
    setVariantId(null);
    setQuantity(1);
    variantInitialised.current = false;
  }, [slug]);

  // Default to the first in-stock variant once the product loads.
  useEffect(() => {
    if (!product || variantInitialised.current) return;
    const list = liveVariants || product.variants || [];
    const preferred = list.find((variant) => variant.stock > 0) || list[0];
    if (preferred) {
      setVariantId(preferred.id);
      variantInitialised.current = true;
    }
  }, [product, liveVariants]);

  // Keep the chosen quantity valid when stock changes.
  useEffect(() => {
    if (!selectedVariant) return;
    const max = Math.max(1, selectedVariant.stock);
    setQuantity((current) => Math.min(Math.max(1, current), max));
  }, [selectedVariant]);

  // Real-time inventory updates for this product.
  useSocketEvent('inventory:update', (payload) => {
    if (!payload || payload.productId !== product?.id) return;
    if (payload.deleted) {
      toast.info('This product is no longer available.');
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
      return;
    }
    setLiveVariants((previous) => {
      const base = previous || product?.variants || [];
      const map = new Map((payload.variants || []).map((variant) => [variant.id, variant.stock]));
      return base.map((variant) => (map.has(variant.id) ? { ...variant, stock: map.get(variant.id) } : variant));
    });
    queryClient.setQueryData(['product', slug], (previous) =>
      previous ? { ...previous, totalStock: payload.totalStock ?? previous.totalStock } : previous
    );
  });

  const wishlisted = product ? has(product.id) : false;
  const discount = product ? discountPercent(product.price, product.compareAtPrice) : 0;
  const maxQuantity = selectedVariant ? Math.min(20, selectedVariant.stock) : 1;
  const unitPrice = selectedVariant?.effectivePrice ?? product?.price ?? 0;

  const handleAdd = (goToCheckout = false) => {
    if (!product) return;
    if (!selectedVariant) {
      toast.error('Please choose an option first.');
      return;
    }
    if (selectedVariant.stock <= 0) {
      toast.error('This option is out of stock.');
      return;
    }
    const refreshed = { ...product, variants, totalStock: productStock };
    const result = addItem(refreshed, selectedVariant, quantity);
    if (!result.ok) {
      toast.error('This option is out of stock.');
      return;
    }
    if (result.capped) toast.info(`Only ${selectedVariant.stock} available — your bag was adjusted.`);
    else toast.success(`${product.name} added to your bag.`);
    if (goToCheckout) navigate('/checkout');
    else openDrawer();
  };

  const handleWishlist = () => {
    if (!product) return;
    const added = toggle({ ...product, totalStock: liveVariants ? productStock : product.totalStock });
    toast.success(added ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
  };

  if (isLoading) return <ProductDetailSkeleton />;

  if (isError || !product) {
    return (
      <div className="container-lux py-20">
        <EmptyState
          icon={ShoppingBag}
          title="We couldn’t find that piece"
          description={
            error?.response?.status === 404
              ? 'It may have sold out or been removed from the collection.'
              : 'Something went wrong while loading this product. Please try again.'
          }
          action={
            error?.response?.status === 404 ? (
              <Button to="/shop" variant="primary">
                Continue shopping
              </Button>
            ) : (
              <Button variant="primary" onClick={() => refetch()}>
                Try again
              </Button>
            )
          }
        />
      </div>
    );
  }

  const related = (relatedQuery.data || []).filter((item) => item.id !== product.id).slice(0, 4);
  const isFreeShipping = product.price >= Number(settings.freeShippingThreshold || 0);
  const optionName = product.optionName || 'Option';
  const hasVariantOptions = variants.length > 1 || (variants[0] && variants[0].label !== 'Default');

  return (
    <div className="bg-white">
      <div className="container-lux py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted" aria-label="Breadcrumb">
          <Link to="/" className="transition hover:text-gold-700">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to="/shop" className="transition hover:text-gold-700">
            Shop
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to={`/shop?category=${product.category}`} className="transition hover:text-gold-700">
            {CATEGORY_LABELS[product.category] || product.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="max-w-[200px] truncate font-semibold text-ink sm:max-w-none">{product.name}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <Gallery images={product.images} name={product.name} />

          {/* Details */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">{CATEGORY_LABELS[product.category] || product.category}</span>
              {discount > 0 && <Badge tone="ink">Save {discount}%</Badge>}
              {product.isFeatured && <Badge tone="gold">Featured</Badge>}
            </div>

            <h1 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {product.ratingCount > 0 ? (
                <RatingStars value={product.ratingAverage} count={product.ratingCount} showValue size="md" />
              ) : (
                <span className="text-xs font-medium text-muted">No reviews yet</span>
              )}
              {product.soldCount > 0 && (
                <span className="text-xs font-medium text-muted">
                  {product.soldCount} {product.soldCount === 1 ? 'piece' : 'pieces'} sold
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Price price={unitPrice} compareAtPrice={product.compareAtPrice} size="xl" />
              {discount > 0 && (
                <span className="rounded-full bg-gold-50 px-3 py-1 text-xs font-bold text-gold-700">
                  You save {formatNaira(Math.max(0, (product.compareAtPrice || 0) - unitPrice))}
                </span>
              )}
            </div>

            {product.shortDescription && (
              <p className="mt-4 text-[15px] leading-relaxed text-ink-600">{product.shortDescription}</p>
            )}

            <div className="mt-6 border-y border-line/70 py-4">
              <StockNote stock={selectedVariant ? selectedVariant.stock : 0} />
              <p className="mt-1 text-xs text-muted">
                {isFreeShipping
                  ? 'This piece qualifies for complimentary shipping.'
                  : `Flat shipping of ${formatNaira(settings.shippingFee)} — free on orders over ${formatNaira(settings.freeShippingThreshold)}.`}
              </p>
            </div>

            {/* Variant selector */}
            {hasVariantOptions && (
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">
                    {optionName}:{' '}
                    <span className="font-semibold text-ink-600">{selectedVariant?.label || '—'}</span>
                  </span>
                  {selectedVariant && selectedVariant.sku && (
                    <span className="text-[11px] font-medium text-muted">SKU: {selectedVariant.sku}</span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {variants.map((variant) => {
                    const out = variant.stock <= 0;
                    const active = variant.id === variantId;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={out}
                        onClick={() => {
                          setVariantId(variant.id);
                          setQuantity(1);
                        }}
                        aria-pressed={active}
                        className={cn(
                          'relative min-w-[3.25rem] rounded-xl border px-4 py-2.5 text-sm font-semibold transition',
                          active
                            ? 'border-ink bg-ink text-white shadow-sm'
                            : 'border-line bg-white text-ink hover:border-gold hover:text-gold-700',
                          out && 'cursor-not-allowed border-dashed border-line bg-cream/60 text-ink-300 line-through hover:border-line hover:text-ink-300'
                        )}
                      >
                        {variant.label}
                        {!out && variant.stock <= 3 && (
                          <span className={cn('ml-2 text-[10px] font-bold', active ? 'text-gold-300' : 'text-amber-700')}>
                            {variant.stock} left
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + actions */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex h-[3.25rem] items-center justify-between rounded-full border border-line px-2 sm:w-40">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  disabled={soldOut || quantity <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-8 text-center text-sm font-bold text-ink" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                  disabled={soldOut || quantity >= maxQuantity}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-1 items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={soldOut || !selectedVariant || selectedVariant.stock <= 0}
                  onClick={() => handleAdd(false)}
                  className="flex-1"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {soldOut ? 'Sold out' : 'Add to bag'}
                </Button>
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-pressed={wishlisted}
                  className={cn(
                    'flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center rounded-full border transition',
                    wishlisted
                      ? 'border-gold bg-gold text-ink'
                      : 'border-line text-ink hover:border-gold hover:text-gold-700'
                  )}
                >
                  <Heart className="h-5 w-5" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            {!soldOut && selectedVariant && selectedVariant.stock > 0 && (
              <Button variant="gold" size="lg" fullWidth className="mt-3" onClick={() => handleAdd(true)}>
                Buy it now
              </Button>
            )}
            {soldOut && (
              <p className="mt-3 rounded-xl bg-cream px-4 py-3 text-xs leading-relaxed text-ink-600">
                This piece is currently sold out. Save it to your wishlist and check back soon — or{' '}
                <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  contact us
                </Link>{' '}
                to be notified when it returns.
              </p>
            )}

            {/* Trust badges */}
            <ul className="mt-7 grid grid-cols-1 gap-3 rounded-2xl border border-line/80 bg-cream/50 p-4 text-xs text-ink-600 sm:grid-cols-3">
              <li className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-gold-600" />
                <span>Secure Paystack checkout</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 shrink-0 text-gold-600" />
                <span>Nationwide delivery</span>
              </li>
              <li className="flex items-center gap-2.5">
                <RotateCcw className="h-4 w-4 shrink-0 text-gold-600" />
                <span>7-day returns</span>
              </li>
            </ul>
          </motion.div>
        </div>

        {/* Description + details */}
        <section className="mt-14 grid gap-8 border-t border-line/70 pt-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
          <div>
            <p className="eyebrow">The Details</p>
            <h2 className="mt-2 font-display text-2xl font-medium text-ink sm:text-3xl">About this piece</h2>
            <div className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink-600">
              {(product.description || product.shortDescription || 'No description available.').split('\n').map((line, index) =>
                line.trim() ? (
                  <p key={index} className={line.trim().startsWith('•') ? 'pl-1 text-sm' : undefined}>
                    {line}
                  </p>
                ) : null
              )}
            </div>
          </div>
          <dl className="h-fit space-y-3 rounded-2xl border border-line/80 bg-cream/50 p-6 text-sm">
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Brand</dt>
              <dd className="text-right font-semibold text-ink">{product.brand || 'GLAMORE'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
              <dt className="text-muted">Category</dt>
              <dd className="text-right font-semibold text-ink">{CATEGORY_LABELS[product.category] || product.category}</dd>
            </div>
            {product.optionName && (
              <div className="flex justify-between gap-4 border-b border-line/70 pb-3">
                <dt className="text-muted">Options</dt>
                <dd className="text-right font-semibold text-ink">{variants.map((variant) => variant.label).join(', ')}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Availability</dt>
              <dd className="text-right font-semibold text-ink">{productStock > 0 ? `${productStock} in stock` : 'Sold out'}</dd>
            </div>
          </dl>
        </section>

        {/* Reviews */}
        <div className="mt-14">
          <ReviewsSection slug={slug} product={product} />
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-line/70 pt-12">
            <SectionHeading
              eyebrow="You May Also Love"
              title="Complete the look"
              action={{ to: `/shop?category=${product.category}`, label: `More ${CATEGORY_LABELS[product.category] || 'pieces'}` }}
            />
            <div className="mt-8">
              {relatedQuery.isLoading ? <ProductGrid loading skeletonCount={4} /> : <ProductGrid products={related} />}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
