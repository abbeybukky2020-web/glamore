import { Router } from 'express';
import multer from 'multer';
import { adminOnly, protect } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import ApiError from '../../utils/ApiError.js';
import { getDashboard } from './admin.dashboard.controller.js';
import {
  createProduct,
  deleteProduct,
  deleteUploadedImage,
  getAdminProduct,
  listAdminProducts,
  updateProduct,
  updateProductFlags,
  uploadProductImages,
} from './admin.product.controller.js';
import { getAdminOrder, listAdminOrders, updateAdminOrder } from './admin.order.controller.js';
import { getCustomer, listCustomers, updateCustomerStatus } from './admin.customer.controller.js';
import { createCoupon, deleteCoupon, listCoupons, updateCoupon } from './admin.coupon.controller.js';
import { deleteReview, listAdminReviews, moderateReview } from './admin.review.controller.js';
import {
  deleteMessage,
  deleteSubscriber,
  listMessages,
  listSubscribers,
  updateMessage,
} from './admin.message.controller.js';
import { updateSettings } from './admin.settings.controller.js';
import {
  adminIdParams,
  couponCreateSchema,
  couponUpdateSchema,
  customerStatusSchema,
  messageUpdateSchema,
  orderUpdateSchema,
  reviewModerationSchema,
  settingsSchema,
  uploadDeleteSchema,
} from './admin.schemas.js';
import {
  productBodySchema,
  productFlagsSchema,
  productIdParams,
  productUpdateSchema,
} from '../products/product.schemas.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed.'));
    }
    cb(null, true);
  },
});

const router = Router();

// Every admin route requires an authenticated administrator.
router.use(protect, adminOnly);

/* Dashboard */
router.get('/dashboard', getDashboard);

/* Products & uploads */
router.get('/products', listAdminProducts);
router.post('/products', validate({ body: productBodySchema }), createProduct);
router.get('/products/:id', validate({ params: productIdParams }), getAdminProduct);
router.put('/products/:id', validate({ params: productIdParams, body: productUpdateSchema }), updateProduct);
router.patch('/products/:id/flags', validate({ params: productIdParams, body: productFlagsSchema }), updateProductFlags);
router.delete('/products/:id', validate({ params: productIdParams }), deleteProduct);
router.post('/uploads', upload.array('images', 6), uploadProductImages);
router.delete('/uploads', validate({ body: uploadDeleteSchema }), deleteUploadedImage);

/* Orders */
router.get('/orders', listAdminOrders);
router.get('/orders/:id', validate({ params: adminIdParams }), getAdminOrder);
router.patch('/orders/:id', validate({ params: adminIdParams, body: orderUpdateSchema }), updateAdminOrder);

/* Customers */
router.get('/customers', listCustomers);
router.get('/customers/:id', validate({ params: adminIdParams }), getCustomer);
router.patch('/customers/:id/status', validate({ params: adminIdParams, body: customerStatusSchema }), updateCustomerStatus);

/* Coupons */
router.get('/coupons', listCoupons);
router.post('/coupons', validate({ body: couponCreateSchema }), createCoupon);
router.put('/coupons/:id', validate({ params: adminIdParams, body: couponUpdateSchema }), updateCoupon);
router.delete('/coupons/:id', validate({ params: adminIdParams }), deleteCoupon);

/* Reviews */
router.get('/reviews', listAdminReviews);
router.patch('/reviews/:id', validate({ params: adminIdParams, body: reviewModerationSchema }), moderateReview);
router.delete('/reviews/:id', validate({ params: adminIdParams }), deleteReview);

/* Messages & subscribers */
router.get('/messages', listMessages);
router.patch('/messages/:id', validate({ params: adminIdParams, body: messageUpdateSchema }), updateMessage);
router.delete('/messages/:id', validate({ params: adminIdParams }), deleteMessage);
router.get('/subscribers', listSubscribers);
router.delete('/subscribers/:id', validate({ params: adminIdParams }), deleteSubscriber);

/* Store settings */
router.put('/settings', validate({ body: settingsSchema }), updateSettings);

export default router;
