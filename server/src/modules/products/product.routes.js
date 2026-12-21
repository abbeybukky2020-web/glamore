import { Router } from 'express';
import { optionalAuth, protect } from '../../middleware/auth.js';
import { writeLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import {
  createReview,
  getProductBySlug,
  listProducts,
  listReviews,
  getRelatedProducts,
} from './product.controller.js';
import { listProductsQuery, reviewBodySchema, slugParams } from './product.schemas.js';

const router = Router();

router.get('/', validate({ query: listProductsQuery }), listProducts);

// /api/categories (mounted in routes/index.js)
export { getCategories } from './product.controller.js';

router.get('/:slug', optionalAuth, validate({ params: slugParams }), getProductBySlug);
router.get('/:slug/related', validate({ params: slugParams }), getRelatedProducts);
router.get('/:slug/reviews', validate({ params: slugParams }), listReviews);
router.post(
  '/:slug/reviews',
  protect,
  writeLimiter,
  validate({ params: slugParams, body: reviewBodySchema }),
  createReview
);

export default router;
