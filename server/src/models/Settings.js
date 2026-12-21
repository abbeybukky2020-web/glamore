import mongoose from 'mongoose';

const defaults = {
  storeName: 'GLAMORE',
  tagline: 'Your Style. Your Beauty. Your Confidence.',
  announcement: 'Complimentary shipping on orders over ₦100,000',
  email: 'hello@glamore.com',
  phone: '+234 800 000 0000',
  address: 'Lagos, Nigeria',
  instagram: 'https://instagram.com',
  tiktok: 'https://tiktok.com',
  twitter: 'https://x.com',
  facebook: 'https://facebook.com',
  shippingFee: 2500,
  freeShippingThreshold: 100000,
  currency: 'NGN',
};

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'store' },
    storeName: { type: String, default: defaults.storeName, trim: true, maxlength: 60 },
    tagline: { type: String, default: defaults.tagline, trim: true, maxlength: 160 },
    announcement: { type: String, default: defaults.announcement, trim: true, maxlength: 160 },
    email: { type: String, default: defaults.email, trim: true, maxlength: 120 },
    phone: { type: String, default: defaults.phone, trim: true, maxlength: 40 },
    address: { type: String, default: defaults.address, trim: true, maxlength: 200 },
    instagram: { type: String, default: defaults.instagram, trim: true, maxlength: 200 },
    tiktok: { type: String, default: defaults.tiktok, trim: true, maxlength: 200 },
    twitter: { type: String, default: defaults.twitter, trim: true, maxlength: 200 },
    facebook: { type: String, default: defaults.facebook, trim: true, maxlength: 200 },
    shippingFee: { type: Number, default: defaults.shippingFee, min: [0, 'Shipping fee cannot be negative'] },
    freeShippingThreshold: { type: Number, default: defaults.freeShippingThreshold, min: [0, 'Threshold cannot be negative'] },
    currency: { type: String, default: 'NGN', enum: ['NGN'] },
  },
  { timestamps: true }
);

settingsSchema.statics.defaults = defaults;

settingsSchema.statics.getSettings = async function getSettings() {
  let settings = await this.findOne({ key: 'store' });
  if (!settings) {
    settings = await this.create({ key: 'store', ...defaults });
  }
  return settings;
};

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
