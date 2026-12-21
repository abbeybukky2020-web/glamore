import { Router } from 'express';
import { protect } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { updateMe, addAddress, updateAddress, deleteAddress } from './user.controller.js';
import { addressSchema, updateProfileSchema } from './user.schemas.js';

const router = Router();
router.use(protect);

router.patch('/me', validate({ body: updateProfileSchema }), updateMe);
router.post('/me/addresses', validate({ body: addressSchema }), addAddress);
router.patch('/me/addresses/:addressId', validate({ body: addressSchema.partial() }), updateAddress);
router.delete('/me/addresses/:addressId', deleteAddress);

export default router;
