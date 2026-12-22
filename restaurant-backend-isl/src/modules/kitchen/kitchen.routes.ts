import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './kitchen.controller.js';

const router = Router();

// All kitchen routes require authentication
router.use(authMiddleware);

// Kitchen staff/admin access
router.use(requireRole(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF', 'ADMIN', 'SUPER_ADMIN']));

// Get live orders
router.get('/location', controller.getRestaurantLocation);
router.put('/location', requireRole(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'ADMIN', 'SUPER_ADMIN']), controller.updateRestaurantLocation);
router.get('/hours', controller.getRestaurantHours);
router.put('/hours', requireRole(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'ADMIN', 'SUPER_ADMIN']), controller.updateRestaurantHours);
router.get('/orders', controller.getKitchenOrders);
router.get('/orders/:id', controller.getKitchenOrderDetail);

// Get order counts by status
router.get('/counts', controller.getOrderCounts);

// Get today's statistics
router.get('/stats/today', controller.getTodayStats);

// Order status actions
router.post('/orders/:id/accept', controller.acceptOrder);
router.post('/orders/:id/prepare', controller.startPreparing);
router.post('/orders/:id/ready', controller.markReady);
router.post('/orders/:id/dispatch', controller.markOutForDelivery);
router.post('/orders/:id/delivered', controller.markDelivered);
router.post('/orders/:id/cancel', controller.cancelOrder);

// Update prep time
router.patch('/orders/:id/prep-time', controller.updatePrepTime);

export { router as kitchenRoutes };
