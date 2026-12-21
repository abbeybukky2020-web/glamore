import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, EyeOff, Star, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import RatingStars from '../../components/ui/RatingStars';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Loading';
import { ConfirmDialog, PageIntro, useListParams } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { cn, formatDate, getErrorMessage, initials } from '../../lib/utils';

const PAGE_SIZE = 8;

const TABS = [
  { value: '', label: 'All reviews' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Published' },
];

export default function AdminReviews() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useListParams({ status: '', page: 1 });
  const [deleting, setDeleting] = useState(null);

  const queryParams = { status: params.status, page: params.page, limit: PAGE_SIZE };

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'reviews', queryParams],
    queryFn: () => adminApi.reviews(queryParams),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['reviews'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const moderateMutation = useMutation({
    mutationFn: ({ id, isApproved }) => adminApi.moderateReview(id, isApproved),
    onSuccess: (response) => {
      toast.success(response.message || 'Review updated.');
      invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteReview(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Review deleted.');
      setDeleting(null);
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeleting(null);
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: params.page, pages: 1, total: 0, limit: PAGE_SIZE };
  const pendingId = moderateMutation.isPending ? moderateMutation.variables?.id : null;

  return (
    <div>
      <PageIntro
        title="Reviews"
        description="Approve customer reviews before they appear on product pages. Ratings update automatically."
      />

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => setParams({ status: tab.value })}
            className={cn(
              'rounded-full border px-4 py-2 text-xs font-bold transition',
              params.status === tab.value
                ? 'border-ink bg-ink text-white'
                : 'border-line bg-white text-ink-600 hover:border-ink-200 hover:text-ink'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load reviews right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={Star}
            title={
              params.status === 'pending'
                ? 'No reviews waiting for approval'
                : params.status === 'approved'
                  ? 'No published reviews yet'
                  : 'No reviews yet'
            }
            description={
              params.status === 'pending'
                ? 'You are all caught up. New customer reviews will appear here for moderation.'
                : 'When customers review your products, they will show up here.'
            }
            action={
              params.status ? (
                <Button variant="outline" onClick={() => setParams({ status: '' })}>
                  View all reviews
                </Button>
              ) : null
            }
          />
        </div>
      ) : (
        <>
          <div className={cn('space-y-4 transition-opacity', isFetching && 'opacity-70')}>
            {items.map((review) => {
              const busy = pendingId === review.id;
              return (
                <article key={review.id} className="card-lux p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Product */}
                    <Link
                      to={review.product?.slug ? `/product/${review.product.slug}` : '/admin/products'}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex shrink-0 items-center gap-3 sm:w-48 sm:flex-col sm:items-start"
                    >
                      <span className="block h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-line/70">
                        {review.product?.image ? (
                          <img
                            src={review.product.image}
                            alt=""
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-gold-700">Product</span>
                        <span className="line-clamp-2 text-sm font-bold text-ink transition group-hover:text-gold-700">
                          {review.product?.name || 'Deleted product'}
                        </span>
                      </span>
                    </Link>

                    {/* Review body */}
                    <div className="min-w-0 flex-1 border-line/70 sm:border-l sm:pl-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-gold">
                            {initials(review.name)}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-ink">{review.name}</p>
                            <p className="text-xs text-muted">
                              {review.user?.email ? `${review.user.email} · ` : ''}
                              {formatDate(review.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {review.isVerifiedPurchase && <Badge tone="green">Verified purchase</Badge>}
                          <Badge tone={review.isApproved ? 'gold' : 'amber'}>
                            {review.isApproved ? 'Published' : 'Pending approval'}
                          </Badge>
                        </div>
                      </div>

                      <div className="mt-3">
                        <RatingStars value={review.rating} size="md" />
                        {review.title && <h4 className="mt-1.5 font-display text-lg font-medium text-ink">{review.title}</h4>}
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{review.comment}</p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4">
                        {review.isApproved ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => moderateMutation.mutate({ id: review.id, isApproved: false })}
                            loading={busy}
                            disabled={Boolean(pendingId)}
                          >
                            <EyeOff className="h-3.5 w-3.5" /> Hide from store
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => moderateMutation.mutate({ id: review.id, isApproved: true })}
                            loading={busy}
                            disabled={Boolean(pendingId)}
                          >
                            <Check className="h-3.5 w-3.5" /> Approve &amp; publish
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleting(review)}
                          disabled={busy}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">{pagination.total} reviews</p>
            <Pagination page={params.page} pages={pagination.pages} onChange={(page) => setParams({ page })} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete this review?"
        description="The product's rating will be recalculated without it."
        confirmLabel="Delete review"
      >
        {deleting && (
          <div className="space-y-2 text-sm text-ink-600">
            <p>
              <span className="font-bold text-ink">{deleting.name}</span> rated{' '}
              <span className="font-bold text-ink">{deleting.product?.name || 'a product'}</span> {deleting.rating} out of 5.
            </p>
            <p className="line-clamp-4 rounded-xl bg-cream/70 px-3.5 py-2.5 text-xs italic text-muted">
              &ldquo;{deleting.comment}&rdquo;
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
