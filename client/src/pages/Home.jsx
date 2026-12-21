import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Gem, Lock, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import Button from '../components/ui/Button';
import RatingStars from '../components/ui/RatingStars';
import SectionHeading from '../components/product/SectionHeading';
import ProductGrid from '../components/product/ProductGrid';
import { productApi } from '../api/endpoints';
import { useSettings } from '../hooks/useSettings';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { CATEGORIES } from '../lib/constants';
import { formatNaira } from '../lib/utils';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=80';
const EDIT_IMAGE =
  'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1100&q=80';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (delay = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] } }),
};

const MARQUEE = ['Clothing', 'Jewellery', 'Nails', 'Shoes', 'Bags', 'Beauty', 'Accessories'];

const PROMISES = [
  { icon: Gem, title: 'Curated with care', text: 'Every piece is hand-selected and quality-checked before it reaches you.' },
  { icon: Lock, title: 'Secure checkout', text: 'Pay safely by card, bank transfer or USSD — powered by Paystack.' },
  { icon: Truck, title: 'Delivered with tracking', text: 'Fast nationwide delivery with live status updates on every order.' },
];

const TESTIMONIALS = [
  {
    quote: 'My wrap dress arrived beautifully packaged and the fit is perfection. GLAMORE has become my go-to for every occasion.',
    name: 'Adaeze O.',
    location: 'Lagos',
  },
  {
    quote: 'The gold necklace is even more gorgeous in person. Checkout was smooth and I could track my delivery the whole way.',
    name: 'Tola A.',
    location: 'Abuja',
  },
  {
    quote: 'From the press-on nails to the perfume, everything feels so luxe. Ordering again — my friends keep asking where I shop!',
    name: 'Chiamaka E.',
    location: 'Port Harcourt',
  },
];

