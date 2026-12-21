import { useEffect, useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import Button from '../ui/Button';
import { CATEGORIES } from '../../lib/constants';
import { cn, formatNaira } from '../../lib/utils';

/** Filters shared by the desktop sidebar and the mobile filter drawer on the Shop page. */
export function ProductFilters({ filters, onChange, onClear, categoryCounts = {}, hasActiveFilters }) {
  const [minInput, setMinInput] = useState(filters.minPrice || '');
  const [maxInput, setMaxInput] = useState(filters.maxPrice || '');

  useEffect(() => {
    setMinInput(filters.minPrice || '');
    setMaxInput(filters.maxPrice || '');
  }, [filters.minPrice, filters.maxPrice]);

  const applyPrice = (event) => {
    event.preventDefault();
    let min = minInput === '' ? '' : Math.max(0, Number(minInput) || 0);
    let max = maxInput === '' ? '' : Math.max(0, Number(maxInput) || 0);
    if (min !== '' && max !== '' && Number(min) > Number(max)) [min, max] = [max, min];
    onChange({ minPrice: min === '' ? '' : String(min), maxPrice: max === '' ? '' : String(max) });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-ink">
          <SlidersHorizontal className="h-4 w-4 text-gold-600" /> Filters
        </h2>
        {hasActiveFilters && (
          <button type="button" onClick={onClear} className="text-xs font-bold text-gold-700 underline-offset-4 hover:underline">
            Clear all
          </button>
        )}
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-sm font-bold text-ink">Category</h3>
        <ul className="mt-3 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => onChange({ category: '' })}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition',
                !filters.category ? 'bg-ink font-bold text-white' : 'text-ink-600 hover:bg-cream hover:text-ink'
              )}
            >
              All categories
            </button>
          </li>
          {CATEGORIES.map((category) => {
            const active = filters.category === category.slug;
            return (
              <li key={category.slug}>
                <button
                  type="button"
                  onClick={() => onChange({ category: active ? '' : category.slug })}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition',
                    active ? 'bg-ink font-bold text-white' : 'text-ink-600 hover:bg-cream hover:text-ink'
                  )}
                >
                  <span className="flex items-center gap-2">
                    {active && <Check className="h-3.5 w-3.5 text-gold" />}
                    {category.label}
                  </span>
                  {categoryCounts[category.slug] !== undefined && (
                    <span className={cn('text-xs', active ? 'text-white/60' : 'text-ink-400')}>{categoryCounts[category.slug]}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Price */}
      <form onSubmit={applyPrice}>
        <h3 className="text-sm font-bold text-ink">Price range</h3>
        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-400">₦</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
              placeholder="Min"
              aria-label="Minimum price"
              className="h-11 w-full rounded-xl border border-line bg-white pl-7 pr-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <span className="text-ink-300">—</span>
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-400">₦</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={maxInput}
              onChange={(event) => setMaxInput(event.target.value)}
              placeholder="Max"
              aria-label="Maximum price"
              className="h-11 w-full rounded-xl border border-line bg-white pl-7 pr-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ['', '30000'],
            ['30000', '70000'],
            ['70000', ''],
          ].map(([min, max]) => (
            <button
              key={`${min}-${max}`}
              type="button"
              onClick={() => {
                setMinInput(min);
                setMaxInput(max);
                onChange({ minPrice: min, maxPrice: max });
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] font-semibold transition',
                String(filters.minPrice || '') === min && String(filters.maxPrice || '') === max
                  ? 'border-ink bg-ink text-white'
                  : 'border-line text-ink-600 hover:border-gold hover:text-gold-700'
              )}
            >
              {min && max ? `${formatNaira(Number(min))} – ${formatNaira(Number(max))}` : max ? `Under ${formatNaira(Number(max))}` : `Over ${formatNaira(Number(min))}`}
            </button>
          ))}
        </div>
        <Button type="submit" variant="outline" size="sm" className="mt-3 w-full">
          Apply price
        </Button>
      </form>

      {/* Availability */}
      <div>
        <h3 className="text-sm font-bold text-ink">Availability</h3>
        <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-sm text-ink transition hover:border-gold">
          <input
            type="checkbox"
            checked={Boolean(filters.inStock)}
            onChange={(event) => onChange({ inStock: event.target.checked ? 'true' : '' })}
            className="h-4 w-4 cursor-pointer accent-ink"
          />
          In stock only
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClear}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-xs font-bold text-ink transition hover:border-ink"
        >
          <X className="h-3.5 w-3.5" /> Clear filters
        </button>
      )}
    </div>
  );
}

export default ProductFilters;
