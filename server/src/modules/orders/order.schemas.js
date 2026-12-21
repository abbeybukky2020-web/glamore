import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectId,
        variantId: objectId,
        quantity: z.coerce.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(20, 'Maximum 20 units per item'),
      })
    )
    .min(1, 'Your bag is empty')
    .max(50, 'Too many items in one order'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    phone: z.string().trim().min(7, 'Please enter a valid phone number').max(20),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
    line1: z.string().trim().min(3, 'Street address is required').max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(80),
    state: z.string().trim().min(2, 'State is required').max(80),
    country: z.string().trim().max(60).optional().default('Nigeria'),
  }),
  couponCode: z.string().trim().max(30).optional().default(''),
  customerNote: z.string().trim().max(500, 'Note must be 500 characters or fewer').optional().default(''),
  saveAddress: z.boolean().optional().default(false),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4, 'Please enter your order number').max(40),
  email: z.string().trim().toLowerCase().email('Please enter the email used for the order'),
});

export const orderIdSchema = z.object({ id: objectId });
