import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long').optional(),
    phone: z.string().trim().max(20, 'Phone number is too long').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const addressSchema = z.object({
  label: z.string().trim().max(30).optional().default('Home'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(7, 'Please enter a valid phone number').max(20),
  line1: z.string().trim().min(3, 'Street address is required').max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  country: z.string().trim().max(60).optional().default('Nigeria'),
  isDefault: z.boolean().optional().default(false),
});
