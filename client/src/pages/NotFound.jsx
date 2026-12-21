import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Home, Search, ShoppingBag } from 'lucide-react';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="relative overflow-hidden bg-cream">
      <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
      <div className="container-lux relative flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
        <motion.p
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="font-display text-[7rem] font-semibold leading-none tracking-tight text-ink sm:text-[11rem]"
        >
          4<span className="text-gold">0</span>4
        </motion.p>
        <p className="eyebrow mt-2">Page not found</p>
        <h1 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
          This page slipped out of the collection.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
          The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved. Let&rsquo;s get you back to something
          beautiful.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="primary" size="lg">
            <Home className="h-4 w-4" /> Back to home
          </Button>
          <Button to="/shop" variant="gold" size="lg">
            <ShoppingBag className="h-4 w-4" /> Shop the collection
          </Button>
          <Button to="/track-order" variant="outline" size="lg">
            <Search className="h-4 w-4" /> Track an order
          </Button>
        </div>
        <p className="mt-8 text-xs text-muted">
          Need help?{' '}
          <Link to="/contact" className="font-bold text-gold-700 underline-offset-4 hover:underline">
            Contact support
          </Link>{' '}
          <ArrowRight className="inline h-3 w-3" />
        </p>
      </div>
    </div>
  );
}
