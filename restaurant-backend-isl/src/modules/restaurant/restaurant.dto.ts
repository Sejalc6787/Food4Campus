import { z } from 'zod';

/**
 * Restaurant DTOs with Zod validation
 */

// Query params for listing restaurants
export const listRestaurantsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
  search: z.string().optional(),
  city: z.string().optional(),
  cuisineType: z.string().optional(),
  isOpen: z.coerce.boolean().optional(),
  isPureVeg: z.coerce.boolean().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sortBy: z.enum(['rating', 'distance', 'deliveryTime', 'name']).default('rating'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(1).max(50).optional(), // km
});

// Create restaurant (admin)
export const createRestaurantSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  addressLine1: z.string().min(5),
  addressLine2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().min(5).max(10),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  cuisineTypes: z.array(z.string()).default([]),
  avgCostForTwo: z.number().positive().optional(),
  openingTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use 24-hour HH:MM format'),
  closingTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use 24-hour HH:MM format'),
  prepTimeMinutes: z.number().min(5).max(120),
  deliveryRadius: z.number().min(1).max(50).optional(),
  minOrderAmount: z.number().min(0),
  deliveryFee: z.number().min(0),
  freeDeliveryAbove: z.number().positive().optional(),
  isPureVeg: z.boolean().default(false),
  hasTableBooking: z.boolean().default(false),
});

// Update restaurant
export const updateRestaurantSchema = createRestaurantSchema.partial();

// Restaurant ID param
export const restaurantIdSchema = z.object({
  id: z.string().min(1),
});

// Menu category
export const createCategorySchema = z.object({
  name: z.string().min(2).max(50),
  description: z.string().max(200).optional(),
  imageUrl: z.string().optional(),
  sortOrder: z.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

// Menu item
export const createMenuItemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  imageUrl: z.string().optional(),
  price: z.number().positive(),
  discountedPrice: z.number().positive().optional(),
  isVeg: z.boolean().default(true),
  isVegan: z.boolean().default(false),
  isGlutenFree: z.boolean().default(false),
  spiceLevel: z.number().min(0).max(3).default(0),
  isAvailable: z.boolean().default(true),
  preparedStock: z.number().int().min(0).nullable().optional(),
  isPopular: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  calories: z.number().positive().optional(),
  protein: z.number().min(0).optional(),
  carbs: z.number().min(0).optional(),
  fat: z.number().min(0).optional(),
  prepTimeMinutes: z.number().min(1).max(120).optional(),
  servingSize: z.string().max(50).optional(),
  weight: z.string().max(50).optional(),
  keyIngredients: z.array(z.string()).default([]),
  sortOrder: z.number().min(0).default(0),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

// Types
export type ListRestaurantsDTO = z.infer<typeof listRestaurantsSchema>;
export type CreateRestaurantDTO = z.infer<typeof createRestaurantSchema>;
export type UpdateRestaurantDTO = z.infer<typeof updateRestaurantSchema>;
export type CreateCategoryDTO = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDTO = z.infer<typeof updateCategorySchema>;
export type CreateMenuItemDTO = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemDTO = z.infer<typeof updateMenuItemSchema>;
