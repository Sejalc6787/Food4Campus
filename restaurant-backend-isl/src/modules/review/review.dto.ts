import { z } from 'zod';

/**
 * Review DTOs with Zod validation
 */

// Create review
export const createReviewSchema = z.object({
  restaurantId: z.string(),
  orderId: z.string().optional(),
  menuItemId: z.string().optional(),
  rating: z.number().min(1).max(5),
  comment: z.string().max(1000).optional(),
  images: z.array(z.string().url()).max(5).default([]),
});

// Update review
export const updateReviewSchema = z.object({
  rating: z.number().min(1).max(5).optional(),
  comment: z.string().max(1000).optional(),
  images: z.array(z.string().url()).max(5).optional(),
});

// Restaurant reply to review
export const replyToReviewSchema = z.object({
  reply: z.string().min(5).max(500),
});

// List reviews query params
export const listReviewsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
  rating: z.coerce.number().min(1).max(5).optional(), // Filter by rating
  sortBy: z.enum(['recent', 'rating_high', 'rating_low', 'helpful']).default('recent'),
});

// Report review (for moderation)
export const reportReviewSchema = z.object({
  reason: z.enum(['SPAM', 'INAPPROPRIATE', 'FAKE', 'OFFENSIVE', 'OTHER']),
  details: z.string().max(500).optional(),
});

// Export types
export type CreateReviewDTO = z.infer<typeof createReviewSchema>;
export type UpdateReviewDTO = z.infer<typeof updateReviewSchema>;
export type ReplyToReviewDTO = z.infer<typeof replyToReviewSchema>;
export type ListReviewsDTO = z.infer<typeof listReviewsSchema>;
export type ReportReviewDTO = z.infer<typeof reportReviewSchema>;
