import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { emitInventory } from '../config/socket.js';
import ApiError from '../utils/ApiError.js';

/** Broadcasts the latest stock for the given product ids so clients update in real time. */
export async function emitStockUpdates(productIds = []) {
  const ids = [...new Set(productIds.map(String))].filter((id) => mongoose.isValidObjectId(id));
  if (!ids.length) return;
  const products = await Product.find({ _id: { $in: ids } }).select('variants totalStock isPublished').lean();
  for (const product of products) {
    emitInventory({
      productId: String(product._id),
      totalStock: product.totalStock,
      isPublished: product.isPublished !== false,
      variants: product.variants.map((variant) => ({ id: String(variant._id), stock: variant.stock })),
    });
  }
}

async function incrementStock(items, sign) {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId, 'variants._id': item.variantId },
      { $inc: { 'variants.$.stock': sign * item.quantity, totalStock: sign * item.quantity } }
    );
  }
}

/**
 * Atomically reserves stock for every line item. If any line cannot be fulfilled,
 * every earlier reservation is rolled back and a 409 ApiError is thrown.
 * @param {{productId:any, variantId:any, quantity:number, name?:string}[]} items
 */
export async function reserveStock(items) {
  const sorted = [...items].sort((a, b) =>
    `${a.productId}:${a.variantId}`.localeCompare(`${b.productId}:${b.variantId}`)
  );
  const reserved = [];
  try {
    for (const item of sorted) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          isPublished: true,
          variants: { $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } } },
        },
        { $inc: { 'variants.$.stock': -item.quantity, totalStock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new ApiError(
          409,
          `Sorry, "${item.name || 'an item in your bag'}"${item.variantLabel && item.variantLabel !== 'Default' ? ` (${item.variantLabel})` : ''} doesn't have enough stock available. Please update your bag and try again.`
        );
      }
      reserved.push(item);
    }
    await emitStockUpdates(reserved.map((item) => item.productId));
    return reserved;
  } catch (error) {
    if (reserved.length) {
      await incrementStock(reserved, +1).catch((e) => console.error('Stock rollback failed:', e));
      await emitStockUpdates(reserved.map((item) => item.productId)).catch(() => {});
    }
    throw error;
  }
}

/** Releases reserved stock for an existing order's items. */
export async function restockOrderItems(items = []) {
  const mapped = items.map((item) => ({
    productId: item.product,
    variantId: item.variantId,
    quantity: item.quantity,
  }));
  await incrementStock(mapped, +1);
  await emitStockUpdates(mapped.map((item) => item.productId));
}