export default function Home() {
  const { settings } = useSettings();
  const queryClient = useQueryClient();

  const featured = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => productApi.list({ featured: 'true', limit: 8, sort: 'popular' }),
  });
  const newArrivals = useQuery({
    queryKey: ['products', 'new-arrivals'],
    queryFn: () => productApi.list({ sort: 'newest', limit: 4 }),
  });
  const bestSellers = useQuery({
    queryKey: ['products', 'best-sellers'],
    queryFn: () => productApi.list({ sort: 'popular', limit: 4 }),
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: productApi.categories, staleTime: 60_000 });

  // Live inventory: refresh product rails whenever stock changes anywhere.
  useSocketEvent('inventory:update', () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  });

  const categoryCounts = Object.fromEntries((categories.data || []).map((category) => [category.slug, category.count]));
  const featuredItems = featured.data?.items || [];
  const newItems = newArrivals.data?.items || [];
  const bestItems = bestSellers.data?.items || [];
  const totalProducts = newArrivals.data?.pagination?.total;

  return (
    <div className="overflow-hidden">
      {/* ───────────── Hero ───────────── */}
      <section className="relative bg-cream">
        <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />

        <div className="container-lux relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-24">
          <div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={0} className="eyebrow">
              Fashion • Beauty • Everything In Between
            </motion.p>
            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={0.08}
              className="mt-5 font-display text-[2.75rem] font-medium leading-[1.04] tracking-tight text-ink sm:text-6xl xl:text-[4.6rem]"
            >
              Your Style.
              <br />
              Your Beauty.
              <br />
              <span className="italic text-gold-600">Your Confidence.</span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={0.16}
              className="mt-6 max-w-xl text-[15px] leading-relaxed text-ink-600 sm:text-base"
            >
              Welcome to GLAMORE — a thoughtfully curated destination for statement clothing, fine jewellery,
              salon-worthy nails, beautiful shoes and bags, and beauty essentials you&rsquo;ll reach for every day.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0.24} className="mt-8 flex flex-wrap gap-3">
              <Button to="/shop" variant="gold" size="lg">
                Shop the Collection
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/shop?sort=newest" variant="outline" size="lg">
                Explore New In
              </Button>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={0.32}
              className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3"
            >
              <div className="flex -space-x-3">
                {[
                  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80',
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
                  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80',
                ].map((src, index) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 rounded-full border-2 border-cream object-cover"
                    style={{ zIndex: 3 - index }}
                  />
                ))}
              </div>
              <div>
                <RatingStars value={5} />
                <p className="mt-0.5 text-xs font-medium text-ink-600">Loved by style-conscious shoppers nationwide</p>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="relative mx-auto w-full max-w-[460px] lg:max-w-none"
          >
            <div className="absolute -inset-3 translate-x-3 translate-y-4 rounded-t-[11rem] rounded-b-[2.25rem] border border-gold/60" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[11rem] rounded-b-[2.25rem] bg-cream-200 shadow-lux">
              <img src={HERO_IMAGE} alt="A stylish woman wearing a curated GLAMORE look" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
            </div>

            <div className="absolute right-4 top-20 hidden animate-float rounded-2xl bg-ink/95 px-4 py-3 text-white shadow-lux backdrop-blur sm:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">New Season</p>
              <p className="mt-0.5 font-display text-base font-semibold">The Luxe Edit</p>
            </div>

            <div className="absolute -bottom-5 left-3 flex items-center gap-3 rounded-2xl border border-line/70 bg-white/95 px-4 py-3 shadow-lux backdrop-blur sm:left-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink">Complimentary shipping</p>
                <p className="text-[11px] text-muted">On orders over {formatNaira(settings.freeShippingThreshold)}</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Category marquee */}
        <div className="border-t border-gold/20 bg-ink">
          <div className="container-lux flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-4">
            {MARQUEE.map((item, index) => (
              <span key={item} className="flex items-center gap-6">
                <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/75 sm:text-[11px]">{item}</span>
                {index < MARQUEE.length - 1 && <span className="text-gold">✦</span>}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Categories ───────────── */}
      <section className="py-16 lg:py-24">
        <div className="container-lux">
          <SectionHeading
            eyebrow="Shop by Category"
            title="Find your next obsession"
            description="Seven curated worlds, one destination. From wardrobe staples to the finishing touches that make an outfit unforgettable."
            action={{ to: '/shop', label: 'View all products' }}
          />
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {CATEGORIES.map((category, index) => (
              <motion.div
                key={category.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.3) }}
              >
                <Link
                  to={`/shop?category=${category.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-cream"
                >
                  <img
                    src={category.image}
                    alt={category.label}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
                  {categoryCounts[category.slug] !== undefined && (
                    <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-ink backdrop-blur">
                      {categoryCounts[category.slug]} {categoryCounts[category.slug] === 1 ? 'piece' : 'pieces'}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <h3 className="font-display text-xl font-medium text-white sm:text-2xl">{category.label}</h3>
                    <p className="mt-1 hidden text-xs leading-snug text-white/70 sm:block">{category.tagline}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-300 transition group-hover:gap-2.5">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: 0.35 }}
            >
              <Link
                to="/shop"
                className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-2xl bg-ink p-5 text-white sm:p-6"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/20 blur-2xl" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-gold">The Full Edit</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 transition group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div>
                  <p className="font-display text-2xl font-medium leading-snug sm:text-3xl">
                    Can&rsquo;t choose?
                    <br />
                    <span className="italic text-gold-300">Shop everything.</span>
                  </p>
                  <p className="mt-2 text-xs text-white/55">
                    {totalProducts ? `${totalProducts} pieces waiting to be discovered.` : 'Something for every mood and moment.'}
                  </p>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ───────────── Featured ───────────── */}
      <section className="bg-cream/60 py-16 lg:py-24">
        <div className="container-lux">
          <SectionHeading
            eyebrow="Curated For You"
            title="Featured pieces"
            description="The most-loved styles our customers can&rsquo;t stop adding to their bags."
            action={{ to: '/shop', label: 'Shop all featured' }}
          />
          <div className="mt-10">
            {featured.isError ? (
              <p className="rounded-2xl border border-line bg-white p-6 text-sm text-muted">
                We couldn&rsquo;t load featured products right now. Please refresh the page to try again.
              </p>
            ) : (
              <ProductGrid
                products={featuredItems}
                loading={featured.isLoading}
                skeletonCount={8}
              />
            )}
          </div>
        </div>
      </section>

      {/* ───────────── Editorial promise ───────────── */}
      <section className="bg-ink text-white">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[320px] overflow-hidden lg:min-h-[560px]">
            <img src={EDIT_IMAGE} alt="A curated edit of GLAMORE beauty products" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/60 via-ink/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-ink" />
            <div className="absolute bottom-6 left-6 rounded-2xl bg-white/95 px-5 py-4 text-ink shadow-lux backdrop-blur">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-700">Always fresh</p>
              <p className="mt-1 font-display text-xl font-semibold">New drops every week</p>
            </div>
          </div>
          <div className="flex items-center px-6 py-14 sm:px-12 lg:px-16 lg:py-20 xl:px-24">
            <div className="max-w-lg">
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold">The GLAMORE Promise</p>
              <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl xl:text-[2.75rem]">
                Luxury finds, thoughtfully curated — delivered to your door.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/60 sm:text-[15px]">
                We believe getting dressed should feel like a moment of joy. That&rsquo;s why every GLAMORE piece is chosen for
                quality, style and that unmistakable feeling of confidence.
              </p>
              <ul className="mt-8 space-y-5">
                {PROMISES.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-gold ring-1 ring-gold/25">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-white">{title}</span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-white/55">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Button to="/shop" variant="gold" size="lg" className="mt-9">
                Discover the Collection
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── New arrivals ───────────── */}
      <section className="py-16 lg:py-24">
        <div className="container-lux">
          <SectionHeading
            eyebrow="Fresh Off The Rack"
            title="New arrivals"
            description="Just landed and ready to be styled — be the first to make them yours."
            action={{ to: '/shop?sort=newest', label: 'Shop new in' }}
          />
          <div className="mt-10">
            <ProductGrid products={newItems} loading={newArrivals.isLoading} skeletonCount={4} />
          </div>
        </div>
      </section>

      {/* ───────────── Best sellers ───────────── */}
      <section className="bg-cream/60 py-16 lg:py-24">
        <div className="container-lux">
          <SectionHeading
            eyebrow="Most Loved"
            title="Best sellers"
            description="Tried, tested and adored — these are the pieces flying off our virtual shelves."
            action={{ to: '/shop?sort=popular', label: 'Shop best sellers' }}
          />
          <div className="mt-10">
            <ProductGrid products={bestItems} loading={bestSellers.isLoading} skeletonCount={4} />
          </div>
        </div>
      </section>

      {/* ───────────── Testimonials ───────────── */}
      <section className="pb-20 pt-4 lg:pb-28 lg:pt-8">
        <div className="container-lux">
          <SectionHeading
            align="center"
            eyebrow="Kind Words"
            title="Loved by our customers"
            description="Real style, real confidence — here&rsquo;s what the GLAMORE community has to say."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <motion.figure
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="flex flex-col rounded-3xl border border-line/80 bg-white p-7 shadow-soft"
              >
                <RatingStars value={5} size="md" />
                <blockquote className="mt-5 flex-1 font-display text-lg font-medium leading-relaxed text-ink">
                  &ldquo;{testimonial.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-line/70 pt-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-sm font-bold text-gold">
                    {testimonial.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink">{testimonial.name}</span>
                    <span className="block text-xs text-muted">{testimonial.location}</span>
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>

          <div className="mt-14 flex flex-col items-center gap-4 rounded-3xl bg-gold-50 px-6 py-10 text-center ring-1 ring-gold-200 sm:flex-row sm:justify-between sm:text-left">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-gold-700 shadow-soft">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <p className="font-display text-xl font-semibold text-ink">Need help finding the perfect piece?</p>
                <p className="mt-1 text-sm text-ink-600">Our stylists are happy to help — reach out any time.</p>
              </div>
            </div>
            <Button to="/contact" variant="primary">
              Talk to us
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
