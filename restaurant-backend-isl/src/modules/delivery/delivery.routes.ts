import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './delivery.controller.js';

const router = Router();

router.use(authMiddleware);
router.use(requireRole(['DELIVERY_PARTNER']));

router.get('/profile', controller.getDeliveryProfile);
router.patch('/profile', controller.updateDeliveryProfile);
router.get('/compliance', controller.getDeliveryCompliance);
router.post('/compliance', controller.submitDeliveryCompliance);
router.post('/status', controller.updateDeliveryStatus);
router.post('/location', controller.updateDeliveryLocation);
router.get('/orders', controller.listDeliveryOrders);
router.post('/orders/:id/accept', controller.acceptDeliveryOrder);
router.post('/orders/:id/reject', controller.rejectDeliveryOrder);
router.patch('/orders/:id/status', controller.updateDeliveryOrderStatus);
router.get('/earnings', controller.getDeliveryEarnings);
router.post('/earnings/withdraw', controller.requestDeliveryWithdraw);
router.get('/documents', controller.listDeliveryDocuments);

export { router as deliveryRoutes };
