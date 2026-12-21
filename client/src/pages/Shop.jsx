import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, PackageSearch, SlidersHorizontal, X } from 'lucide-react';
import ProductGrid from '../components/product/ProductGrid';
import ProductFilters from '../components/product/ProductFilters';
import Pagination from '../components/ui/Pagination';
import Button from '../components/ui/Button';
import Drawer from '../components/ui/Drawer';
import EmptyState from '../components/ui/EmptyState';
import { Select } from '../components/ui/FormControls';
import { productApi } from '../api/endpoints';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { CATEGORIES, CATEGORY_LABELS, SORT_OPTIONS } from '../lib/constants';
import { formatNaira } from '../lib/utils';

const PAGE_SIZE = 12;

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const queryClient = useQueryClient();

  const filters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      category: searchParams.get('category') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      inStock: searchParams.get('inStock') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Math.max(1, Number(searchParams.get('page')) || 1),
    }),
    [searchParams]
  );

  const updateFilters = (patch, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === '' || value === undefined || value === null) next.delete(key);
      else next.set(key, String(value));
    }
    if (resetPage && !('page' in patch)) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (filters.search) next.set('search', filters.search);
    if (filters.sort && filters.sort !== 'newest') next.set('sort', filters.sort);
    setSearchParams(next, { replace: true });
  };

  const queryParams = {
    search: filters.search,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    inStock: filters.inStock,
    sort: filters.sort,
    page: filters.page,
    limit: PAGE_SIZE,
  };

  const productsQuery = useQuery({
    queryKey: ['products', 'shop', queryParams],
    queryFn: () => productApi.list(queryParams),
    placeholderData: keepPreviousData,
  });

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: productApi.categories, staleTime: 60_000 });

  useSocketEvent('inventory:update', () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  });

  const categoryCounts = Object.fromEntries((categoriesQuery.data || []).map((category) => [category.slug, category.count]));
  const items = productsQuery.data?.items || [];
  const pagination = productsQuery.data?.pagination || { page: filters.page, pages: 1, total: 0 };

  const activeCategory = CATEGORIES.find((category) => category.slug === filters.category);
  const title = filters.search
    ? `Results for “${filters.search}”`
    : activeCategory
      ? activeCategory.label
      : 'Shop All';
  const subtitle = filters.search
    ? 'Showing pieces that match your search.'
    : activeCategory
      ? activeCategory.tagline
      : 'Everything you love, in one beautifully curated place.';

  const hasActiveFilters = Boolean(
    filters.category || filters.minPrice || filters.maxPrice || filters.inStock || filters.search
  );

  // Removable filter chips
  const chips = [];
  if (filters.category) chips.push({ key: 'category', label: CATEGORY_LABELS[filters.category] || filters.category, clear: { category: '' } });
  if (filters.search) chips.push({ key: 'search', label: `“${filters.search}”`, clear: { search: '' } });
  if (filters.minPrice || filters.maxPrice) {
    const label =
      filters.minPrice && filters.maxPrice
        ? `${formatNaira(Number(filters.minPrice))} – ${formatNaira(Number(filters.maxPrice))}`
        : filters.maxPrice
          ? `Under ${formatNaira(Number(filters.maxPrice))}`
          : `Over ${formatNaira(Number(filters.minPrice))}`;
    chips.push({ key: 'price', label, clear: { minPrice: '', maxPrice: '' } });
  }
  if (filters.inStock) chips.push({ key: 'inStock', label: 'In stock only', clear: { inStock: '' } });

  const filterProps = {
    filters,
    onChange: (patch) => updateFilters(patch),
    onClear: clearFilters,
    categoryCounts,
    hasActiveFilters,
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-9 sm:py-12">
          <nav className="flex items-center gap-1.5 text-xs font-medium text-muted" aria-label="Breadcrumb">
            <Link to="/" className="transition hover:text-gold-700">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/shop" className={activeCategory || filters.search ? 'transition hover:text-gold-700' : 'font-semibold text-ink'}>
              Shop
            </Link>
            {activeCategory && (
              <>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-semibold text-ink">{activeCategory.label}</span>
              </>
            )}
          </nav>
          <h1 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">{subtitle}</p>
        </div>
      </section>

      <div className="container-lux py-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] xl:gap-10">
          {/* Desktop filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-2xl border border-line/80 bg-white p-6 shadow-soft">
              <ProductFilters {...filterProps} />
            </div>
          </aside>

          <div className="min-w-0">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted" aria-live="polite">
                {productsQuery.isLoading ? (
                  'Loading pieces…'
                ) : (
                  <>
                    Showing <span className="font-bold text-ink">{items.length}</span> of{' '}
                    <span className="font-bold text-ink">{pagination.total}</span>{' '}
                    {pagination.total === 1 ? 'piece' : 'pieces'}
                  </>
                )}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold text-ink transition hover:border-ink lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {chips.length > 0 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-ink">
                      {chips.length}
                    </span>
                  )}
                </button>
                <Select
                  aria-label="Sort products"
                  value={filters.sort}
                  onChange={(event) => updateFilters({ sort: event.target.value === 'newest' ? '' : event.target.value })}
                  className="h-11 w-[190px] rounded-full text-[13px] font-semibold"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* Active chips */}
            {chips.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => updateFilters(chip.clear)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-gold-600"
                  >
                    {chip.label}
                    <X className="h-3.5 w-3.5" />
                    <span className="sr-only">Remove filter</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-bold text-gold-700 underline-offset-4 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Results */}
            <div className={`mt-7 transition-opacity ${productsQuery.isFetching && !productsQuery.isLoading ? 'opacity-60' : 'opacity-100'}`}>
              {productsQuery.isError ? (
                <div className="rounded-2xl border border-line bg-cream/50 p-8 text-center">
                  <p className="text-sm font-medium text-ink">We couldn&rsquo;t load products right now.</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={() => productsQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : !productsQuery.isLoading && items.length === 0 ? (
                <EmptyState
                  icon={PackageSearch}
                  title="No pieces match your filters"
                  description="Try adjusting your price range, exploring another category, or clearing your filters to see more of the collection."
                  action={
                    <Button variant="primary" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  }
                  className="rounded-2xl border border-dashed border-line bg-cream/40"
                />
              ) : (
                <ProductGrid products={items} loading={productsQuery.isLoading} skeletonCount={9} className="lg:grid-cols-3 xl:grid-cols-4" />
              )}
            </div>

            <Pagination
              page={filters.page}
              pages={pagination.pages}
              onChange={(page) => {
                updateFilters({ page: page <= 1 ? '' : page }, { resetPage: false });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="mt-12"
            />
          </div>
        </div>
      </div>

      {/* Mobile filters */}
      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter & Refine"
        side="right"
        width="w-[90%] max-w-sm"
        footer={
          <Button variant="primary" fullWidth onClick={() => setFiltersOpen(false)}>
            Show {pagination.total} {pagination.total === 1 ? 'result' : 'results'}
          </Button>
        }
      >
        <div className="px-6 py-5">
          <ProductFilters {...filterProps} />
        </div>
      </Drawer>
    </div>
  );
}
