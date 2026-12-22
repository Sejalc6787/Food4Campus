import { Router } from 'express';
import { authMiddleware, optionalAuthMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './restaurant.controller.js';

const router = Router();

// ============================================================================
// RESTAURANT ROUTES (Public + Admin)
// ============================================================================

// ── Named routes MUST come before /:identifier catch-all ──
// Public: Nearby restaurants (same as list, used by Flutter home screen)
router.get('/nearby', optionalAuthMiddleware, controller.listRestaurants);

// Public: Search restaurants
router.get('/search', optionalAuthMiddleware, controller.listRestaurants);

// Public: Home-screen cuisine-type categories (icon + color for UI)
router.get('/categories', optionalAuthMiddleware, controller.getCuisineCategories);

// Public: List restaurants with filters
router.get('/', optionalAuthMiddleware, controller.listRestaurants);

// Public: Get restaurant by ID or slug (catch-all — MUST be last)
router.get('/:identifier', optionalAuthMiddleware, controller.getRestaurant);

// Admin: Create restaurant
router.post('/', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN']), controller.createRestaurant);

// Admin: Update restaurant
router.patch('/:id', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN']), controller.updateRestaurant);

// Admin: Toggle restaurant status (open/close)
router.patch('/:id/toggle-status', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN', 'KITCHEN']), controller.toggleRestaurantStatus);

// Admin: Delete restaurant
router.delete('/:id', authMiddleware, requireRole(['SUPER_ADMIN']), controller.deleteRestaurant);

// ============================================================================
// CATEGORY ROUTES
// ============================================================================

// Public: List categories for a restaurant
router.get('/:restaurantId/categories', controller.listCategories);

// Admin: Create category
router.post('/:restaurantId/categories', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN']), controller.createCategory);

// ============================================================================
// MENU ROUTES
// ============================================================================

// Public: Get full menu for a restaurant
router.get('/:restaurantId/menu', controller.getMenu);

// Public: Search menu items in a restaurant
router.get('/:restaurantId/menu-items/search', controller.searchMenuItems);

// Admin: Create menu item
router.post('/:restaurantId/menu-items', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN', 'KITCHEN']), controller.createMenuItem);

export { router as restaurantRoutes };
