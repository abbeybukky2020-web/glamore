import { Router } from 'express';
import { optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';
import { verifyPayment } from './payment.controller.js';

const router = Router();

// NOTE: /webhook is mounted separately in app.js (raw body parsing) before express.json().
router.post(
  '/verify',
  optionalAuth,
  validate({ body: z.object({ reference: z.string().trim().min(4, 'Payment reference is required').max(120) }) }),
  verifyPayment
);

export default router;
