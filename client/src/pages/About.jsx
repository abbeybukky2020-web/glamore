import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Award, Gem, HeartHandshake, Leaf, Sparkles, Star } from 'lucide-react';
import PageHero from '../components/layout/PageHero';
import Button from '../components/ui/Button';

const IMAGE_MAIN =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80';
const IMAGE_SMALL =
  'https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=700&q=80';

const VALUES = [
  {
    icon: Gem,
    title: 'Curated, never crowded',
    text: 'We hand-pick every piece for quality, wearability and that special something. If we wouldn\u2019t wear it ourselves, it doesn\u2019t make the edit.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer obsessed',
    text: 'From helpful styling advice to real-time order tracking, we\u2019re here at every step — before, during and after your purchase.',
  },
  {
    icon: Leaf,
    title: 'Thoughtful choices',
    text: 'We favour reusable, cruelty-free and long-lasting products, and we package every order with care (and minimal waste).',
  },
  {
    icon: Award,
    title: 'Quality you can feel',
    text: 'Every item is checked before it leaves us, and our beauty and jewellery lines are held to the same high standards.',
  },
];

const MILESTONES = [
  { value: '7', label: 'Curated categories', detail: 'Clothing, jewellery, nails, shoes, bags, beauty & accessories' },
  { value: '100%', label: 'Secure payments', detail: 'Every transaction encrypted and verified via Paystack' },
  { value: '36+1', label: 'States & FCT served', detail: 'Nationwide delivery with live tracking on every order' },
  { value: '7 days', label: 'Easy returns', detail: 'Shop with confidence — we\u2019ll make it right' },
];

export default function About() {
  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Our Story"
        title="Style, beauty and confidence — curated for you."
        subtitle="GLAMORE was born from a simple belief: when you look good, you feel unstoppable. We bring together the pieces that help you express who you are — all in one beautifully curated place."
        crumbs={[{ label: 'About' }]}
      />

      {/* Story */}
      <section className="py-16 lg:py-24">
        <div className="container-lux grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative mx-auto w-full max-w-lg lg:max-w-none"
          >
            <div className="overflow-hidden rounded-t-[8rem] rounded-b-3xl bg-cream shadow-lux">
              <img src={IMAGE_MAIN} alt="Curated GLAMORE style" className="aspect-[4/5] w-full object-cover" />
            </div>
            <div className="absolute -bottom-8 -right-2 hidden w-48 overflow-hidden rounded-3xl border-4 border-white bg-cream shadow-lux sm:block lg:-right-8 lg:w-56">
              <img src={IMAGE_SMALL} alt="GLAMORE nail studio" className="aspect-square w-full object-cover" />
            </div>
            <div className="absolute -left-3 top-8 hidden rounded-2xl bg-ink px-4 py-3 text-white shadow-lux sm:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">Since day one</p>
              <p className="mt-0.5 font-display text-lg font-semibold">Made for you</p>
            </div>
          </motion.div>

          <div>
            <p className="eyebrow">Why GLAMORE</p>
            <h2 className="mt-3 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              More than a store — <span className="italic text-gold-600">your personal style destination.</span>
            </h2>
            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-ink-600">
              <p>
                We know how overwhelming shopping online can feel — endless tabs, uncertain quality, and the wait to find out
                if something lives up to the photos. GLAMORE was created to take the guesswork out of looking and feeling
                amazing.
              </p>
              <p>
                Instead of an endless catalogue, we curate. Instead of chasing trends, we focus on pieces you&rsquo;ll reach for
                again and again — the wrap dress that earns compliments, the gold necklace that goes with everything, the
                press-on set that makes a Tuesday feel like an occasion.
              </p>
              <p>
                Every order is backed by secure payments, real-time stock updates, live order tracking and a team that genuinely
                cares. Because confidence isn&rsquo;t just what you wear — it&rsquo;s how you feel about where you bought it.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/shop" variant="primary" size="lg">
                Shop the collection <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/contact" variant="outline" size="lg">
                Talk to our team
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-cream/60 py-16 lg:py-24">
        <div className="container-lux">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">What we stand for</p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">The GLAMORE promise</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">
              Four commitments guide every decision we make — from the products we stock to the way we package your order.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }, index) => (
              <motion.article
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.07 }}
                className="rounded-3xl border border-line/80 bg-white p-6 shadow-soft"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section className="bg-ink py-16 text-white lg:py-20">
        <div className="container-lux">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((item) => (
              <div key={item.label} className="border-l-2 border-gold/50 pl-5">
                <p className="font-display text-4xl font-semibold text-gold-300 sm:text-5xl">{item.value}</p>
                <p className="mt-2 text-sm font-bold uppercase tracking-[0.14em] text-white">{item.label}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-white/55">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 lg:py-24">
        <div className="container-lux">
          <div className="relative overflow-hidden rounded-3xl bg-gold-50 px-6 py-12 text-center ring-1 ring-gold-200 sm:px-12">
            <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-gold/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-gold-700 shadow-soft">
                <Sparkles className="h-3.5 w-3.5" /> Ready when you are
              </span>
              <h2 className="mt-5 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
                Find something that feels like <span className="italic">you.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-600 sm:text-[15px]">
                Browse the latest edit or get in touch — our stylists love a good challenge.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button to="/shop" variant="primary" size="lg">
                  Start shopping <ArrowRight className="h-4 w-4" />
                </Button>
                <Button to="/faq" variant="light" size="lg">
                  Read our FAQs
                </Button>
              </div>
              <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-600">
                <Star className="h-3.5 w-3.5 text-gold-600" fill="currentColor" strokeWidth={0} />
                Trusted by style-conscious shoppers across Nigeria
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
