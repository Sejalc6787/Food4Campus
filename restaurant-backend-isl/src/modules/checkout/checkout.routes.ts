import { Router } from 'express';
import { authMiddleware } from '../auth/auth.middleware.js';
import * as controller from './checkout.controller.js';

const router = Router();

// Apply auth middleware to all checkout routes
router.use(authMiddleware);

// Calculate checkout totals
router.post('/calculate', controller.calculateCheckout);

// Apply and validate a coupon code
router.post('/apply-coupon', controller.applyCoupon);

// Create order
router.post('/create-order', controller.createOrder);

export { router as checkoutRoutes };
