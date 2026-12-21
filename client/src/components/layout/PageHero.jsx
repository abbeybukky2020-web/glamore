import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** Consistent hero header for inner pages. */
export default function PageHero({ eyebrow, title, subtitle, crumbs = [], children, align = 'left' }) {
  const centered = align === 'center';
  return (
    <section className="border-b border-line/70 bg-cream">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-gold/10 to-transparent" aria-hidden="true" />
      <div className={`container-lux relative py-10 sm:py-14 ${centered ? 'text-center' : ''}`}>
        {crumbs.length > 0 && (
          <nav
            className={`flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted ${centered ? 'justify-center' : ''}`}
            aria-label="Breadcrumb"
          >
            <Link to="/" className="transition hover:text-gold-700">
              Home
            </Link>
            {crumbs.map((crumb) => (
              <span key={crumb.label || crumb.to} className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5" />
                {crumb.to ? (
                  <Link to={crumb.to} className="transition hover:text-gold-700">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-ink">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <p className={`eyebrow ${crumbs.length ? 'mt-6' : ''}`}>{eyebrow}</p>}
        <h1 className="mt-2.5 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
          {title}
        </h1>
        {subtitle && (
          <p className={`mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-[15px] ${centered ? 'mx-auto' : ''}`}>
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
