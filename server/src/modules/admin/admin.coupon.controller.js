import Coupon from '../../models/Coupon.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, conflict, notFound } from '../../utils/ApiError.js';

function validateCouponValues(type, value) {
  if (type === 'percent' && value > 90) {
    throw badRequest('A percentage discount cannot exceed 90%.');
  }
}

/** GET /api/admin/coupons */
export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({
    success: true,
    data: {
      items: coupons.map((coupon) => ({
        id: coupon._id,
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        minSubtotal: coupon.minSubtotal,
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        expiresAt: coupon.expiresAt,
        isActive: coupon.isActive,
        createdAt: coupon.createdAt,
      })),
    },
  });
});

/** POST /api/admin/coupons */
export const createCoupon = asyncHandler(async (req, res) => {
  const data = { ...req.body, code: req.body.code.toUpperCase() };
  validateCouponValues(data.type, data.value);

  const existing = await Coupon.findOne({ code: data.code }).lean();
  if (existing) throw conflict(`A coupon with the code "${data.code}" already exists.`);

  const coupon = await Coupon.create(data);
  res.status(201).json({
    success: true,
    message: 'Coupon created.',
    data: {
      coupon: {
        id: coupon._id,
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        minSubtotal: coupon.minSubtotal,
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        expiresAt: coupon.expiresAt,
        isActive: coupon.isActive,
      },
    },
  });
});

/** PUT /api/admin/coupons/:id */
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw notFound('Coupon not found.');

  const fields = ['code', 'description', 'type', 'value', 'minSubtotal', 'maxUses', 'expiresAt', 'isActive'];
  for (const field of fields) {
    if (req.body[field] !== undefined) coupon[field] = field === 'code' ? req.body[field].toUpperCase() : req.body[field];
  }
  validateCouponValues(coupon.type, coupon.value);

  const clash = await Coupon.findOne({ code: coupon.code, _id: { $ne: coupon._id } }).lean();
  if (clash) throw conflict(`A coupon with the code "${coupon.code}" already exists.`);

  await coupon.save();
  res.json({
    success: true,
    message: 'Coupon updated.',
    data: {
      coupon: {
        id: coupon._id,
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        minSubtotal: coupon.minSubtotal,
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        expiresAt: coupon.expiresAt,
        isActive: coupon.isActive,
      },
    },
  });
});

/** DELETE /api/admin/coupons/:id */
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw notFound('Coupon not found.');
  res.json({ success: true, message: 'Coupon deleted.' });
});
