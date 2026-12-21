import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { useDebounce } from '../../hooks/useDebounce';
import { cn } from '../../lib/utils';

/** Heading block used at the top of every admin screen. */
export function PageIntro({ title, description, actions, className }) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-medium text-ink">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** URL-persisted list filters (search, status, page …) shared by admin tables. */
export function useListParams(defaults = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = {};
  for (const [key, fallback] of Object.entries(defaults)) {
    const raw = searchParams.get(key);
    if (raw === null || raw === '') params[key] = fallback;
    else if (key === 'page') params[key] = Math.max(1, Number(raw) || 1);
    else params[key] = raw;
  }

  const setParams = (patch, { resetPage = true } = {}) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(patch)) {
          if (value === '' || value === undefined || value === null || value === defaults[key]) next.delete(key);
          else next.set(key, String(value));
        }
        if (resetPage && !('page' in patch)) next.delete('page');
        return next;
      },
      { replace: true }
    );
  };

  return [params, setParams];
}

/** Search input that debounces while typing and stays in sync with URL state. */
export function SearchField({ value = '', onChange, placeholder = 'Search…', className }) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text, 350);
  const committed = useRef(value);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Reflect external resets (e.g. "Clear filters") in the input.
  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (debounced === committed.current) return;
    committed.current = debounced;
    onChangeRef.current?.(debounced);
  }, [debounced]);

  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-9 text-sm text-ink placeholder:text-ink-300 transition hover:border-ink-200 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            setText('');
            committed.current = '';
            onChangeRef.current?.('');
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 transition hover:bg-cream hover:text-ink"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/** Small switch used for publish / featured toggles. */
export function Toggle({ checked, onChange, disabled, label, size = 'md' }) {
  const dimensions = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const knob = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const shift = size === 'sm' ? 'translate-x-4' : 'translate-x-5';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        dimensions,
        checked ? 'border-ink bg-ink' : 'border-line bg-ink/10'
      )}
    >
      <span
        className={cn(
          'inline-block transform rounded-full bg-white shadow transition-transform',
          knob,
          checked ? shift : 'translate-x-0.5',
          checked && 'bg-gold'
        )}
      />
    </button>
  );
}

/** Confirmation modal for destructive actions. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  tone = 'danger',
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

/** Lightweight table shell with horizontal scroll on small screens. */
export function TableWrap({ children, className }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-line/80 bg-white shadow-soft', className)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

export function Th({ children, className }) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap border-b border-line/80 bg-cream/50 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted',
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }) {
  return <td className={cn('border-b border-line/60 px-4 py-3.5 align-middle text-ink-600', className)}>{children}</td>;
}

export default PageIntro;
