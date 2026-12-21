import { useSettings } from '../../hooks/useSettings';

export function AnnouncementBar() {
  const { settings } = useSettings();
  if (!settings.announcement) return null;
  return (
    <div className="bg-ink text-cream">
      <div className="container-lux flex items-center justify-center gap-2 py-2.5 text-center">
        <span className="hidden text-gold sm:inline" aria-hidden="true">
          ✦
        </span>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] sm:text-xs">{settings.announcement}</p>
        <span className="hidden text-gold sm:inline" aria-hidden="true">
          ✦
        </span>
      </div>
    </div>
  );
}

export default AnnouncementBar;
