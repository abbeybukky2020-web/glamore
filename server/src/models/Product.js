import mongoose from 'mongoose';
import { CATEGORY_SLUGS } from '../utils/constants.js';
import { slugify } from '../utils/helpers.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: null },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: [true, 'Variant label is required'], trim: true, maxlength: 60 },
    sku: { type: String, trim: true, default: '', maxlength: 60 },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Stock must be a whole number' },
    },
    price: { type: Number, default: null, min: [0, 'Price cannot be negative'] },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 2, maxlength: 140 },
    slug: { type: String, unique: true, lowercase: true, index: true },
    shortDescription: { type: String, trim: true, default: '', maxlength: 300 },
    description: { type: String, trim: true, default: '', maxlength: 5000 },
    category: { type: String, required: [true, 'Category is required'], enum: CATEGORY_SLUGS },
    brand: { type: String, trim: true, default: 'GLAMORE', maxlength: 60 },
    price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be greater than zero'] },
    compareAtPrice: { type: Number, default: null, min: 0 },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 8,
        message: 'A product can have at most 8 images',
      },
    },
    optionName: { type: String, trim: true, default: '', maxlength: 40 },
    variants: {
      type: [variantSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one variant is required',
      },
    },
    totalStock: { type: Number, default: 0, min: 0 },
    tags: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

productSchema.pre('validate', async function prepareProduct() {
  if (Array.isArray(this.variants) && this.variants.length) {
    this.totalStock = this.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  }
  if (this.compareAtPrice != null && this.compareAtPrice <= this.price) {
    this.compareAtPrice = null;
  }
  if (Array.isArray(this.tags)) {
    this.tags = [...new Set(this.tags.map((tag) => String(tag).trim()).filter(Boolean))].slice(0, 12);
  }
  if (!this.slug && this.name) {
    const base = slugify(this.name) || 'product';
    let candidate = base;
    let counter = 2;
    // eslint-disable-next-line no-await-in-loop
    while (await this.constructor.exists({ slug: candidate, _id: { $ne: this._id } })) {
      candidate = `${base}-${counter}`;
      counter += 1;
    }
    this.slug = candidate;
  }
});

productSchema.index({ category: 1, isPublished: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ name: 'text', tags: 'text', brand: 'text' });

const Product = mongoose.model('Product', productSchema);
export default Product;
