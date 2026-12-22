import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './restaurant.controller.js';

const router = Router();

// ============================================================================
// CATEGORY ROUTES (standalone)
// ============================================================================

// Admin: Update category
router.patch('/:id', authMiddleware, requireRole(['ADMIN', 'SUPER_ADMIN']), controller.updateCategory);

// Admin: Delete category
router.delete('/:id', authMiddleware, requireRole(['SUPER_ADMIN']), controller.deleteCategory);

export { router as categoryRoutes };
