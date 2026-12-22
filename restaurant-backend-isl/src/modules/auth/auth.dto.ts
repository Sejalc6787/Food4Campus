import { z } from 'zod';

/**
 * Auth DTOs with Zod validation
 */

export const sendOtpSchema = z.object({
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15, 'Phone number must not exceed 15 digits')
    .regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format'),
});

export const verifyOtpSchema = z.object({
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15, 'Phone number must not exceed 15 digits'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format').transform((value) => value.toLowerCase().trim()),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const customerPasswordLoginSchema = z.object({
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15, 'Phone number must not exceed 15 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  email: z.string().email('Invalid email format').optional(),
  avatar: z.string().url('Invalid avatar URL').optional(),
});

export const outletOnboardingSchema = z.object({
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15, 'Phone number must not exceed 15 digits'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  ownerName: z.string().min(2, 'Owner name must be at least 2 characters'),
  ownerEmail: z.string().email('Invalid owner email').optional(),
  restaurantName: z.string().min(2, 'Restaurant name is required'),
  restaurantSlug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/).optional(),
  restaurantDescription: z.string().max(500).optional(),
  restaurantPhone: z.string().optional(),
  restaurantEmail: z.string().email('Invalid restaurant email').optional(),
  addressLine1: z.string().min(5, 'Address is required'),
  addressLine2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  pincode: z.string().min(5).max(10),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  cuisineTypes: z.array(z.string()).default([]),
  openingTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  closingTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  prepTimeMinutes: z.number().min(5).max(120).default(30),
  deliveryRadius: z.number().min(1).max(50).optional(),
  minOrderAmount: z.number().min(0).default(0),
  deliveryFee: z.number().min(0).default(0),
  freeDeliveryAbove: z.number().positive().optional(),
  isPureVeg: z.boolean().default(false),
  hasTableBooking: z.boolean().default(false),
  logoUrl: z.string().url('Invalid logo URL').optional(),
  coverImageUrl: z.string().url('Invalid banner URL').optional(),
  initialCategories: z.array(z.string().min(2).max(50)).default([]),
});

export type SendOtpDTO = z.infer<typeof sendOtpSchema>;
export type VerifyOtpDTO = z.infer<typeof verifyOtpSchema>;
export type LoginDTO = z.infer<typeof loginSchema>;
export type CustomerPasswordLoginDTO = z.infer<typeof customerPasswordLoginSchema>;
export type RefreshTokenDTO = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
export type OutletOnboardingDTO = z.infer<typeof outletOnboardingSchema>;
