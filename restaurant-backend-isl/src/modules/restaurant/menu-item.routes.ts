import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './restaurant.controller.js';

const router = Router();

// ============================================================================
// MENU ITEM ROUTES (standalone)
// ============================================================================

// Public: Get single menu item
router.get('/:id', controller.getMenuItem);

// Admin: Update menu item
router.patch('/:id', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN', 'KITCHEN']), controller.updateMenuItem);

// Admin: Toggle menu item availability
router.patch('/:id/toggle-availability', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN', 'KITCHEN']), controller.toggleItemAvailability);

// Admin: Delete menu item
router.delete('/:id', authMiddleware, requireRole(['SUPER_ADMIN']), controller.deleteMenuItem);

export { router as menuItemRoutes };
