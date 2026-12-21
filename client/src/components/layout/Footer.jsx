import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Facebook, Instagram, Lock, Mail, MapPin, Music2, Phone, Send, Twitter } from 'lucide-react';
import Logo from '../ui/Logo';
import { useSettings } from '../../hooks/useSettings';
import { useToast } from '../../context/ToastContext';
import { contactApi } from '../../api/endpoints';
import { CATEGORIES } from '../../lib/constants';
import { getErrorMessage } from '../../lib/utils';

const CARE_LINKS = [
  { to: '/contact', label: 'Contact Us' },
  { to: '/faq', label: 'FAQs' },
  { to: '/shipping-returns', label: 'Shipping & Returns' },
  { to: '/track-order', label: 'Track Your Order' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Service' },
];

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const response = await contactApi.subscribe(email.trim());
      toast.success(response.message || "You're on the list!");
      setEmail('');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-4">
      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 p-1.5 pl-5 focus-within:border-gold">
        <Mail className="h-4 w-4 shrink-0 text-gold" />
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Your email address"
          aria-label="Email address"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-ink transition hover:bg-gold-400 disabled:opacity-60"
          aria-label="Subscribe to the newsletter"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2.5 text-xs text-white/45">Style edits, new arrivals and members-only offers. No spam, ever.</p>
    </form>
  );
}

export function Footer() {
  const { settings } = useSettings();
  const year = new Date().getFullYear();

  const socials = [
    { href: settings.instagram, label: 'Instagram', Icon: Instagram },
    { href: settings.tiktok, label: 'TikTok', Icon: Music2 },
    { href: settings.twitter, label: 'X (Twitter)', Icon: Twitter },
    { href: settings.facebook, label: 'Facebook', Icon: Facebook },
  ].filter((social) => social.href);

  return (
    <footer className="bg-ink text-white/65">
      {/* Newsletter */}
      <div className="border-b border-white/10">
        <div className="container-lux grid gap-8 py-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold">The GLAMORE List</p>
            <h2 className="mt-3 font-display text-3xl font-medium leading-tight text-white sm:text-4xl">
              Be first to know what&rsquo;s new.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/55">
              Join our community for early access to new collections, beauty edits and exclusive subscriber offers.
            </p>
          </div>
          <div className="lg:pl-10">
            <NewsletterForm />
          </div>
        </div>
      </div>

      {/* Main columns */}
      <div className="container-lux grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">{settings.tagline}</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/45">
            GLAMORE is your destination for fashion, jewellery, nails, shoes, bags, beauty and accessories — curated to help you look and feel extraordinary.
          </p>
          {socials.length > 0 && (
            <div className="mt-6 flex items-center gap-2.5">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-gold hover:bg-gold hover:text-ink"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/shop" className="transition hover:text-gold">
                Shop All
              </Link>
            </li>
            {CATEGORIES.map((category) => (
              <li key={category.slug}>
                <Link to={`/shop?category=${category.slug}`} className="transition hover:text-gold">
                  {category.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">Customer Care</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {CARE_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition hover:text-gold">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/about" className="transition hover:text-gold">
                Our Story
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white">Get in Touch</h3>
          <ul className="mt-4 space-y-3.5 text-sm">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <a href={`tel:${String(settings.phone).replace(/\s+/g, '')}`} className="transition hover:text-gold">
                {settings.phone}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <a href={`mailto:${settings.email}`} className="break-all transition hover:text-gold">
                {settings.email}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>
                Monday – Saturday
                <br />
                9:00am – 6:00pm WAT
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="container-lux flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/45 sm:flex-row">
          <p>© {year} GLAMORE. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-gold" />
            Secure payments powered by Paystack
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
