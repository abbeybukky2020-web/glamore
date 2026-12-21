import { cn } from '../../lib/utils';

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
      {Icon && (
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gold-50 text-gold-600">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="font-display text-2xl font-medium text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export default EmptyState;
