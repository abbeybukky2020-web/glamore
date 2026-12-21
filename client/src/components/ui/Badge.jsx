import { cn } from '../../lib/utils';

const TONES = {
  gold: 'bg-gold-50 text-gold-700 border-gold-200',
  ink: 'bg-ink text-white border-ink',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  neutral: 'bg-ink/5 text-ink-600 border-ink/10',
  white: 'bg-white/95 text-ink border-white/60 backdrop-blur',
};

export function Badge({ tone = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none tracking-wide',
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
