import type { Response, NextFunction } from 'express';
import { reviewService } from './review.service.js';
import { 
  createReviewSchema,
  updateReviewSchema,
  replyToReviewSchema,
  listReviewsSchema,
} from './review.dto.js';
import { UnauthorizedError, BadRequestError, ForbiddenError } from '../../shared/errors/app-errors.js';
import type { Request as ExpressRequest } from 'express';

/**
 * Review request with authenticated user
 */
interface ReviewRequest extends ExpressRequest {
  user?: {
    id: string;
    email: string;
    role: string;
    restaurantId?: string;
  };
}

// ─────────────────────────────────────────────────────────────
// CUSTOMER ACTIONS
// ─────────────────────────────────────────────────────────────

/**
 * Create a new review
 * POST /api/reviews
 */
export async function createReview(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const bodyResult = createReviewSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid review data');
    }

    const review = await reviewService.createReview(req.user.id, bodyResult.data);

    res.status(201).json({
      success: true,
      message: 'Review created',
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update a review
 * PATCH /api/reviews/:id
 */
export async function updateReview(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const reviewId = req.params['id'] as string;
    const bodyResult = updateReviewSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid review data');
    }

    const review = await reviewService.updateReview(reviewId, req.user.id, bodyResult.data);

    res.json({
      success: true,
      message: 'Review updated',
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a review
 * DELETE /api/reviews/:id
 */
export async function deleteReview(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const reviewId = req.params['id'] as string;
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(req.user.role);

    await reviewService.deleteReview(reviewId, req.user.id, isAdmin);

    res.json({
      success: true,
      message: 'Review deleted',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get user's own reviews
 * GET /api/reviews/my
 */
export async function getMyReviews(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const reviews = await reviewService.listUserReviews(req.user.id);

    res.json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// PUBLIC ACTIONS
// ─────────────────────────────────────────────────────────────

/**
 * Get review by ID
 * GET /api/reviews/:id
 */
export async function getReview(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const reviewId = req.params['id'] as string;
    const review = await reviewService.getReviewById(reviewId);

    res.json({
      success: true,
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List reviews for a restaurant
 * GET /api/reviews/restaurant/:restaurantId
 */
export async function listRestaurantReviews(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const queryResult = listReviewsSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const result = await reviewService.listRestaurantReviews(restaurantId, queryResult.data);

    res.json({
      success: true,
      data: result.reviews,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get review statistics for a restaurant
 * GET /api/reviews/restaurant/:restaurantId/stats
 */
export async function getRestaurantReviewStats(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const stats = await reviewService.getRestaurantReviewStats(restaurantId);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// RESTAURANT OWNER ACTIONS
// ─────────────────────────────────────────────────────────────

/**
 * Reply to a review (restaurant owner)
 * POST /api/reviews/:id/reply
 */
export async function replyToReview(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    // Must be restaurant owner/manager or admin
    const allowedRoles = ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError('Only restaurant owners can reply to reviews');
    }

    const reviewId = req.params['id'] as string;
    const restaurantId = req.user.restaurantId ?? (req.body['restaurantId'] as string);

    if (!restaurantId) {
      throw new BadRequestError('Restaurant ID is required');
    }

    const bodyResult = replyToReviewSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid reply data');
    }

    const review = await reviewService.replyToReview(reviewId, restaurantId, bodyResult.data);

    res.json({
      success: true,
      message: 'Reply added',
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ADMIN ACTIONS
// ─────────────────────────────────────────────────────────────

/**
 * Toggle review visibility (admin moderation)
 * PATCH /api/reviews/:id/visibility
 */
export async function toggleVisibility(req: ReviewRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    // Must be admin
    if (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
      throw new ForbiddenError('Admin access required');
    }

    const reviewId = req.params['id'] as string;
    const isVisible = req.body['isVisible'] as boolean;

    if (typeof isVisible !== 'boolean') {
      throw new BadRequestError('isVisible is required');
    }

    const review = await reviewService.toggleReviewVisibility(reviewId, isVisible);

    res.json({
      success: true,
      message: `Review ${isVisible ? 'shown' : 'hidden'}`,
      data: review,
    });
  } catch (error) {
    next(error);
  }
}
