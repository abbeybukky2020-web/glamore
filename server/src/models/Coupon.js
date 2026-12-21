import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: [true, 'Coupon code is required'], unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, trim: true, default: '', maxlength: 160 },
    type: { type: String, enum: ['percent', 'fixed'], required: true },
    value: { type: Number, required: [true, 'Discount value is required'], min: [0, 'Value cannot be negative'] },
    minSubtotal: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    usedBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [], select: false },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.pre('validate', function normalizeCode() {
  if (this.code) this.code = String(this.code).toUpperCase().trim();
});

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
