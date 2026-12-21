import Product from '../../models/Product.js';
import Review from '../../models/Review.js';
import { deleteImage, uploadImage } from '../../config/cloudinary.js';
import { emitInventory } from '../../config/socket.js';
import { emitStockUpdates } from '../../services/inventory.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, parsePagination, publicProduct } from '../../utils/helpers.js';
import { LOW_STOCK_THRESHOLD } from '../../utils/constants.js';

const ADMIN_SORTS = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  'stock-asc': { totalStock: 1 },
  popular: { soldCount: -1 },
  name: { name: 1 },
};

/** GET /api/admin/products */
export const listAdminProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 100 });
  const filter = {};

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { tags: regex }, { slug: regex }];
  }
  if (req.query.category) filter.category = req.query.category;
  if (req.query.status === 'published') filter.isPublished = true;
  else if (req.query.status === 'hidden') filter.isPublished = false;
  else if (req.query.status === 'low-stock') filter.totalStock = { $lte: LOW_STOCK_THRESHOLD };
  else if (req.query.status === 'out-of-stock') filter.totalStock = 0;
  if (req.query.featured === 'true') filter.isFeatured = true;

  const sort = ADMIN_SORTS[req.query.sort] || ADMIN_SORTS.newest;
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { items: products.map(publicProduct), pagination: paginationMeta(total, page, limit) },
  });
});

/** GET /api/admin/products/:id */
export const getAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw notFound('Product not found.');
  res.json({ success: true, data: { product: publicProduct(product) } });
});

function buildProductPayload(body) {
  const payload = {};
  const fields = [
    'name',
    'category',
    'brand',
    'price',
    'compareAtPrice',
    'shortDescription',
    'description',
    'optionName',
    'tags',
    'isFeatured',
    'isPublished',
  ];
  for (const field of fields) {
    if (body[field] !== undefined) payload[field] = body[field];
  }
  if (body.images !== undefined) {
    payload.images = body.images.map((image) => ({ url: image.url, publicId: image.publicId || null }));
  }
  if (body.variants !== undefined) {
    payload.variants = body.variants.map((variant) => ({
      ...(variant._id ? { _id: variant._id } : {}),
      label: variant.label,
      sku: variant.sku || '',
      stock: variant.stock,
      price: variant.price ?? null,
    }));
  }
  return payload;
}

/** POST /api/admin/products */
export const createProduct = asyncHandler(async (req, res) => {
  const product = new Product(buildProductPayload(req.body));
  await product.save();
  await emitStockUpdates([product._id]);
  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: { product: publicProduct(product) },
  });
});

/** PUT /api/admin/products/:id */
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound('Product not found.');

  const oldPublicIds = product.images.map((image) => image.publicId).filter(Boolean);
  const payload = buildProductPayload(req.body);

  for (const [key, value] of Object.entries(payload)) {
    if (key === 'variants') {
      product.variants = value;
    } else if (key === 'images') {
      product.images = value;
    } else {
      product[key] = value;
    }
  }

  await product.save();

  // Clean up Cloudinary assets that are no longer referenced by this product.
  const newPublicIds = new Set(product.images.map((image) => image.publicId).filter(Boolean));
  const removed = oldPublicIds.filter((publicId) => !newPublicIds.has(publicId));
  await Promise.all(removed.map((publicId) => deleteImage(publicId)));

  await emitStockUpdates([product._id]);
  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: { product: publicProduct(product) },
  });
});

/** PATCH /api/admin/products/:id/flags — quick publish / feature toggles */
export const updateProductFlags = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!product) throw notFound('Product not found.');
  await emitStockUpdates([product._id]);
  res.json({
    success: true,
    message: 'Product updated.',
    data: { product: publicProduct(product) },
  });
});

/** DELETE /api/admin/products/:id */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound('Product not found.');

  const publicIds = product.images.map((image) => image.publicId).filter(Boolean);
  await product.deleteOne();
  await Review.deleteMany({ product: product._id });
  await Promise.all(publicIds.map((publicId) => deleteImage(publicId)));

  emitInventory({ productId: String(product._id), deleted: true, totalStock: 0, variants: [] });
  res.json({ success: true, message: 'Product deleted.' });
});

/** POST /api/admin/uploads — multipart form with field name "images" (max 6, 5MB each) */
export const uploadProductImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw badRequest('Please choose at least one image to upload.');

  const images = [];
  for (const file of files) {
    // eslint-disable-next-line no-await-in-loop
    const uploaded = await uploadImage(file.buffer, 'glamore/products');
    images.push(uploaded);
  }
  res.status(201).json({
    success: true,
    message: `${images.length} image${images.length > 1 ? 's' : ''} uploaded.`,
    data: { images },
  });
});

/** DELETE /api/admin/uploads — removes an unused asset from Cloudinary */
export const deleteUploadedImage = asyncHandler(async (req, res) => {
  await deleteImage(req.body.publicId);
  res.json({ success: true, message: 'Image removed.' });
});
