import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

export function Logo({ light = false, className = '', asLink = true }) {
  const content = (
    <span
      className={cn(
        'inline-flex select-none items-baseline font-display text-2xl font-bold tracking-[0.26em]',
        light ? 'text-white' : 'text-ink',
        className
      )}
    >
      GLAM<span className="text-gold">O</span>RE
    </span>
  );
  if (!asLink) return content;
  return (
    <Link to="/" aria-label="GLAMORE home" className="shrink-0">
      {content}
    </Link>
  );
}

export default Logo;
