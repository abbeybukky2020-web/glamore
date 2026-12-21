import mongoose from 'mongoose';
import { CURRENCY, ORDER_STATUSES, PAYMENT_STATUSES } from '../utils/constants.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    slug: { type: String, default: '' },
    image: { type: String, default: '' },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    variantLabel: { type: String, default: '' },
    sku: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
  },
  { _id: false }
);

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    country: { type: String, trim: true, default: 'Nigeria' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true, validate: (arr) => arr.length > 0 },
    itemsTotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: CURRENCY },
    coupon: {
      code: { type: String, default: '' },
      type: { type: String, default: '' },
      value: { type: Number, default: 0 },
    },
    shippingAddress: { type: shippingAddressSchema, required: true },
    customerNote: { type: String, default: '', maxlength: 500 },
    payment: {
      provider: { type: String, default: 'paystack' },
      reference: { type: String, unique: true, sparse: true },
      authorizationUrl: { type: String, default: '' },
      accessCode: { type: String, default: '' },
      status: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
      channel: { type: String, default: '' },
      paidAt: { type: Date, default: null },
      gatewayResponse: { type: String, default: '' },
      amountPaid: { type: Number, default: 0 },
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending_payment', index: true },
    tracking: {
      carrier: { type: String, default: '' },
      number: { type: String, default: '' },
      shippedAt: { type: Date, default: null },
      deliveredAt: { type: Date, default: null },
    },
    timeline: { type: [timelineSchema], default: [] },
    expiresAt: { type: Date, index: true },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, expiresAt: 1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
