import { z } from 'zod';
import { CATEGORY_SLUGS } from '../../utils/constants.js';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const listProductsQuery = z.object({
  search: z.string().trim().max(100).optional().default(''),
  category: z.enum(CATEGORY_SLUGS).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'popular', 'rating', 'name']).optional().default('newest'),
  featured: z.enum(['true', 'false']).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(12),
});

export const slugParams = z.object({ slug: z.string().trim().min(1).max(140) });

export const reviewBodySchema = z.object({
  rating: z.coerce
    .number({ invalid_type_error: 'Please select a rating' })
    .int('Rating must be a whole number')
    .min(1, 'Please select a rating')
    .max(5, 'Rating cannot be more than 5'),
  title: z.string().trim().max(100, 'Title is too long').optional().default(''),
  comment: z
    .string()
    .trim()
    .min(3, 'Please write a few words about the product')
    .max(1000, 'Review must be 1000 characters or fewer'),
});

const imageSchema = z.object({
  url: z.string().trim().url('Image URL is invalid'),
  publicId: z.string().trim().nullable().optional().default(null),
});

const variantSchema = z.object({
  _id: objectId.optional(),
  label: z.string().trim().min(1, 'Every variant needs a label').max(60),
  sku: z.string().trim().max(60).optional().default(''),
  stock: z.coerce
    .number({ invalid_type_error: 'Stock must be a number' })
    .int('Stock must be a whole number')
    .min(0, 'Stock cannot be negative')
    .max(1000000, 'Stock is too high'),
  price: z.preprocess(
    (value) => (value === '' || value === undefined ? null : value),
    z.coerce.number().min(0, 'Variant price cannot be negative').nullable()
  ).optional(),
});

export const productBodySchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(140, 'Product name is too long'),
  category: z.enum(CATEGORY_SLUGS, { errorMap: () => ({ message: 'Please choose a valid category' }) }),
  brand: z.string().trim().max(60).optional().default('GLAMORE'),
  price: z.coerce.number({ invalid_type_error: 'Price must be a number' }).positive('Price must be greater than zero'),
  compareAtPrice: z.preprocess(
    (value) => (value === '' || value === undefined ? null : value),
    z.coerce.number().min(0, 'Compare-at price cannot be negative').nullable()
  ).optional(),
  shortDescription: z.string().trim().max(300, 'Short description must be 300 characters or fewer').optional().default(''),
  description: z.string().trim().max(5000, 'Description is too long').optional().default(''),
  images: z.array(imageSchema).max(8, 'A product can have at most 8 images').optional().default([]),
  optionName: z.string().trim().max(40).optional().default(''),
  variants: z.array(variantSchema).min(1, 'Add at least one variant').max(30, 'Too many variants'),
  tags: z.array(z.string().trim().max(30)).max(12, 'Up to 12 tags allowed').optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
});

export const productUpdateSchema = productBodySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Nothing to update' }
);

export const productFlagsSchema = z
  .object({
    isFeatured: z.boolean().optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const productIdParams = z.object({ id: objectId });
