import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import Product from '../models/Product.js';
import Settings from '../models/Settings.js';
import Coupon from '../models/Coupon.js';
import { slugify } from '../utils/helpers.js';
import { seedAdmin } from './ensureAdmin.js';
import { seedCoupons, seedProducts } from './seedData.js';

async function seedCatalogue() {
  let created = 0;
  for (const item of seedProducts) {
    const slug = slugify(item.name);
    const totalStock = item.variants.reduce((sum, variant) => sum + variant.stock, 0);
    const doc = {
      ...item,
      slug,
      totalStock,
      tags: [...new Set([...(item.tags || []), item.category])],
    };
    const existing = await Product.findOne({ slug }).lean();
    if (existing) continue;
    await Product.create({ ...doc, ratingAverage: 0, ratingCount: 0, soldCount: 0, isPublished: item.isPublished !== false });
    created += 1;
  }
  return created;
}

async function seedCouponData() {
  let created = 0;
  for (const coupon of seedCoupons) {
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    const result = await Coupon.updateOne(
      { code: coupon.code },
      { $setOnInsert: { ...coupon, usedCount: 0, usedBy: [], expiresAt } },
      { upsert: true }
    );
    if (result.upsertedCount) created += 1;
  }
  return created;
}

async function run() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is missing. Copy server/.env.example to server/.env and add your MongoDB Atlas connection string.');
  }

  await connectDB(env.mongoUri);
  console.log('Seeding GLAMORE…');

  const settings = await Settings.getSettings();
  console.log(`✔ Store settings ready (shipping ₦${settings.shippingFee}, free shipping from ₦${settings.freeShippingThreshold})`);

  const adminResult = await seedAdmin({ silent: true });
  if (adminResult.skipped) console.warn(`⚠ Admin account skipped: ${adminResult.message}`);
  else console.log(`✔ ${adminResult.message}`);

  const productCount = await seedCatalogue();
  console.log(`✔ ${productCount} product(s) added (${seedProducts.length - productCount} already existed)`);

  const couponCount = await seedCouponData();
  console.log(`✔ ${couponCount} coupon(s) added`);

  await disconnectDB();
  console.log('\nDone! Start the app with "npm run dev" from the project root, then sign in as the admin to manage GLAMORE.\n');
}

run().catch(async (error) => {
  console.error('✖ Seed failed:', error.message);
  try {
    await disconnectDB();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
