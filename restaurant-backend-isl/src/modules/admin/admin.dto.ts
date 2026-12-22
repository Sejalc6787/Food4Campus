import { z } from 'zod';

/**
 * Admin DTOs with Zod validation
 */

// List users query params
export const listUsersSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  role: z.enum(['CUSTOMER', 'RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF', 'DELIVERY_PARTNER', 'ADMIN', 'SUPER_ADMIN']).optional(),
  search: z.string().max(100).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

// Update user status
export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().max(200).optional(),
});

// Update user role
export const updateUserRoleSchema = z.object({
  role: z.enum(['CUSTOMER', 'RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF', 'DELIVERY_PARTNER', 'ADMIN']),
  restaurantId: z.string().optional(), // Required for restaurant roles
});

// Update Dharfar Gold membership
export const updateUserGoldMembershipSchema = z.object({
  isGoldMember: z.boolean(),
  expiresAt: z.coerce.date().nullable().optional(),
});

// List restaurants query params (admin)
export const listRestaurantsAdminSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['ACTIVE', 'INACTIVE', 'TEMPORARILY_CLOSED', 'PERMANENTLY_CLOSED']).optional(),
  search: z.string().max(100).optional(),
});

// Update restaurant status
export const updateRestaurantStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'TEMPORARILY_CLOSED', 'PERMANENTLY_CLOSED']),
  reason: z.string().max(200).optional(),
});

// Date range for analytics
export const dateRangeSchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  period: z.enum(['day', 'week', 'month', 'year']).default('month'),
  restaurantId: z.string().optional(),
});

// Coupon management
export const createCouponSchema = z.object({
  tenantId: z.string(), // Required for multi-tenant system
  code: z.string().min(3).max(20).transform(s => s.toUpperCase()),
  title: z.string().min(1).max(100), // Required
  type: z.enum(['PERCENTAGE', 'FLAT', 'FREE_DELIVERY', 'BUY_ONE_GET_ONE']),
  value: z.number().min(0),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscount: z.number().min(0).optional(),
  usageLimit: z.number().min(1).optional(),
  perUserLimit: z.number().min(1).default(1),
  validFrom: z.coerce.date(),
  validUntil: z.coerce.date().nullable().optional(),
  isFirstOrderOnly: z.boolean().default(false),
  description: z.string().max(200).optional(),
  applicableRestaurants: z.array(z.string()).default([]),
  applicableItems: z.array(z.string()).default([]),
  applicableCategories: z.array(z.string()).default([]),
});

export const updateCouponSchema = z.object({
  isActive: z.boolean().optional(),
  usageLimit: z.number().min(1).optional(),
  validUntil: z.coerce.date().nullable().optional(),
  description: z.string().max(200).optional(),
  applicableRestaurants: z.array(z.string()).optional(),
  applicableItems: z.array(z.string()).optional(),
  applicableCategories: z.array(z.string()).optional(),
});

// Role management
export const updateRoleSchema = z.object({
  description: z.string().max(250).optional(),
  permissions: z.array(z.string()).default([]),
});

// Export types
export type ListUsersDTO = z.infer<typeof listUsersSchema>;
export type UpdateUserStatusDTO = z.infer<typeof updateUserStatusSchema>;
export type UpdateUserRoleDTO = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserGoldMembershipDTO = z.infer<typeof updateUserGoldMembershipSchema>;
export type ListRestaurantsAdminDTO = z.infer<typeof listRestaurantsAdminSchema>;
export type UpdateRestaurantStatusDTO = z.infer<typeof updateRestaurantStatusSchema>;
export type DateRangeDTO = z.infer<typeof dateRangeSchema>;
export type CreateCouponDTO = z.infer<typeof createCouponSchema>;
export type UpdateCouponDTO = z.infer<typeof updateCouponSchema>;
export type UpdateRoleDTO = z.infer<typeof updateRoleSchema>;
