import { Router } from 'express';
import { categoryRoutes } from '../modules/restaurant/category.routes.js';
import { menuItemRoutes } from '../modules/restaurant/menu-item.routes.js';

const router = Router();

// Mount category and menu-item routes
router.use('/categories', categoryRoutes);
router.use('/items', menuItemRoutes);

export default router;
