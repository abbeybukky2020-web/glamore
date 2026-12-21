import { Router } from 'express';
import { protect } from '../../middleware/auth.js';
import { checkoutLimiter, writeLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import {
  cancelMyOrder,
  checkout,
  getMyOrder,
  listMyOrders,
  trackOrder,
} from './order.controller.js';
import { checkoutSchema, objectId, trackOrderSchema } from './order.schemas.js';
import { z } from 'zod';

const router = Router();

router.post('/checkout', protect, checkoutLimiter, validate({ body: checkoutSchema }), checkout);
router.post('/track', writeLimiter, validate({ body: trackOrderSchema }), trackOrder);
router.get('/', protect, listMyOrders);
router.get('/:id', protect, validate({ params: z.object({ id: objectId }) }), getMyOrder);
router.post('/:id/cancel', protect, validate({ params: z.object({ id: objectId }) }), cancelMyOrder);

export default router;
