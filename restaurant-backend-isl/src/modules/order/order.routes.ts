import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './order.controller.js';

const router = Router();

// Public: Track order by ID
router.get('/:id/track', controller.trackOrder);

// Public: Razorpay Webhook
router.post('/webhook/razorpay', controller.razorpayWebhook);

// Public: Cashfree Webhook
router.post('/webhook/cashfree', controller.cashfreeWebhook);

// Authenticated routes
router.use(authMiddleware);

// Customer: Create order
router.post('/', controller.createOrder);

// Customer: List own orders
router.get('/', controller.listOrders);

// Customer: Get order details
router.get('/:id', controller.getOrder);

// Customer: Cancel order
router.post('/:id/cancel', controller.cancelOrder);

// Customer: Request refund
router.post('/:id/refund-request', controller.createRefundRequest);

// Customer: Reorder
router.post('/:id/reorder', controller.reorder);

// Customer: Review order
router.post('/:id/review', controller.reviewOrder);

// Customer: Verify Payment
router.post('/:id/verify-payment', controller.verifyPayment);

// Kitchen/Admin: Update order status
router.patch('/:id/status', requireRole(['ADMIN', 'SUPER_ADMIN', 'KITCHEN']), controller.updateOrderStatus);

export { router as orderRoutes };
