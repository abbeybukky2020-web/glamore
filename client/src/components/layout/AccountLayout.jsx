import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn, initials } from '../../lib/utils';

const LINKS = [
  { to: '/account/orders', label: 'My Orders', icon: Package },
  { to: '/account/profile', label: 'Profile', icon: UserIcon },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
];

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.success('You have been signed out.');
    navigate('/');
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="bg-cream/50 pb-20">
      <section className="border-b border-line/70 bg-cream">
        <div className="container-lux py-10 sm:py-12">
          <p className="eyebrow">My Account</p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">Hello, {firstName}</h1>
          <p className="mt-2 text-sm text-muted">Manage your orders, details and delivery addresses.</p>
        </div>
      </section>

      <div className="container-lux mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside>
          <div className="rounded-2xl border border-line/80 bg-white p-4 shadow-soft">
            <div className="hidden items-center gap-3 border-b border-line/70 px-2 pb-4 lg:flex">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-base font-bold text-gold">
                {initials(user?.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
            </div>
            <nav className="mt-4 flex gap-2 overflow-x-auto no-scrollbar lg:mt-3 lg:flex-col lg:gap-1" aria-label="Account navigation">
              {LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
                      isActive ? 'bg-ink text-white' : 'text-ink-600 hover:bg-cream hover:text-ink'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 lg:mt-1"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
