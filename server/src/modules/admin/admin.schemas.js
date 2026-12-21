import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const adminIdParams = z.object({ id: objectId });

const optionalDate = z.preprocess(
  (value) => (value === '' || value === undefined || value === null ? null : value),
  z.coerce.date({ invalid_type_error: 'Please enter a valid date' }).nullable()
);

const optionalMaxUses = z.preprocess(
  (value) => (value === '' || value === undefined || value === null ? null : value),
  z.coerce
    .number({ invalid_type_error: 'Max uses must be a number' })
    .int('Max uses must be a whole number')
    .min(1, 'Max uses must be at least 1')
    .nullable()
);

export const couponCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Code must be at least 3 characters')
    .max(30, 'Code must be 30 characters or fewer')
    .regex(/^[A-Za-z0-9_-]+$/, 'Code may only contain letters, numbers, hyphens and underscores'),
  description: z.string().trim().max(160, 'Description is too long').optional().default(''),
  type: z.enum(['percent', 'fixed'], { errorMap: () => ({ message: 'Choose percent or fixed' }) }),
  value: z.coerce.number({ invalid_type_error: 'Enter a valid discount value' }).positive('Discount value must be greater than zero'),
  minSubtotal: z.coerce.number().min(0, 'Minimum spend cannot be negative').optional().default(0),
  maxUses: optionalMaxUses.optional(),
  expiresAt: optionalDate.optional(),
  isActive: z.boolean().optional().default(true),
});

export const couponUpdateSchema = couponCreateSchema.partial();

export const orderUpdateSchema = z
  .object({
    status: z
      .enum(['processing', 'shipped', 'delivered', 'cancelled'], {
        errorMap: () => ({ message: 'Choose a valid order status' }),
      })
      .optional(),
    tracking: z
      .object({
        carrier: z.string().trim().max(80, 'Carrier name is too long').optional(),
        number: z.string().trim().max(80, 'Tracking number is too long').optional(),
      })
      .optional(),
    note: z.string().trim().max(300, 'Note must be 300 characters or fewer').optional().default(''),
  })
  .refine((data) => data.status || data.tracking || data.note, { message: 'Nothing to update' });

export const customerStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive is required', invalid_type_error: 'isActive must be true or false' }),
});

export const reviewModerationSchema = z.object({
  isApproved: z.boolean({ required_error: 'isApproved is required', invalid_type_error: 'isApproved must be true or false' }),
});

export const messageUpdateSchema = z.object({
  isRead: z.boolean({ required_error: 'isRead is required', invalid_type_error: 'isRead must be true or false' }),
});

export const uploadDeleteSchema = z.object({
  publicId: z.string().trim().min(1, 'publicId is required').max(250),
});

export const settingsSchema = z
  .object({
    storeName: z.string().trim().min(2, 'Store name is required').max(60).optional(),
    tagline: z.string().trim().max(160).optional(),
    announcement: z.string().trim().max(160).optional(),
    email: z.string().trim().email('Enter a valid email address').max(120).optional(),
    phone: z.string().trim().max(40).optional(),
    address: z.string().trim().max(200).optional(),
    instagram: z.string().trim().max(200).optional(),
    tiktok: z.string().trim().max(200).optional(),
    twitter: z.string().trim().max(200).optional(),
    facebook: z.string().trim().max(200).optional(),
    shippingFee: z.coerce.number().min(0, 'Shipping fee cannot be negative').max(10000000, 'Shipping fee is too high').optional(),
    freeShippingThreshold: z.coerce
      .number()
      .min(0, 'Threshold cannot be negative')
      .max(100000000, 'Threshold is too high')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

/* ───── Public forms ───── */

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(120),
  subject: z.string().trim().max(140, 'Subject is too long').optional().default('General enquiry'),
  message: z
    .string()
    .trim()
    .min(5, 'Please tell us a little more')
    .max(2000, 'Message must be 2000 characters or fewer'),
});

export const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(120),
});
