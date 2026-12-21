import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ShoppingBag } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Select } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/order/OrderStatus';
import { PageIntro, SearchField, TableWrap, Td, Th, useListParams } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../lib/constants';
import { cn, formatDate, formatNaira } from '../../lib/utils';

const PAGE_SIZE = 12;

const STATUS_OPTIONS = ['pending_payment', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [params, setParams] = useListParams({
    search: '',
    status: '',
    paymentStatus: '',
    page: 1,
  });

  const queryParams = {
    search: params.search,
    status: params.status,
    paymentStatus: params.paymentStatus,
    page: params.page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'orders', queryParams],
    queryFn: () => adminApi.orders(queryParams),
    placeholderData: keepPreviousData,
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: params.page, pages: 1, total: 0, limit: PAGE_SIZE };
  const hasFilters = Boolean(params.search || params.status || params.paymentStatus);
  const clearFilters = () => setParams({ search: '', status: '', paymentStatus: '' });

  return (
    <div>
      <PageIntro
        title="Orders"
        description="Track every order from payment to delivery. New orders appear here in real time."
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchField
          value={params.search}
          onChange={(value) => setParams({ search: value })}
          placeholder="Search by order number, customer, email or phone…"
          className="lg:w-[360px]"
        />
        <div className="grid flex-1 grid-cols-2 gap-3">
          <Select
            aria-label="Filter by order status"
            value={params.status}
            onChange={(event) => setParams({ status: event.target.value })}
          >
            <option value="">All order statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS_META[status]?.label || status}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by payment status"
            value={params.paymentStatus}
            onChange={(event) => setParams({ paymentStatus: event.target.value })}
          >
            <option value="">All payment statuses</option>
            {Object.entries(PAYMENT_STATUS_META).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="shrink-0 self-start text-xs font-bold text-gold-700 underline-offset-4 hover:underline lg:self-auto"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-[76px] w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load orders right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={ShoppingBag}
            title={hasFilters ? 'No orders match these filters' : 'No orders yet'}
            description={
              hasFilters
                ? 'Try a different search term, or clear the filters to see all orders.'
                : 'Once customers start checking out, their orders will appear here.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button to="/admin/products" variant="primary">
                  Manage products
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className={cn('transition-opacity', isFetching && 'opacity-70')}>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Placed</Th>
                  <Th className="text-center">Items</Th>
                  <Th>Payment</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Total</Th>
                  <Th className="text-right">View</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((order) => {
                  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
                    <tr key={order.id} className="transition hover:bg-cream/40">
                      <Td>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="font-bold text-ink transition hover:text-gold-700"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {order.payment.reference ? `Ref: ${order.payment.reference}` : 'No reference'}
                        </p>
                      </Td>
                      <Td>
                        <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
                        <p className="text-xs text-muted">{order.shippingAddress.email}</p>
                        <p className="text-xs text-muted">{order.shippingAddress.phone}</p>
                      </Td>
                      <Td className="whitespace-nowrap text-xs">{formatDate(order.createdAt)}</Td>
                      <Td className="text-center font-semibold text-ink">{units}</Td>
                      <Td>
                        <PaymentStatusBadge status={order.payment.status} />
                      </Td>
                      <Td>
                        <OrderStatusBadge status={order.status} />
                      </Td>
                      <Td className="whitespace-nowrap text-right font-bold text-ink">{formatNaira(order.total)}</Td>
                      <Td className="text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex h-9 items-center rounded-full border border-line px-4 text-xs font-bold text-ink transition hover:border-ink hover:bg-ink hover:text-white"
                        >
                          Manage
                        </Link>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Showing {(pagination.page - 1) * pagination.limit + 1}–
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} orders
            </p>
            <Pagination page={params.page} pages={pagination.pages} onChange={(page) => setParams({ page })} />
          </div>
        </>
      )}
    </div>
  );
}
