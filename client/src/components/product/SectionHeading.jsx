import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export function SectionHeading({ eyebrow, title, description, action, align = 'left', className }) {
  const centered = align === 'center';
  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        centered && 'sm:flex-col sm:items-center',
        className
      )}
    >
      <div className={cn('max-w-2xl', centered && 'mx-auto text-center')}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="mt-2.5 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
          {title}
        </h2>
        {description && <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">{description}</p>}
      </div>
      {action && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-2 text-sm font-bold text-ink transition hover:text-gold-700"
        >
          {action.label}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export default SectionHeading;
