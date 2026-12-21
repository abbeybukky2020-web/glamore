import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const VARIANTS = {
  primary: 'bg-ink text-white hover:bg-gold-600 hover:text-white shadow-sm',
  gold: 'bg-gold text-ink hover:bg-gold-400 shadow-gold',
  outline: 'border border-ink/15 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-white',
  light: 'border border-line bg-white text-ink hover:border-gold hover:text-gold-700',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  'outline-light': 'border border-white/30 text-white hover:bg-white hover:text-ink',
};

const SIZES = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-6 text-sm',
  lg: 'h-[3.25rem] px-8 text-sm',
  icon: 'h-10 w-10',
};

export const Button = forwardRef(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    to,
    href,
    type = 'button',
    children,
    fullWidth = false,
    ...props
  },
  ref
) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    fullWidth && 'w-full',
    className
  );

  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </>
  );

  if (to && !disabled && !loading) {
    return (
      <Link to={to} className={classes} ref={ref} {...props}>
        {content}
      </Link>
    );
  }
  if (href && !disabled && !loading) {
    return (
      <a href={href} className={classes} ref={ref} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button ref={ref} type={type} className={classes} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
});

export default Button;
