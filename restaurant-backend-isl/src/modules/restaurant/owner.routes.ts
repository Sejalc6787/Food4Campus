import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './restaurant.controller.js';

const router = Router();

router.use(authMiddleware);
router.use(requireRole(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'ADMIN', 'SUPER_ADMIN']));

router.get('/reviews', controller.listOwnerReviews);
router.post('/reviews/:id/reply', controller.replyOwnerReview);

router.get('/menu', controller.getOwnerMenu);
router.post('/menu/categories', controller.createOwnerCategory);
router.patch('/menu/categories/:id', controller.updateOwnerCategory);
router.delete('/menu/categories/:id', controller.deleteOwnerCategory);
router.post('/menu/items', controller.createOwnerMenuItem);
router.patch('/menu/items/:id', controller.updateOwnerMenuItem);
router.patch('/menu/items/:id/availability', controller.toggleOwnerItemAvailability);
router.delete('/menu/items/:id', controller.deleteOwnerMenuItem);

export { router as ownerRestaurantRoutes };
