const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

export const CATEGORIES = [
  {
    slug: 'clothing',
    label: 'Clothing',
    tagline: 'Effortless pieces for every chapter',
    image: U('1490481651871-ab68de25d43d'),
  },
  {
    slug: 'jewellery',
    label: 'Jewellery',
    tagline: 'Fine details that catch the light',
    image: U('1599643478518-a784e5dc4c8f'),
  },
  {
    slug: 'nails',
    label: 'Nails',
    tagline: 'Salon-worthy sets, ready in minutes',
    image: U('1604654894610-df63bc536371'),
  },
  {
    slug: 'shoes',
    label: 'Shoes',
    tagline: 'From every-day flats to head-turning heels',
    image: U('1543163521-1bf539c55dd2'),
  },
  {
    slug: 'bags',
    label: 'Bags',
    tagline: 'Statement carryalls and evening minis',
    image: U('1584917865442-de89df76afd3'),
  },
  {
    slug: 'beauty',
    label: 'Beauty',
    tagline: 'Skincare, makeup and signature scents',
    image: U('1596462502278-27bfdc403348'),
  },
  {
    slug: 'accessories',
    label: 'Accessories',
    tagline: 'The finishing touches that make it yours',
    image: U('1511499767150-a48a237f0083'),
  },
];

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((category) => [category.slug, category.label]));

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'popular', label: 'Best sellers' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name: A to Z' },
];

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta',
  'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT — Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
  'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers',
  'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export const DEFAULT_SETTINGS = {
  storeName: 'GLAMORE',
  tagline: 'Your Style. Your Beauty. Your Confidence.',
  announcement: 'Complimentary shipping on orders over ₦100,000',
  email: 'hello@glamore.com',
  phone: '+234 800 000 0000',
  address: 'Lagos, Nigeria',
  instagram: 'https://instagram.com',
  tiktok: 'https://tiktok.com',
  twitter: 'https://x.com',
  facebook: 'https://facebook.com',
  shippingFee: 2500,
  freeShippingThreshold: 100000,
  currency: 'NGN',
};

export const ORDER_STATUS_META = {
  pending_payment: { label: 'Awaiting payment', tone: 'amber' },
  processing: { label: 'Processing', tone: 'blue' },
  shipped: { label: 'Shipped', tone: 'gold' },
  delivered: { label: 'Delivered', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  payment: { label: 'Payment', tone: 'green' },
};

export const PAYMENT_STATUS_META = {
  pending: { label: 'Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
};

export const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/coupons', label: 'Coupons' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/messages', label: 'Messages' },
  { to: '/admin/settings', label: 'Store settings' },
];

export const FREE_SHIPPING_DEFAULT = 100000;
