import { z } from 'zod';

/**
 * User DTOs with Zod validation
 */

// Update user profile
export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().min(10).max(15).optional(),
  avatarUrl: z.string().url().optional(),
});

// Create address
export const createAddressSchema = z.object({
  label: z.string().max(50).default('Home'),
  type: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
  addressLine1: z.string().min(2).max(200),
  addressLine2: z.string().max(200).optional(),
  landmark: z.string().max(100).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().min(3).max(10),
  country: z.string().default('India'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().default(false),
});

// Update address
export const updateAddressSchema = z.object({
  label: z.string().max(50).optional(),
  type: z.enum(['HOME', 'WORK', 'OTHER']).optional(),
  addressLine1: z.string().min(2).max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  landmark: z.string().max(100).optional(),
  city: z.string().min(1).max(100).optional(),
  state: z.string().min(1).max(100).optional(),
  postalCode: z.string().min(3).max(10).optional(),
  country: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});

// Add to favorites
export const addFavoriteSchema = z.object({
  restaurantId: z.string().optional(),
  menuItemId: z.string().optional(),
}).refine(data => data.restaurantId || data.menuItemId, {
  message: 'Either restaurantId or menuItemId is required',
});

// User preferences
export const updatePreferencesSchema = z.object({
  cuisinePreferences: z.array(z.string()).optional(),
  dietaryRestrictions: z.array(z.string()).optional(),
  notificationsEnabled: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  language: z.string().optional(),
});

// Export types
export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
export type CreateAddressDTO = z.infer<typeof createAddressSchema>;
export type UpdateAddressDTO = z.infer<typeof updateAddressSchema>;
export type AddFavoriteDTO = z.infer<typeof addFavoriteSchema>;
export type UpdatePreferencesDTO = z.infer<typeof updatePreferencesSchema>;
