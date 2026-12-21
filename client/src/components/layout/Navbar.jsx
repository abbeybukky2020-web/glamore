import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import Logo from '../ui/Logo';
import Drawer from '../ui/Drawer';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES } from '../../lib/constants';
import { cn } from '../../lib/utils';

const NAV_LINKS = [
  { to: '/shop', label: 'Shop All', end: true },
];

const SECONDARY_LINKS = [
  { to: '/shop?sort=newest', label: 'New In' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const PROMO_IMAGE =
  'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=700&q=80';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef(null);
  const megaRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { count: cartCount, openDrawer } = useCart();
  const { count: wishlistCount } = useWishlist();
  const toast = useToast();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setMegaOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    navigate(`/shop?search=${encodeURIComponent(term)}`);
    setQuery('');
    setSearchOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.success('You have been signed out.');
    navigate('/');
  };

  const accountPath = isAdmin ? '/admin' : '/account/orders';

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b bg-white/95 backdrop-blur-md transition-shadow duration-300',
        scrolled ? 'border-line/80 shadow-soft' : 'border-line/50'
      )}
    >
      <div className="container-lux flex h-[4.5rem] items-center justify-between gap-3">
        {/* Left */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo className="text-xl sm:text-2xl" />
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'link-underline text-[13px] font-bold uppercase tracking-[0.14em] transition-colors',
                  isActive ? 'text-ink after:w-full' : 'text-ink-600 hover:text-ink'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}

          <div
            ref={megaRef}
            className="relative"
            onMouseEnter={() => setMegaOpen(true)}
            onMouseLeave={() => setMegaOpen(false)}
          >
            <button
              type="button"
              onClick={() => setMegaOpen((open) => !open)}
              aria-expanded={megaOpen}
              aria-haspopup="true"
              className="link-underline flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-ink-600 transition-colors hover:text-ink"
            >
              Categories
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', megaOpen && 'rotate-180')} />
            </button>

            <AnimatePresence>
              {megaOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-1/2 top-full z-50 mt-4 w-[min(780px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-3xl border border-line/80 bg-white p-6 shadow-lux"
                >
                  <div className="grid grid-cols-[1fr_1fr_230px] gap-6">
                    <div className="grid gap-1">
                      {CATEGORIES.slice(0, 4).map((category) => (
                        <Link
                          key={category.slug}
                          to={`/shop?category=${category.slug}`}
                          className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-cream"
                        >
                          <img
                            src={category.image}
                            alt=""
                            loading="lazy"
                            className="h-11 w-11 rounded-lg object-cover"
                          />
                          <span>
                            <span className="block text-sm font-bold text-ink group-hover:text-gold-700">{category.label}</span>
                            <span className="block text-xs text-muted">{category.tagline}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="grid gap-1">
                      {CATEGORIES.slice(4).map((category) => (
                        <Link
                          key={category.slug}
                          to={`/shop?category=${category.slug}`}
                          className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-cream"
                        >
                          <img
                            src={category.image}
                            alt=""
                            loading="lazy"
                            className="h-11 w-11 rounded-lg object-cover"
                          />
                          <span>
                            <span className="block text-sm font-bold text-ink group-hover:text-gold-700">{category.label}</span>
                            <span className="block text-xs text-muted">{category.tagline}</span>
                          </span>
                        </Link>
                      ))}
                      <Link
                        to="/shop"
                        className="mt-1 flex items-center gap-3 rounded-xl p-2 text-sm font-bold text-gold-700 transition hover:bg-cream"
                      >
                        Shop all products →
                      </Link>
                    </div>
                    <Link
                      to="/shop?sort=newest"
                      className="group relative flex min-h-[230px] flex-col justify-end overflow-hidden rounded-2xl p-5 text-white"
                    >
                      <img
                        src={PROMO_IMAGE}
                        alt="The new season edit"
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
                      <div className="relative">
                        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-gold-300">Just dropped</p>
                        <p className="mt-1 font-display text-lg font-semibold">The New Season Edit</p>
                        <p className="mt-1 text-xs text-white/75">Fresh styles, delivered nationwide.</p>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {SECONDARY_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="link-underline text-[13px] font-bold uppercase tracking-[0.14em] text-ink-600 transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right icons */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-cream',
              searchOpen ? 'text-gold-700' : 'text-ink'
            )}
            aria-label="Search products"
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <Link
            to={accountPath}
            className="hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream sm:flex"
            aria-label={user ? 'My account' : 'Sign in'}
            title={user ? (isAdmin ? 'Admin dashboard' : 'My account') : 'Sign in'}
          >
            {isAdmin ? <LayoutDashboard className="h-5 w-5" /> : <User className="h-5 w-5" />}
          </Link>

          <Link
            to="/wishlist"
            className="relative hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream sm:flex"
            aria-label={`Wishlist (${wishlistCount} items)`}
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute right-0 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream"
            aria-label={`Open shopping bag (${cartCount} items)`}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search panel */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-line/60 bg-white"
          >
            <form onSubmit={submitSearch} className="container-lux flex max-w-3xl items-center gap-3 py-4">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search for dresses, gold jewellery, perfume…"
                  className="h-12 w-full rounded-full border border-line bg-cream/50 pl-11 pr-4 text-sm text-ink placeholder:text-ink-400 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                  aria-label="Search products"
                />
              </div>
              <button
                type="submit"
                className="h-12 rounded-full bg-ink px-6 text-sm font-bold text-white transition hover:bg-gold-600"
              >
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile menu */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="left"
        width="w-[88%] max-w-sm"
        title={<Logo asLink={false} className="text-xl" />}
      >
        <div className="flex h-full flex-col px-6 py-5">
          <form onSubmit={submitSearch} className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search GLAMORE…"
              className="h-12 w-full rounded-full border border-line bg-cream/50 pl-11 pr-4 text-sm focus:border-gold focus:outline-none"
              aria-label="Search products"
            />
          </form>

          <nav className="mt-6 space-y-1" aria-label="Mobile navigation">
            <Link to="/shop" className="block rounded-xl px-3 py-3 text-base font-bold text-ink transition hover:bg-cream">
              Shop All
            </Link>
            <Link to="/shop?sort=newest" className="block rounded-xl px-3 py-3 text-base font-bold text-ink transition hover:bg-cream">
              New In
            </Link>
            <Link to="/about" className="block rounded-xl px-3 py-3 text-base font-bold text-ink transition hover:bg-cream">
              About
            </Link>
            <Link to="/contact" className="block rounded-xl px-3 py-3 text-base font-bold text-ink transition hover:bg-cream">
              Contact
            </Link>
            <Link to="/track-order" className="block rounded-xl px-3 py-3 text-base font-bold text-ink transition hover:bg-cream">
              Track Order
            </Link>
          </nav>

          <div className="mt-6">
            <p className="eyebrow">Shop by category</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {CATEGORIES.map((category) => (
                <Link
                  key={category.slug}
                  to={`/shop?category=${category.slug}`}
                  className="flex items-center gap-2.5 rounded-xl border border-line/80 p-2 text-sm font-semibold text-ink transition hover:border-gold hover:bg-cream"
                >
                  <img src={category.image} alt="" loading="lazy" className="h-9 w-9 rounded-lg object-cover" />
                  {category.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-auto space-y-3 border-t border-line/80 pt-6">
            {user ? (
              <>
                <p className="text-sm text-muted">
                  Signed in as <span className="font-bold text-ink">{user.name}</span>
                </p>
                <Link
                  to={isAdmin ? '/admin' : '/account/orders'}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white transition hover:bg-gold-600"
                >
                  {isAdmin ? <LayoutDashboard className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  {isAdmin ? 'Admin dashboard' : 'My account'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line text-sm font-bold text-ink transition hover:border-ink"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-bold text-white transition hover:bg-gold-600"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="flex h-12 w-full items-center justify-center rounded-full border border-line text-sm font-bold text-ink transition hover:border-gold hover:text-gold-700"
                >
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>
      </Drawer>
    </header>
  );
}

export default Navbar;
