import Product from '../../models/Product.js';
import Review from '../../models/Review.js';
import Order from '../../models/Order.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { conflict, notFound } from '../../utils/ApiError.js';
import {
  escapeRegex,
  paginationMeta,
  parsePagination,
  publicProduct,
} from '../../utils/helpers.js';
import { CATEGORIES } from '../../utils/constants.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1, createdAt: -1 },
  'price-desc': { price: -1, createdAt: -1 },
  popular: { soldCount: -1, createdAt: -1 },
  rating: { ratingAverage: -1, ratingCount: -1 },
  name: { name: 1 },
};

export function buildProductFilter(query = {}, { includeUnpublished = false } = {}) {
  const filter = {};
  if (!includeUnpublished) filter.isPublished = true;
  if (query.category) filter.category = query.category;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { tags: regex }, { shortDescription: regex }];
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
    if (Object.keys(filter.price).length === 0) delete filter.price;
  }
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.inStock === 'true') filter.totalStock = { $gt: 0 };
  return filter;
}

export const listProducts = asyncHandler(async (req, res) => {
  const query = req.query;
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 12, maxLimit: 48 });
  const filter = buildProductFilter(query);
  const sort = SORT_MAP[query.sort] || SORT_MAP.newest;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      items: products.map(publicProduct),
      pagination: paginationMeta(total, page, limit),
    },
  });
});

export const getCategories = asyncHandler(async (_req, res) => {
  const counts = await Product.aggregate([
    { $match: { isPublished: true } },
    { $group: { _id: '$category', count: { $sum: 1 }, fromPrice: { $min: '$price' } } },
  ]);
  const countMap = new Map(counts.map((entry) => [entry._id, entry]));
  const categories = CATEGORIES.map((category) => ({
    ...category,
    count: countMap.get(category.slug)?.count || 0,
    fromPrice: countMap.get(category.slug)?.fromPrice ?? null,
  }));
  res.json({ success: true, data: { categories } });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).lean();
  const isAdmin = req.user?.role === 'admin';
  if (!product || (!product.isPublished && !isAdmin)) {
    throw notFound('Product not found. It may have been removed or is no longer available.');
  }
  res.json({ success: true, data: { product: publicProduct(product) } });
});

export const getRelatedProducts = asyncHandler(async (req, res) => {
  const current = await Product.findOne({ slug: req.params.slug }).select('_id category').lean();
  if (!current) throw notFound('Product not found.');
  const limit = Math.min(8, Math.max(1, parseInt(req.query.limit, 10) || 4));
  const related = await Product.find({
    category: current.category,
    _id: { $ne: current._id },
    isPublished: true,
  })
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit)
    .lean();
  res.json({ success: true, data: { items: related.map(publicProduct) } });
});

export const listReviews = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).select('_id').lean();
  if (!product) throw notFound('Product not found.');

  const reviews = await Review.find({ product: product._id, isApproved: true })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    success: true,
    data: {
      reviews: reviews.map((review) => ({
        id: review._id,
        name: review.name,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        isVerifiedPurchase: review.isVerifiedPurchase,
        createdAt: review.createdAt,
      })),
    },
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).select('_id isPublished').lean();
  if (!product || !product.isPublished) throw notFound('Product not found.');

  const existing = await Review.findOne({ product: product._id, user: req.user._id }).lean();
  if (existing) {
    throw conflict(
      existing.isApproved
        ? 'You have already reviewed this product.'
        : 'You have already submitted a review for this product. It is awaiting approval.'
    );
  }

  const purchased = await Order.exists({
    user: req.user._id,
    'items.product': product._id,
    status: { $in: ['processing', 'shipped', 'delivered'] },
  });

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    name: req.user.name,
    rating: req.body.rating,
    title: req.body.title,
    comment: req.body.comment,
    isVerifiedPurchase: Boolean(purchased),
    isApproved: false,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you! Your review has been submitted and will appear once approved.',
    data: { review: { id: review._id, rating: review.rating, isApproved: review.isApproved } },
  });
});
