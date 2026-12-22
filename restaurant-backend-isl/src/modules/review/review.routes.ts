import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './review.controller.js';

const router = Router();

// Public routes
router.get('/restaurant/:restaurantId', controller.listRestaurantReviews);
router.get('/restaurant/:restaurantId/stats', controller.getRestaurantReviewStats);
router.get('/:id', controller.getReview);

// Authenticated routes
router.use(authMiddleware);

// Customer routes
router.post('/', controller.createReview);
router.patch('/:id', controller.updateReview);
router.delete('/:id', controller.deleteReview);
router.get('/my', controller.getMyReviews);

// Restaurant owner routes
router.post('/:id/reply', requireRole(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'ADMIN', 'SUPER_ADMIN']), controller.replyToReview);

// Admin moderation
router.patch('/:id/visibility', requireRole(['ADMIN', 'SUPER_ADMIN']), controller.toggleVisibility);

export { router as reviewRoutes };
