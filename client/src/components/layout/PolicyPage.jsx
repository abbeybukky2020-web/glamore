import { Link } from 'react-router-dom';
import PageHero from './PageHero';

/** Shared layout for legal / policy pages: sticky table of contents + sections. */
export default function PolicyPage({ eyebrow, title, subtitle, updated, sections = [], footer }) {
  return (
    <div className="bg-white">
      <PageHero eyebrow={eyebrow} title={title} subtitle={subtitle} crumbs={[{ label: title }]} />

      <div className="container-lux py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-16">
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-2xl border border-line/80 bg-cream/50 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-700">On this page</p>
              <nav className="mt-3 space-y-1.5" aria-label="Table of contents">
                {sections.map((section, index) => (
                  <a
                    key={section.heading}
                    href={`#section-${index + 1}`}
                    className="block rounded-lg px-2.5 py-1.5 text-sm text-ink-600 transition hover:bg-white hover:text-ink"
                  >
                    {section.heading}
                  </a>
                ))}
              </nav>
              {updated && <p className="mt-4 border-t border-line/70 pt-3 text-xs text-muted">Last updated: {updated}</p>}
            </div>
          </aside>

          <article className="min-w-0 max-w-3xl">
            {updated && <p className="mb-6 text-xs font-semibold text-muted lg:hidden">Last updated: {updated}</p>}
            <div className="space-y-10">
              {sections.map((section, index) => (
                <section key={section.heading} id={`section-${index + 1}`} className="scroll-mt-28">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    <span className="mr-2 text-gold-600">{String(index + 1).padStart(2, '0')}.</span>
                    {section.heading}
                  </h2>
                  <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-600">
                    {(section.paragraphs || []).map((paragraph, pIndex) => (
                      <p key={pIndex}>{paragraph}</p>
                    ))}
                    {section.list && (
                      <ul className="space-y-2 pl-1">
                        {section.list.map((item) => (
                          <li key={item} className="flex gap-3">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ))}
            </div>

            {footer !== false && (
              <div className="mt-12 rounded-2xl border border-line/80 bg-cream/60 p-6 text-sm leading-relaxed text-ink-600">
                <p className="font-bold text-ink">Questions about this policy?</p>
                <p className="mt-1">
                  Our team is happy to help —{' '}
                  <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                    contact us
                  </Link>{' '}
                  or email{' '}
                  <a href="mailto:hello@glamore.com" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                    hello@glamore.com
                  </a>
                  .
                </p>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
