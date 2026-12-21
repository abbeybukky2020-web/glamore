import crypto from 'node:crypto';

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function escapeRegex(text = '') {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function formatOrderNumber(date = new Date()) {
  const y = String(date.getFullYear()).slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GLM-${y}${m}${d}-${random}`;
}

export function generateReference() {
  return `glm_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
}

export function parsePagination(query = {}, { defaultLimit = 12, maxLimit = 60 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationMeta(total, page, limit) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return { total, page, limit, pages, hasNext: page < pages, hasPrev: page > 1 };
}

export function publicVariant(product, variant) {
  return {
    id: variant._id,
    label: variant.label,
    sku: variant.sku,
    stock: variant.stock,
    price: variant.price ?? null,
    effectivePrice: variant.price ?? product.price,
  };
}

export function publicProduct(product) {
  const obj = typeof product.toObject === 'function' ? product.toObject() : { ...product };
  const price = obj.price;
  return {
    id: obj._id,
    name: obj.name,
    slug: obj.slug,
    shortDescription: obj.shortDescription || '',
    description: obj.description || '',
    category: obj.category,
    brand: obj.brand || 'GLAMORE',
    price,
    compareAtPrice: obj.compareAtPrice ?? null,
    images: (obj.images || []).map((img) => ({ url: img.url, publicId: img.publicId || null })),
    optionName: obj.optionName || '',
    variants: (obj.variants || []).map((v) => ({
      id: v._id,
      label: v.label,
      sku: v.sku || '',
      stock: v.stock,
      price: v.price ?? null,
      effectivePrice: v.price ?? price,
    })),
    totalStock: obj.totalStock ?? (obj.variants || []).reduce((sum, v) => sum + (v.stock || 0), 0),
    tags: obj.tags || [],
    isFeatured: Boolean(obj.isFeatured),
    isPublished: obj.isPublished !== false,
    ratingAverage: obj.ratingAverage || 0,
    ratingCount: obj.ratingCount || 0,
    soldCount: obj.soldCount || 0,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export function sanitizeUser(user) {
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  return {
    id: obj._id,
    name: obj.name,
    email: obj.email,
    phone: obj.phone || '',
    role: obj.role,
    addresses: (obj.addresses || []).map((a) => ({
      id: a._id,
      label: a.label,
      fullName: a.fullName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 || '',
      city: a.city,
      state: a.state,
      country: a.country || 'Nigeria',
      isDefault: Boolean(a.isDefault),
    })),
    isActive: obj.isActive !== false,
    createdAt: obj.createdAt,
  };
}
