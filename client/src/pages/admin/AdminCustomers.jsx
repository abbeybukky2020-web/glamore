import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Mail, MapPin, Phone, ShieldCheck, ShieldOff, Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Select } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/order/OrderStatus';
import { ConfirmDialog, PageIntro, SearchField, TableWrap, Td, Th, useListParams } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { cn, formatDate, formatNaira, getErrorMessage, initials } from '../../lib/utils';

const PAGE_SIZE = 12;

function CustomerDetailModal({ customerId, onClose, onToggleStatus, statusBusy }) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'customer', customerId],
    queryFn: () => adminApi.customer(customerId),
    enabled: Boolean(customerId),
  });

  const customer = data?.customer;
  const orders = data?.orders || [];

  return (
    <Modal
      open={Boolean(customerId)}
      onClose={onClose}
      title="Customer details"
      description={customer ? `${customer.name} · joined ${formatDate(customer.createdAt)}` : 'Loading customer…'}
      size="xl"
      footer={
        customer && (
          <>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {customer.isActive ? (
              <Button
                variant="danger"
                onClick={() => onToggleStatus(customer, false)}
                loading={statusBusy}
              >
                <ShieldOff className="h-4 w-4" /> Disable account
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => onToggleStatus(customer, true)}
                loading={statusBusy}
              >
                <ShieldCheck className="h-4 w-4" /> Enable account
              </Button>
            )}
          </>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-52 w-full rounded-2xl" />
        </div>
      ) : isError || !customer ? (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load this customer.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-line/80 bg-cream/40 p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-gold">
                {initials(customer.name)}
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold text-ink">{customer.name}</p>
                <p className="flex items-center gap-1.5 text-sm text-ink-600">
                  <Mail className="h-3.5 w-3.5 text-gold-600" /> {customer.email}
                </p>
                <p className="flex items-center gap-1.5 text-sm text-ink-600">
                  <Phone className="h-3.5 w-3.5 text-gold-600" /> {customer.phone || 'No phone number'}
                </p>
              </div>
            </div>
            <Badge tone={customer.isActive ? 'green' : 'red'}>{customer.isActive ? 'Active' : 'Disabled'}</Badge>
          </div>

          {/* Stats */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line/80 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Total orders</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">{customer.ordersCount}</p>
            </div>
            <div className="rounded-2xl border border-line/80 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Paid orders</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">{customer.paidOrdersCount}</p>
            </div>
            <div className="rounded-2xl border border-line/80 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Total spent</p>
              <p className="mt-1 break-words font-display text-2xl font-semibold text-ink">{formatNaira(customer.totalSpent)}</p>
            </div>
          </div>

          {/* Addresses */}
          <div>
            <h4 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <MapPin className="h-4 w-4 text-gold-600" /> Saved addresses
            </h4>
            {customer.addresses?.length ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {customer.addresses.map((address) => (
                  <div key={address.id} className="rounded-2xl border border-line/80 bg-white p-4 text-sm text-ink-600">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-600">
                        {address.label || 'Address'}
                      </span>
                      {address.isDefault && <Badge tone="gold">Default</Badge>}
                    </div>
                    <p className="mt-2.5 font-bold text-ink">{address.fullName}</p>
                    <p>{address.line1}{address.line2 ? `, ${address.line2}` : ''}</p>
                    <p>
                      {address.city}, {address.state}
                    </p>
                    <p className="text-xs text-muted">{address.phone}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">No saved addresses yet.</p>
            )}
          </div>

          {/* Orders */}
          <div>
            <h4 className="font-display text-lg font-semibold text-ink">Recent orders</h4>
            {orders.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-line bg-cream/30 px-4 py-6 text-center text-sm text-muted">
                This customer hasn&rsquo;t placed any orders yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70 overflow-hidden rounded-2xl border border-line/80 bg-white">
                {orders.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0">
                      <Link
                        to={`/admin/orders/${order.id}`}
                        onClick={onClose}
                        className="font-bold text-ink transition hover:text-gold-700"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatDate(order.createdAt)} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <PaymentStatusBadge status={order.payment.status} />
                      <OrderStatusBadge status={order.status} />
                      <span className="ml-1 w-24 text-right text-sm font-bold text-ink">{formatNaira(order.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function AdminCustomers() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useListParams({ search: '', status: '', page: 1 });
  const [detailId, setDetailId] = useState(null);
  const [confirming, setConfirming] = useState(null);

  const queryParams = {
    search: params.search,
    status: params.status,
    page: params.page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'customers', queryParams],
    queryFn: () => adminApi.customers(queryParams),
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }) => adminApi.updateCustomerStatus(id, isActive),
    onSuccess: (customer, variables) => {
      toast.success(
        variables.isActive
          ? `${customer.name}'s account has been re-enabled.`
          : `${customer.name}'s account has been disabled and signed out everywhere.`
      );
      setConfirming(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'customer', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setConfirming(null);
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: params.page, pages: 1, total: 0, limit: PAGE_SIZE };
  const hasFilters = Boolean(params.search || params.status);

  const requestToggle = (customer, isActive) => {
    if (!isActive) {
      setConfirming(customer);
    } else {
      statusMutation.mutate({ id: customer.id, isActive: true });
    }
  };

  return (
    <div>
      <PageIntro
        title="Customers"
        description="Everyone who has registered on your store. Open a customer to see their details and order history."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchField
          value={params.search}
          onChange={(value) => setParams({ search: value })}
          placeholder="Search by name, email or phone…"
          className="sm:w-[340px]"
        />
        <Select
          aria-label="Filter by account status"
          value={params.status}
          onChange={(event) => setParams({ status: event.target.value })}
          containerClassName="sm:w-48"
        >
          <option value="">All customers</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </Select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => setParams({ search: '', status: '' })}
            className="self-start text-xs font-bold text-gold-700 underline-offset-4 hover:underline sm:self-auto"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-[72px] w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load customers right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={Users}
            title={hasFilters ? 'No customers match these filters' : 'No customers yet'}
            description={
              hasFilters
                ? 'Try a different search term or clear the filters.'
                : 'When shoppers create an account, they will appear here.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={() => setParams({ search: '', status: '' })}>
                  Clear filters
                </Button>
              ) : null
            }
          />
        </div>
      ) : (
        <>
          <div className={cn('transition-opacity', isFetching && 'opacity-70')}>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Customer</Th>
                  <Th>Phone</Th>
                  <Th>Joined</Th>
                  <Th className="text-center">Orders</Th>
                  <Th className="text-right">Total spent</Th>
                  <Th className="text-center">Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((customer) => (
                  <tr key={customer.id} className="transition hover:bg-cream/40">
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-gold">
                          {initials(customer.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{customer.name}</p>
                          <p className="truncate text-xs text-muted">{customer.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{customer.phone || '—'}</Td>
                    <Td className="whitespace-nowrap text-xs">{formatDate(customer.createdAt)}</Td>
                    <Td className="text-center font-semibold text-ink">{customer.ordersCount}</Td>
                    <Td className="whitespace-nowrap text-right font-bold text-ink">{formatNaira(customer.totalSpent)}</Td>
                    <Td className="text-center">
                      <Badge tone={customer.isActive ? 'green' : 'red'}>{customer.isActive ? 'Active' : 'Disabled'}</Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailId(customer.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-bold text-ink transition hover:border-ink hover:bg-ink hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        {customer.isActive ? (
                          <button
                            type="button"
                            onClick={() => requestToggle(customer, false)}
                            title="Disable account"
                            aria-label={`Disable ${customer.name}'s account`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700"
                          >
                            <ShieldOff className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => requestToggle(customer, true)}
                            title="Enable account"
                            aria-label={`Enable ${customer.name}'s account`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-emerald-600 transition hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Showing {(pagination.page - 1) * pagination.limit + 1}–
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} customers
            </p>
            <Pagination page={params.page} pages={pagination.pages} onChange={(page) => setParams({ page })} />
          </div>
        </>
      )}

      <CustomerDetailModal
        customerId={detailId}
        onClose={() => setDetailId(null)}
        onToggleStatus={requestToggle}
        statusBusy={statusMutation.isPending && (!detailId || statusMutation.variables?.id === detailId)}
      />

      <ConfirmDialog
        open={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        onConfirm={() => statusMutation.mutate({ id: confirming.id, isActive: false })}
        loading={statusMutation.isPending}
        title="Disable this customer account?"
        description="They will be signed out immediately and unable to sign in."
        confirmLabel="Disable account"
      >
        {confirming && (
          <div className="space-y-3 text-sm text-ink-600">
            <p>
              <span className="font-bold text-ink">{confirming.name}</span> ({confirming.email}) won&rsquo;t be able to sign
              in, shop or access their orders until you re-enable the account. All of their active sessions will be ended.
            </p>
            <p className="rounded-xl bg-cream/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              Their order history and saved addresses are kept safe and will be available again once the account is enabled.
              You can re-enable it at any time from this page.
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
