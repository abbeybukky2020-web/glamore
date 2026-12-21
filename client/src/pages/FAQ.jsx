import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';
import PageHero from '../components/layout/PageHero';
import Button from '../components/ui/Button';
import { cn } from '../lib/utils';

const FAQ_GROUPS = [
  {
    title: 'Orders & Payment',
    items: [
      {
        q: 'What payment methods do you accept?',
        a: 'We accept card payments, bank transfers, USSD and other methods supported by Paystack. All payments are processed on Paystack\u2019s secure checkout page — we never see or store your card details.',
      },
      {
        q: 'Is it safe to pay on GLAMORE?',
        a: 'Yes. Your payment is handled entirely by Paystack, a certified payment processor. Every transaction is verified server-side and an order is only confirmed once payment is received. If you are ever charged without a confirmed order, contact us and we will resolve it promptly.',
      },
      {
        q: 'Can I use a coupon code?',
        a: 'Absolutely. Enter your coupon code in the Coupon box on the checkout page. It is validated securely when you place your order. If a coupon covers your entire total, your order is confirmed instantly with no payment step.',
      },
      {
        q: 'I placed an order but didn\u2019t finish payment. What happens now?',
        a: 'Your items are reserved for 30 minutes. You can complete payment from the order page in My Account before the timer runs out. If payment isn\u2019t completed in time, the order is cancelled automatically and the items return to stock — you won\u2019t be charged.',
      },
    ],
  },
  {
    title: 'Shipping & Delivery',
    items: [
      {
        q: 'Do you deliver nationwide?',
        a: 'Yes — we deliver to all 36 states and the Federal Capital Territory. Delivery typically takes 1–2 business days in Lagos and Abuja, 2–4 business days in other major cities, and 3–6 business days elsewhere.',
      },
      {
        q: 'How much does shipping cost?',
        a: 'We charge one flat shipping fee per order, shown at checkout. Orders above our free-shipping threshold ship for free — you&rsquo;ll see the threshold and your progress toward it in your shopping bag.',
      },
      {
        q: 'How do I track my order?',
        a: 'Signed-in customers can view live status updates in My Account → My Orders. Guests can use the Track Order page with their order number and email. Once your order ships, the courier and tracking number appear on your order page.',
      },
    ],
  },
  {
    title: 'Products & Returns',
    items: [
      {
        q: 'Are my favourite items always in stock?',
        a: 'Stock is updated in real time. If a size or colour is low or sold out, you\u2019ll see it immediately on the product page. Adding an item to your bag does not reserve it — stock is reserved when you place your order.',
      },
      {
        q: 'What is your returns policy?',
        a: 'You can request a return within 7 days of delivery, provided items are unused, in their original packaging and resalable. For hygiene reasons, opened beauty products, worn press-on nails and pierced jewellery cannot be returned unless faulty. See our Shipping & Returns page for full details.',
      },
      {
        q: 'How do I leave a review?',
        a: 'Sign in, open the product page and click "Write a review". Reviews are checked by our team before they appear on the site, and verified purchases are marked with a badge.',
      },
    ],
  },
  {
    title: 'Your Account',
    items: [
      {
        q: 'How do I reset my password?',
        a: 'Click "Forgot password?" on the sign-in page and enter your email address. If an account exists for that email, we&rsquo;ll send you a secure reset link that expires in 30 minutes.',
      },
      {
        q: 'Can I save my delivery addresses?',
        a: 'Yes. Add or edit addresses under My Account → Addresses, or save one automatically when you enter a new address at checkout. You can choose a saved address with one tap when you order next.',
      },
      {
        q: 'Is my wishlist saved if I come back later?',
        a: 'Your wishlist and shopping bag are saved on the device and browser you used, so they&rsquo;ll be right there when you return.',
      },
    ],
  },
];

function FaqItem({ question, answer, open, onToggle }) {
  return (
    <div className="border-b border-line/70 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="text-[15px] font-bold text-ink">{question}</span>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition',
            open ? 'rotate-180 border-gold bg-gold text-ink' : 'border-line text-ink-600'
          )}
        >
          <ChevronDown className="h-4 w-4" />
        </span>
      </button>
      <div
        className={cn(
          'grid transition-all duration-300 ease-out',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <p className="pb-5 pr-10 text-[15px] leading-relaxed text-ink-600">{answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function FAQ() {
  const [open, setOpen] = useState('0-0');

  return (
    <div className="bg-white">
      <PageHero
        align="center"
        eyebrow="Help Centre"
        title="Frequently asked questions"
        subtitle="Quick answers about payments, delivery, returns and your GLAMORE account. Can&rsquo;t find what you need? Our team is one message away."
        crumbs={[{ label: 'FAQ' }]}
      />

      <div className="container-lux py-14 lg:py-20">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="h-fit lg:sticky lg:top-28">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-700">Topics</p>
            <nav className="mt-3 space-y-1.5">
              {FAQ_GROUPS.map((group) => (
                <a
                  key={group.title}
                  href={`#faq-${group.title.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                  className="block rounded-lg px-2.5 py-1.5 text-sm text-ink-600 transition hover:bg-cream hover:text-ink"
                >
                  {group.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className="space-y-10">
            {FAQ_GROUPS.map((group, groupIndex) => {
              const id = `faq-${group.title.toLowerCase().replace(/[^a-z]+/g, '-')}`;
              return (
                <section key={group.title} id={id} className="scroll-mt-28">
                  <h2 className="font-display text-2xl font-medium text-ink">{group.title}</h2>
                  <div className="mt-4 rounded-2xl border border-line/80 bg-white px-6 shadow-soft">
                    {group.items.map((item, itemIndex) => {
                      const key = `${groupIndex}-${itemIndex}`;
                      return (
                        <FaqItem
                          key={key}
                          question={item.q}
                          answer={item.a}
                          open={open === key}
                          onToggle={() => setOpen((current) => (current === key ? null : key))}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}

            <div className="flex flex-col items-center gap-4 rounded-3xl bg-ink px-6 py-9 text-center text-white sm:flex-row sm:justify-between sm:text-left">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold">
                  <MessageCircleQuestion className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-display text-xl font-semibold">Still have a question?</p>
                  <p className="mt-1 text-sm text-white/60">Send us a message — we usually reply within 24 hours.</p>
                </div>
              </div>
              <Button to="/contact" variant="gold">
                Contact us
              </Button>
            </div>

            <p className="text-center text-xs text-muted">
              Prefer reading the fine print? See our{' '}
              <Link to="/shipping-returns" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                Shipping &amp; Returns
              </Link>
              ,{' '}
              <Link to="/privacy" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link to="/terms" className="font-bold text-gold-700 underline-offset-4 hover:underline">
                Terms of Service
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
