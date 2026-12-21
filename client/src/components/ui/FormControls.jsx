import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

const base =
  'w-full rounded-xl border bg-white px-4 text-sm text-ink placeholder:text-ink-300 transition focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold disabled:cursor-not-allowed disabled:bg-ink/[0.03] disabled:text-ink-400';
const normal = 'border-line hover:border-ink-200';
const invalid = 'border-red-400 focus:border-red-500 focus:ring-red-200';

function Label({ htmlFor, label, required }) {
  if (!label) return null;
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
      {label}
      {required && <span className="ml-0.5 text-gold-600">*</span>}
    </label>
  );
}

function Message({ error, hint }) {
  if (error) return <p className="text-xs font-medium text-red-600">{error}</p>;
  if (hint) return <p className="text-xs leading-relaxed text-muted">{hint}</p>;
  return null;
}

export const Input = forwardRef(function Input(
  { label, error, hint, className, containerClassName, id, required, icon: Icon, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      <Label htmlFor={inputId} label={label} required={required} />
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(base, 'h-12', error ? invalid : normal, Icon && 'pl-11', className)}
          {...props}
        />
      </div>
      <Message error={error} hint={hint} />
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, containerClassName, id, required, rows = 4, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      <Label htmlFor={inputId} label={label} required={required} />
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={cn(base, 'resize-y py-3 leading-relaxed', error ? invalid : normal, className)}
        {...props}
      />
      <Message error={error} hint={hint} />
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className, containerClassName, id, required, children, placeholder, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      <Label htmlFor={inputId} label={label} required={required} />
      <div className="relative">
        <select
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(base, 'h-12 cursor-pointer appearance-none pr-10', error ? invalid : normal, className)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      </div>
      <Message error={error} hint={hint} />
    </div>
  );
});

export const Checkbox = forwardRef(function Checkbox({ label, className, id, ...props }, ref) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <label htmlFor={inputId} className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-ink', className)}>
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-line text-ink accent-ink focus:ring-gold"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
});
