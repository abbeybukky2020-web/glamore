import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/user.routes.js';
import productRoutes, { getCategories } from '../modules/products/product.routes.js';
import orderRoutes from '../modules/orders/order.routes.js';
import paymentRoutes from '../modules/payments/payment.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import { getPublicSettings } from '../modules/admin/admin.settings.controller.js';
import { createMessage, subscribe } from '../modules/admin/admin.message.controller.js';
import { contactSchema, subscribeSchema } from '../modules/admin/admin.schemas.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.get('/categories', getCategories);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

router.get('/settings', getPublicSettings);
router.post('/messages', writeLimiter, validate({ body: contactSchema }), createMessage);
router.post('/subscribers', writeLimiter, validate({ body: subscribeSchema }), subscribe);

export default router;
