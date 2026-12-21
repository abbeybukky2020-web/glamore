import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Package, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Select } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import {
  ConfirmDialog,
  PageIntro,
  SearchField,
  TableWrap,
  Td,
  Th,
  Toggle,
  useListParams,
} from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES, CATEGORY_LABELS } from '../../lib/constants';
import { cn, formatNaira, getErrorMessage } from '../../lib/utils';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'published', label: 'Published' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'low-stock', label: 'Low stock' },
  { value: 'out-of-stock', label: 'Out of stock' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'stock-asc', label: 'Stock: low to high' },
  { value: 'popular', label: 'Best selling' },
];

function stockTone(stock) {
  if (stock <= 0) return 'red';
  if (stock <= 5) return 'amber';
  return 'green';
}

export default function AdminProducts() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useListParams({
    search: '',
    category: '',
    status: '',
    sort: 'newest',
    page: 1,
  });
  const [deleting, setDeleting] = useState(null);

  const queryParams = {
    search: params.search,
    category: params.category,
    status: params.status,
    sort: params.sort,
    page: params.page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'products', queryParams],
    queryFn: () => adminApi.products(queryParams),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const flagMutation = useMutation({
    mutationFn: ({ id, payload }) => adminApi.updateProductFlags(id, payload),
    onSuccess: (product) => {
      toast.success(product.isPublished ? 'Product is now visible in the store.' : 'Product hidden from the store.');
      invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteProduct(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Product deleted.');
      setDeleting(null);
      invalidate();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeleting(null);
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: params.page, pages: 1, total: 0 };
  const hasFilters = Boolean(params.search || params.category || params.status || params.sort !== 'newest');

  const clearFilters = () => setParams({ search: '', category: '', status: '', sort: 'newest' });

  return (
    <div>
      <PageIntro
        title="Products"
        description="Manage your catalogue, pricing and stock. Changes go live instantly across the storefront."
        actions={
          <Button to="/admin/products/new" variant="primary" size="sm">
            <Plus className="h-4 w-4" /> Add product
          </Button>
        }
      />

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchField
          value={params.search}
          onChange={(value) => setParams({ search: value })}
          placeholder="Search by name, brand, SKU or tag…"
          className="lg:w-[320px]"
        />
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
          <Select
            aria-label="Filter by category"
            value={params.category}
            onChange={(event) => setParams({ category: event.target.value })}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by status"
            value={params.status}
            onChange={(event) => setParams({ status: event.target.value })}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort products"
            value={params.sort}
            onChange={(event) => setParams({ sort: event.target.value })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
            <Skeleton key={item} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load your products right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={Package}
            title={hasFilters ? 'No products match these filters' : 'Your catalogue is empty'}
            description={
              hasFilters
                ? 'Try adjusting your search or clearing the filters to see more products.'
                : 'Add your first product to start selling on GLAMORE.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button to="/admin/products/new" variant="primary">
                  <Plus className="h-4 w-4" /> Add product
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
                  <Th>Product</Th>
                  <Th>Category</Th>
                  <Th className="text-right">Price</Th>
                  <Th className="text-center">Stock</Th>
                  <Th className="text-center">Visibility</Th>
                  <Th className="text-center">Featured</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((product) => {
                  const busy = flagMutation.isPending && flagMutation.variables?.id === product.id;
                  return (
                    <tr key={product.id} className="transition hover:bg-cream/40">
                      <Td>
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/admin/products/${product.id}`}
                            className="block h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-cream ring-1 ring-line/70"
                          >
                            {product.images?.[0]?.url ? (
                              <img
                                src={product.images[0].url}
                                alt=""
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : null}
                          </Link>
                          <div className="min-w-0">
                            <Link
                              to={`/admin/products/${product.id}`}
                              className="line-clamp-1 text-sm font-bold text-ink transition hover:text-gold-700"
                            >
                              {product.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted">
                              {product.brand || 'GLAMORE'} · {product.variants.length}{' '}
                              {product.variants.length === 1 ? 'variant' : 'variants'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted">{product.soldCount} sold</p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <span className="inline-flex rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-ink-600">
                          {CATEGORY_LABELS[product.category] || product.category}
                        </span>
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <p className="font-bold text-ink">{formatNaira(product.price)}</p>
                        {product.compareAtPrice > product.price && (
                          <p className="text-[11px] text-muted line-through">{formatNaira(product.compareAtPrice)}</p>
                        )}
                      </Td>
                      <Td className="text-center">
                        <Badge tone={stockTone(product.totalStock)}>{product.totalStock} in stock</Badge>
                      </Td>
                      <Td>
                        <div className="flex flex-col items-center gap-1">
                          <Toggle
                            checked={product.isPublished}
                            disabled={busy}
                            label={product.isPublished ? 'Hide from store' : 'Publish to store'}
                            onChange={(next) =>
                              flagMutation.mutate({ id: product.id, payload: { isPublished: next } })
                            }
                          />
                          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                            {product.isPublished ? 'Published' : 'Hidden'}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <div className="flex flex-col items-center gap-1">
                          <Toggle
                            size="sm"
                            checked={product.isFeatured}
                            disabled={busy}
                            label={product.isFeatured ? 'Remove from featured' : 'Feature on homepage'}
                            onChange={(next) =>
                              flagMutation.mutate({ id: product.id, payload: { isFeatured: next } })
                            }
                          />
                          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                            {product.isFeatured ? 'Featured' : 'Standard'}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/product/${product.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            title="View in store"
                            aria-label={`View ${product.name} in store`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-cream hover:text-ink"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/admin/products/${product.id}`}
                            title="Edit product"
                            aria-label={`Edit ${product.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-cream hover:text-ink"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleting(product)}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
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
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} products
            </p>
            <Pagination page={params.page} pages={pagination.pages} onChange={(page) => setParams({ page })} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete this product?"
        description="This action cannot be undone."
        confirmLabel="Delete product"
      >
        {deleting && (
          <div className="space-y-3 text-sm text-ink-600">
            <p>
              <span className="font-bold text-ink">{deleting.name}</span> and its reviews will be permanently removed from
              the store. Any uploaded images will be deleted from Cloudinary.
            </p>
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800">
              Existing orders that include this product are not affected — they keep their own copy of the item details.
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
