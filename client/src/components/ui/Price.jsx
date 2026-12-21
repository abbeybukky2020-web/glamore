import { formatNaira } from '../../lib/utils';

const SIZES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

export function Price({ price, compareAtPrice, size = 'md', className = '' }) {
  const hasCompare = compareAtPrice && compareAtPrice > price;
  return (
    <span className={`flex flex-wrap items-baseline gap-2 ${className}`}>
      <span className={`font-bold tracking-tight text-ink ${SIZES[size] || SIZES.md}`}>{formatNaira(price)}</span>
      {hasCompare && (
        <span className={`text-ink-400 line-through ${size === 'xl' || size === 'lg' ? 'text-base' : 'text-xs sm:text-sm'}`}>
          {formatNaira(compareAtPrice)}
        </span>
      )}
    </span>
  );
}

export default Price;
