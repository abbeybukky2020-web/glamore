import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, ShoppingBag } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Loading';
import { OrderCard } from '../../components/order/OrderStatus';
import { orderApi } from '../../api/endpoints';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useToast } from '../../context/ToastContext';

const PAGE_SIZE = 6;

export default function AccountOrders() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['orders', page],
    queryFn: () => orderApi.list({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  // Live updates: payment confirmations or admin status changes arrive instantly.
  useSocketEvent('order:updated', (payload) => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['order'] });
    if (payload?.status === 'shipped') toast.info(`Good news — order ${payload.orderNumber || ''} is on its way!`);
    else if (payload?.status === 'delivered') toast.success(`Order ${payload.orderNumber || ''} has been delivered. Enjoy!`);
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-medium text-ink">My Orders</h2>
          <p className="mt-1 text-sm text-muted">Track deliveries, complete pending payments and reorder your favourites.</p>
        </div>
        {pagination.total > 0 && (
          <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-ink-600 ring-1 ring-line">
            {pagination.total} {pagination.total === 1 ? 'order' : 'orders'}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load your orders right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place your first GLAMORE order, it will appear here with live updates from checkout to delivery."
            action={
              <Button to="/shop" variant="primary">
                <ShoppingBag className="h-4 w-4" /> Start shopping
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className={`grid gap-4 transition-opacity ${isFetching ? 'opacity-70' : 'opacity-100'}`}>
            {items.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
          <Pagination page={page} pages={pagination.pages} onChange={setPage} className="mt-8" />
          <p className="mt-6 text-center text-xs text-muted">
            Looking for an order placed as a guest?{' '}
            <Link to="/track-order" className="font-bold text-gold-700 underline-offset-4 hover:underline">
              Track it with your order number
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
