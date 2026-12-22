import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import type { 
  CreateReviewDTO, 
  UpdateReviewDTO, 
  ReplyToReviewDTO,
  ListReviewsDTO,
} from './review.dto.js';
import { Prisma } from '@prisma/client';
import type { Review } from '@prisma/client';

/**
 * Review Service
 * Handles reviews, ratings, and restaurant responses
 */
export class ReviewService extends BaseService {
  constructor() {
    super('ReviewService');
  }

  /**
   * Create a new review
   */
  async createReview(userId: string, data: CreateReviewDTO): Promise<Review> {
    // Verify restaurant exists
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: data.restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    // Check if user already reviewed this restaurant/order/item
    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        restaurantId: data.restaurantId,
        orderId: data.orderId ?? null,
        menuItemId: data.menuItemId ?? null,
      },
    });

    if (existingReview) {
      throw new BadRequestError('You have already reviewed this item/restaurant/order');
    }

    // Verify menu item if provided
    if (data.menuItemId) {
      const menuItem = await prisma.menuItem.findUnique({
        where: { id: data.menuItemId },
      });

      if (!menuItem || menuItem.restaurantId !== data.restaurantId) {
        throw new BadRequestError('Menu item not found or does not belong to this restaurant');
      }
    }

    // Verify order if provided
    let isVerified = false;
    if (data.orderId) {
      const order = await prisma.order.findFirst({
        where: {
          id: data.orderId,
          userId,
          restaurantId: data.restaurantId,
          status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'] },
        },
      });

      if (!order) {
        throw new BadRequestError('Order not found or not eligible for review');
      }

      // If menuItemId provided, verify it was in this order
      if (data.menuItemId) {
        const orderItem = await prisma.orderItem.findFirst({
          where: {
            orderId: data.orderId,
            menuItemId: data.menuItemId,
          },
        });

        if (!orderItem) {
          throw new BadRequestError('This item was not part of the specified order');
        }
      }

      isVerified = true; // Verified purchase
    }

    // Create review
    const reviewData: Prisma.ReviewUncheckedCreateInput = {
      userId,
      restaurantId: data.restaurantId,
      orderId: data.orderId ?? null,
      menuItemId: data.menuItemId ?? null,
      rating: data.rating,
      comment: data.comment ?? null,
      images: data.images,
      isVerified,
    };

    const review = await prisma.review.create({
      data: reviewData,
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    // Update restaurant rating
    await this.updateRestaurantRating(data.restaurantId);

    this.logInfo('Review created', { reviewId: review.id, restaurantId: data.restaurantId });
    return review;
  }

  /**
   * Update a review (by the author)
   */
  async updateReview(reviewId: string, userId: string, data: UpdateReviewDTO): Promise<Review> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.userId !== userId) {
      throw new ForbiddenError('You can only edit your own reviews');
    }

    // Build update data
    const updateData: Prisma.ReviewUncheckedUpdateInput = {};
    
    if (data.rating !== undefined) updateData.rating = data.rating;
    if (data.comment !== undefined) updateData.comment = data.comment;
    if (data.images !== undefined) updateData.images = data.images;

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: updateData,
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    // Update restaurant rating if rating changed
    if (data.rating !== undefined) {
      await this.updateRestaurantRating(review.restaurantId);
    }

    this.logInfo('Review updated', { reviewId });
    return updated;
  }

  /**
   * Delete a review (by author or admin)
   */
  async deleteReview(reviewId: string, userId: string, isAdmin = false): Promise<void> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (!isAdmin && review.userId !== userId) {
      throw new ForbiddenError('You can only delete your own reviews');
    }

    await prisma.review.delete({
      where: { id: reviewId },
    });

    // Update restaurant rating
    await this.updateRestaurantRating(review.restaurantId);

    this.logInfo('Review deleted', { reviewId, deletedBy: isAdmin ? 'admin' : 'user' });
  }

  /**
   * Restaurant owner replies to a review
   */
  async replyToReview(
    reviewId: string,
    restaurantId: string,
    data: ReplyToReviewDTO
  ): Promise<Review> {
    const review = await prisma.review.findFirst({
      where: {
        id: reviewId,
        restaurantId,
      },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        reply: data.reply,
        repliedAt: new Date(),
      },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    this.logInfo('Review replied', { reviewId, restaurantId });
    return updated;
  }

  /**
   * Get review by ID
   */
  async getReviewById(reviewId: string): Promise<Review> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
        restaurant: {
          select: { id: true, name: true },
        },
        menuItem: {
          select: { id: true, name: true, imageUrl: true },
        },
      },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    return review;
  }

  /**
   * List reviews for a restaurant
   */
  async listRestaurantReviews(
    restaurantId: string,
    query: ListReviewsDTO
  ): Promise<{ reviews: Review[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    const { page, limit, rating, sortBy } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.ReviewWhereInput = {
      restaurantId,
      isVisible: true,
    };

    if (rating) {
      where.rating = rating;
    }

    // Build order by
    let orderBy: Prisma.ReviewOrderByWithRelationInput[];
    switch (sortBy) {
      case 'rating_high':
        orderBy = [{ rating: 'desc' }, { createdAt: 'desc' }];
        break;
      case 'rating_low':
        orderBy = [{ rating: 'asc' }, { createdAt: 'desc' }];
        break;
      case 'recent':
      default:
        orderBy = [{ createdAt: 'desc' }];
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, avatarUrl: true },
          },
          menuItem: {
            select: { id: true, name: true, imageUrl: true },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    return {
      reviews,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * List reviews by a user
   */
  async listUserReviews(userId: string): Promise<Review[]> {
    return prisma.review.findMany({
      where: { userId },
      include: {
        restaurant: {
          select: { id: true, name: true, logoUrl: true },
        },
        menuItem: {
          select: { id: true, name: true, imageUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get review statistics for a restaurant
   */
  async getRestaurantReviewStats(restaurantId: string): Promise<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: Record<number, number>;
    verifiedReviews: number;
  }> {
    const [stats, distribution, verifiedCount] = await Promise.all([
      prisma.review.aggregate({
        where: { restaurantId, isVisible: true },
        _avg: { rating: true },
        _count: { id: true },
      }),
      prisma.review.groupBy({
        by: ['rating'],
        where: { restaurantId, isVisible: true },
        _count: { id: true },
      }),
      prisma.review.count({
        where: { restaurantId, isVisible: true, isVerified: true },
      }),
    ]);

    const ratingDistribution: Record<number, number> = {
      1: 0, 2: 0, 3: 0, 4: 0, 5: 0,
    };

    for (const d of distribution) {
      ratingDistribution[d.rating] = d._count.id;
    }

    return {
      averageRating: stats._avg.rating ?? 0,
      totalReviews: stats._count.id,
      ratingDistribution,
      verifiedReviews: verifiedCount,
    };
  }

  /**
   * Toggle review visibility (for moderation)
   */
  async toggleReviewVisibility(reviewId: string, isVisible: boolean): Promise<Review> {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { isVisible },
    });

    // Update restaurant rating
    await this.updateRestaurantRating(review.restaurantId);

    this.logInfo('Review visibility toggled', { reviewId, isVisible });
    return updated;
  }

  /**
   * Helper: Update restaurant's average rating
   */
  private async updateRestaurantRating(restaurantId: string): Promise<void> {
    const stats = await prisma.review.aggregate({
      where: {
        restaurantId,
        isVisible: true,
      },
      _avg: { rating: true },
      _count: { id: true },
    });

    await prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        rating: stats._avg.rating ?? 0,
        totalRatings: stats._count.id,
      },
    });
  }
}

export const reviewService = new ReviewService();
