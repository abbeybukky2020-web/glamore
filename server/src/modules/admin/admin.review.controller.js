import mongoose from 'mongoose';
import Review from '../../models/Review.js';
import Product from '../../models/Product.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notFound } from '../../utils/ApiError.js';
import { paginationMeta, parsePagination } from '../../utils/helpers.js';

/** Recomputes a product's rating average/count from its approved reviews. */
export async function recalcProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), isApproved: true } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const average = stats[0] ? Math.round(stats[0].average * 10) / 10 : 0;
  const count = stats[0]?.count || 0;
  await Product.updateOne({ _id: productId }, { $set: { ratingAverage: average, ratingCount: count } });
}

function serializeReview(review) {
  return {
    id: review._id,
    name: review.name,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    isApproved: review.isApproved,
    isVerifiedPurchase: review.isVerifiedPurchase,
    createdAt: review.createdAt,
    product: review.product?.name
      ? { id: review.product._id, name: review.product.name, slug: review.product.slug, image: review.product.images?.[0]?.url || '' }
      : { id: review.product },
    user: review.user?.email ? { id: review.user._id, name: review.user.name, email: review.user.email } : undefined,
  };
}

/** GET /api/admin/reviews?status=pending|approved|all */
export const listAdminReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const filter = {};
  if (req.query.status === 'pending') filter.isApproved = false;
  else if (req.query.status === 'approved') filter.isApproved = true;

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('product', 'name slug images')
      .populate('user', 'name email')
      .lean(),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items: reviews.map(serializeReview), pagination: paginationMeta(total, page, limit) },
  });
});

/** PATCH /api/admin/reviews/:id — approve or unapprove a review */
export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound('Review not found.');
  review.isApproved = req.body.isApproved;
  await review.save();
  await recalcProductRating(review.product);
  res.json({
    success: true,
    message: review.isApproved ? 'Review approved and published.' : 'Review hidden from the storefront.',
    data: { review: { id: review._id, isApproved: review.isApproved } },
  });
});

/** DELETE /api/admin/reviews/:id */
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw notFound('Review not found.');
  await recalcProductRating(review.product);
  res.json({ success: true, message: 'Review deleted.' });
});
