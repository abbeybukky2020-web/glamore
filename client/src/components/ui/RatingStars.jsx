import { Star } from 'lucide-react';
import { cn } from '../../lib/utils';

const PX = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5' };

export function RatingStars({ value = 0, count, size = 'sm', showValue = false, className }) {
  const px = PX[size] || PX.sm;
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((index) => {
        const fill = Math.max(0, Math.min(1, value - index + 1));
        return (
          <span key={index} className="relative inline-flex">
            <Star className={cn(px, 'text-ink-200')} fill="currentColor" strokeWidth={0} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn(px, 'text-gold-500')} fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </span>
        );
      })}
      {showValue && <span className="ml-1 text-xs font-bold text-ink">{Number(value).toFixed(1)}</span>}
      {count !== undefined && <span className="ml-1 text-xs text-muted">({count})</span>}
    </span>
  );
}

export default RatingStars;
