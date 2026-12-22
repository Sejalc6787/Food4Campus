import { z } from 'zod';

/**
 * Kitchen DTOs with Zod validation
 */

// List kitchen orders query params
export const listKitchenOrdersSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'OUT_FOR_DELIVERY',
  ]).optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
});

// Update order status
export const updateKitchenOrderStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY']),
  note: z.string().max(200).optional(),
  prepTimeMinutes: z.number().min(5).max(120).optional(), // Update prep time estimate
});

// Mark order as preparing
export const startPreparingSchema = z.object({
  prepTimeMinutes: z.number().min(5).max(120).optional(),
});

// Mark order as ready
export const markReadySchema = z.object({
  note: z.string().max(200).optional(),
});

// Accept order
export const acceptOrderSchema = z.object({
  prepTimeMinutes: z.number().min(5).max(120).optional(),
});

// Export types
export type ListKitchenOrdersDTO = z.infer<typeof listKitchenOrdersSchema>;
export type UpdateKitchenOrderStatusDTO = z.infer<typeof updateKitchenOrderStatusSchema>;
export type StartPreparingDTO = z.infer<typeof startPreparingSchema>;
export type MarkReadyDTO = z.infer<typeof markReadySchema>;
export type AcceptOrderDTO = z.infer<typeof acceptOrderSchema>;
