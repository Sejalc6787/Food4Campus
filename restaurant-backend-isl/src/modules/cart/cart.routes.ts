import { Router } from 'express';
import { authMiddleware } from '../auth/auth.middleware.js';
import * as controller from './cart.controller.js';

const router = Router();

// All cart routes require authentication
router.use(authMiddleware);

// Get cart
router.get('/', controller.getCart);

// Cart items
router.post('/items', controller.addToCart);
router.patch('/items/:itemId', controller.updateCartItem);
router.delete('/items/:itemId', controller.removeCartItem);

// Clear cart
router.delete('/', controller.clearCart);

// Validate before checkout
router.get('/validate', controller.validateCart);

export { router as cartRoutes };
