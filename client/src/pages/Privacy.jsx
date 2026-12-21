import { Link } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import Button from '../components/ui/Button';

const LEGAL_SECTIONS = [
  {
    heading: 'Overview',
    paragraphs: [
      'GLAMORE ("we", "us", "our") respects your privacy and is committed to protecting the personal information you share with us. This Privacy Policy explains what we collect, how we use it, who we share it with and the choices you have.',
      'By using the GLAMORE website, creating an account or placing an order, you agree to the practices described in this policy.',
    ],
  },
  {
    heading: 'Information we collect',
    paragraphs: ['We only collect what we need to run our store and serve you well:'],
    list: [
      'Account details — your name, email address, phone number and a securely hashed password.',
      'Order and delivery details — your shipping address, order history, items purchased and any order notes.',
      'Payment information — payments are processed by Paystack. We never see or store your full card details; we only receive confirmation of payment status.',
      'Saved addresses — addresses you choose to save to your account for faster checkout.',
      'Reviews and messages — content you submit through product reviews, our contact form or newsletter sign-up.',
      'Technical data — limited device and usage information needed to keep the site secure and working properly.',
    ],
  },
  {
    heading: 'How we use your information',
    list: [
      'To create and manage your account and keep you signed in securely.',
      'To process orders, reserve stock, arrange delivery and provide customer support.',
      'To send transactional emails such as order confirmations, payment receipts and delivery updates.',
      'To display product reviews you have chosen to submit (after moderation).',
      'To send occasional style edits, new arrivals and offers if you subscribed to our newsletter — you can unsubscribe at any time.',
      'To prevent fraud, protect our store and comply with legal obligations.',
    ],
  },
  {
    heading: 'Payments',
    paragraphs: [
      'All payments are handled by Paystack, a leading payment processor. When you pay, you are redirected to Paystack\u2019s secure payment page and your card details are entered there — not on GLAMORE.',
      'Paystack shares a payment confirmation, reference, payment channel and response with us so we can mark your order as paid. All payment notifications are verified server-side before an order is confirmed.',
    ],
  },
  {
    heading: 'Cookies & local storage',
    paragraphs: [
      'We keep data collection to a minimum. We use a secure, HTTP-only cookie to keep you signed in, and your browser\u2019s local storage to remember your shopping bag and wishlist on your device. We do not run third-party advertising trackers.',
    ],
  },
  {
    heading: 'Sharing your information',
    paragraphs: [
      'We never sell your personal information. We only share it with trusted service providers who help us operate the store, and only as much as they need:',
    ],
    list: [
      'Paystack — to securely process your payment.',
      'Cloudinary — to host product images uploaded by our team.',
      'MongoDB Atlas — our secure database hosting provider.',
      'Our email delivery provider — to send transactional emails.',
      'Law enforcement or regulators — where required by law or to protect our rights.',
    ],
  },
  {
    heading: 'Data retention & security',
    paragraphs: [
      'We keep account and order records for as long as needed to provide our services and meet legal, tax and accounting requirements. Passwords are hashed and never stored in plain text, sessions can be revoked at any time, and access to customer data is restricted.',
      'While we work hard to protect your information, no method of transmission or storage is completely secure. Please choose a strong, unique password and keep it private.',
    ],
  },
  {
    heading: 'Your choices and rights',
    list: [
      'Access and update your name, phone number and saved addresses directly from your account.',
      'Change your password at any time from Profile & Security.',
      'Unsubscribe from marketing emails using the link in any newsletter, or by contacting us.',
      'Request a copy of your personal data, or ask us to correct or delete it where the law allows, by contacting us.',
    ],
  },
  {
    heading: 'Children\u2019s privacy',
    paragraphs: [
      'GLAMORE is intended for a general audience and is not directed to children. We do not knowingly collect personal information from anyone under 13. If you believe a child has provided us with personal information, please contact us so we can remove it.',
    ],
  },
  {
    heading: 'Changes to this policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time to reflect changes in our practices or the law. When we do, we\u2019ll revise the "last updated" date on this page. Significant changes will be highlighted on our website.',
    ],
  },
  {
    heading: 'Contact us',
    paragraphs: [
      'If you have any questions about this Privacy Policy or how your data is handled, please reach out through our contact page or email hello@glamore.com.',
    ],
  },
];

export default function Privacy() {
  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Legal"
        title="Privacy Policy"
        subtitle="Your trust matters. Here&rsquo;s exactly what information we collect, how we use it and the choices you have."
        crumbs={[{ label: 'Privacy Policy' }]}
      />
      <div className="container-lux py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-16">
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-2xl border border-line/80 bg-cream/50 p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-700">On this page</p>
              <nav className="mt-3 space-y-1.5">
                {LEGAL_SECTIONS.map((section, index) => (
                  <a
                    key={section.heading}
                    href={`#privacy-${index + 1}`}
                    className="block rounded-lg px-2.5 py-1.5 text-sm text-ink-600 transition hover:bg-white hover:text-ink"
                  >
                    {section.heading}
                  </a>
                ))}
              </nav>
              <p className="mt-4 border-t border-line/70 pt-3 text-xs text-muted">Last updated: December 2026</p>
            </div>
          </aside>

          <article className="min-w-0 max-w-3xl">
            <p className="mb-6 text-xs font-semibold text-muted lg:hidden">Last updated: December 2026</p>
            <div className="space-y-10">
              {LEGAL_SECTIONS.map((section, index) => (
                <section key={section.heading} id={`privacy-${index + 1}`} className="scroll-mt-28">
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

            <div className="mt-12 rounded-2xl border border-line/80 bg-cream/60 p-6 text-sm leading-relaxed text-ink-600">
              <p className="font-bold text-ink">Questions about your privacy?</p>
              <p className="mt-1">
                We&rsquo;re happy to help —{' '}
                <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                  contact us
                </Link>{' '}
                and we&rsquo;ll respond within 24 hours.
              </p>
              <Button to="/contact" variant="outline" size="sm" className="mt-4">
                Contact support
              </Button>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
