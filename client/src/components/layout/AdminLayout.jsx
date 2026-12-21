import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Store,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { ADMIN_NAV } from '../../lib/constants';
import { cn, formatNaira, initials } from '../../lib/utils';

const ICONS = {
  '/admin': LayoutDashboard,
  '/admin/products': Package,
  '/admin/orders': ShoppingBag,
  '/admin/customers': Users,
  '/admin/coupons': TicketPercent,
  '/admin/reviews': Star,
  '/admin/messages': MessageSquare,
  '/admin/settings': Settings,
};

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.success('You have been signed out.');
    navigate('/');
  };

  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex items-center justify-between px-6 py-6">
        <Logo light className="text-xl" />
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-full p-2 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <p className="px-6 text-[10px] font-bold uppercase tracking-[0.24em] text-gold">Admin Studio</p>

      <nav className="mt-5 flex-1 space-y-1 px-3" aria-label="Admin navigation">
        {ADMIN_NAV.map((item) => {
          const Icon = ICONS[item.to] || LayoutDashboard;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition',
                  isActive ? 'bg-gold text-ink shadow-gold' : 'text-white/65 hover:bg-white/[0.07] hover:text-white'
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/65 transition hover:bg-white/[0.07] hover:text-white"
        >
          <Store className="h-[18px] w-[18px]" />
          View storefront
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/20 font-display text-sm font-bold text-gold">
            {initials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-white/45">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const queryClient = useQueryClient();
  const toast = useToast();

  const pageTitle = useMemo(() => {
    const sorted = [...ADMIN_NAV].sort((a, b) => b.to.length - a.to.length);
    const match = sorted.find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
    if (location.pathname.startsWith('/admin/products/') && location.pathname !== '/admin/products') return 'Product details';
    if (location.pathname.startsWith('/admin/orders/') && location.pathname !== '/admin/orders') return 'Order details';
    return match?.label || 'Dashboard';
  }, [location.pathname]);

  // Real-time admin notifications. Every mutation refetches admin queries.
  const refreshAdmin = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  useSocketEvent('order:new', (payload) => {
    toast.success(`New paid order ${payload.orderNumber} — ${formatNaira(payload.total)}`);
    refreshAdmin();
  });
  useSocketEvent('order:created', refreshAdmin);
  useSocketEvent('order:updated', refreshAdmin);
  useSocketEvent('inventory:update', refreshAdmin);
  useSocketEvent('order:paid_after_cancel', (payload) => {
    toast.error(`Order ${payload.orderNumber} was paid after cancellation. Please review for a refund.`);
    refreshAdmin();
  });

  return (
    <div className="min-h-screen bg-cream/60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden">
            <motion.div
              className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-[85%] max-w-[280px] shadow-lux"
            >
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="-ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-cream lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">{pageTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold text-ink transition hover:border-gold hover:text-gold-700 sm:inline-flex"
            >
              <Store className="h-4 w-4" />
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
