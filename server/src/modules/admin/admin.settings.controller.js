import Settings from '../../models/Settings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const PUBLIC_FIELDS = [
  'storeName',
  'tagline',
  'announcement',
  'email',
  'phone',
  'address',
  'instagram',
  'tiktok',
  'twitter',
  'facebook',
  'shippingFee',
  'freeShippingThreshold',
  'currency',
];

function pickSettings(settings) {
  const obj = typeof settings.toObject === 'function' ? settings.toObject() : settings;
  const output = {};
  for (const field of PUBLIC_FIELDS) output[field] = obj[field];
  return output;
}

/** GET /api/settings — public store settings used by the storefront */
export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await Settings.getSettings();
  res.json({ success: true, data: { settings: pickSettings(settings) } });
});

/** PUT /api/admin/settings */
export const updateSettings = asyncHandler(async (req, res) => {
  const updates = {};
  for (const field of PUBLIC_FIELDS) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const settings = await Settings.findOneAndUpdate(
    { key: 'store' },
    { $set: updates, $setOnInsert: { key: 'store' } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: 'Store settings saved.', data: { settings: pickSettings(settings) } });
});
