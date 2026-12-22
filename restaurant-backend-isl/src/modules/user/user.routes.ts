import { Router } from 'express';
import { authMiddleware } from '../auth/auth.middleware.js';
import * as controller from './user.controller.js';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

// Profile
router.get('/profile', controller.getProfile);
router.patch('/profile', controller.updateProfile);
router.get('/stats', controller.getUserStats);

// Addresses
router.get('/addresses', controller.listAddresses);
router.get('/addresses/:id', controller.getAddress);
router.post('/addresses', controller.createAddress);
router.patch('/addresses/:id', controller.updateAddress);
router.delete('/addresses/:id', controller.deleteAddress);
router.post('/addresses/:id/default', controller.setDefaultAddress);

// Favorites
router.get('/favorites/restaurants', controller.listFavoriteRestaurants);
router.post('/favorites/restaurants/:restaurantId', controller.addFavoriteRestaurant);
router.delete('/favorites/restaurants/:restaurantId', controller.removeFavoriteRestaurant);

// Order history
router.get('/orders/recent', controller.getRecentOrders);

export { router as userRoutes };
