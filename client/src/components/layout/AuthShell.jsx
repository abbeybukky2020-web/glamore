import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Logo from '../ui/Logo';

const IMAGE_BY_VARIANT = {
  login: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1100&q=80',
  register: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1100&q=80',
  default: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=80',
};

/** Split-screen shell shared by the sign-in, registration and password pages. */
export default function AuthShell({ variant = 'default', eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="bg-cream/40">
      <div className="container-lux py-10 lg:py-16">
        <div className="grid overflow-hidden rounded-3xl border border-line/80 bg-white shadow-lux lg:grid-cols-[1.05fr_1fr]">
          {/* Form side */}
          <div className="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14 lg:px-14 xl:px-20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto w-full max-w-md"
            >
              <p className="eyebrow">{eyebrow}</p>
              <h1 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">{title}</h1>
              {subtitle && <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>}
              <div className="mt-8">{children}</div>
              {footer && <div className="mt-7 border-t border-line/70 pt-6 text-center text-sm text-muted">{footer}</div>}
            </motion.div>
          </div>

          {/* Visual side */}
          <div className="relative hidden min-h-[560px] overflow-hidden bg-ink lg:block">
            <img
              src={IMAGE_BY_VARIANT[variant] || IMAGE_BY_VARIANT.default}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/20" />
            <div className="pointer-events-none absolute -right-16 top-10 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
            <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
              <Logo light className="text-2xl" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold">GLAMORE</p>
                <p className="mt-3 max-w-md font-display text-3xl font-medium leading-tight text-white xl:text-4xl">
                  Your Style. Your Beauty. <span className="italic text-gold-300">Your Confidence.</span>
                </p>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
                  Create an account to check out faster, track every order in real time and save the pieces you love.
                </p>
                <Link
                  to="/shop"
                  className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:text-gold"
                >
                  Explore the collection →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
