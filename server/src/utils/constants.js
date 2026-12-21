export const CATEGORIES = [
  { slug: 'clothing', label: 'Clothing' },
  { slug: 'jewellery', label: 'Jewellery' },
  { slug: 'nails', label: 'Nails' },
  { slug: 'shoes', label: 'Shoes' },
  { slug: 'bags', label: 'Bags' },
  { slug: 'beauty', label: 'Beauty' },
  { slug: 'accessories', label: 'Accessories' },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export const ORDER_STATUSES = ['pending_payment', 'processing', 'shipped', 'delivered', 'cancelled'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed'];
export const FULFILLMENT_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];

export const LOW_STOCK_THRESHOLD = 5;

export const CURRENCY = 'NGN';
