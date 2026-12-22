import type { Request, Response, NextFunction } from 'express';
import { orderService } from './order.service.js';
import { reviewService } from '../review/review.service.js';
import {
  createOrderSchema,
  updateOrderStatusSchema,
  cancelOrderSchema,
  listOrdersSchema,
} from './order.dto.js';
import { UnauthorizedError, BadRequestError, NotFoundError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import { getDeliveryPolicySettings } from '../../shared/utils/delivery-policy.js';

// Extend Request type for user
interface AuthRequest extends Request {
  user?: { id: string; phone: string; role: string; tenantId: string };
}

function simulatedRiderPoint(order: any): { latitude: number; longitude: number } | null {
  const pickupLat = order.restaurant?.latitude;
  const pickupLng = order.restaurant?.longitude;
  const dropLat = order.address?.latitude;
  const dropLng = order.address?.longitude;
  if (pickupLat == null || pickupLng == null || dropLat == null || dropLng == null) return null;

  const status = String(order.status || '').toUpperCase();
  if (!['READY', 'OUT_FOR_DELIVERY'].includes(status)) return null;

  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const outForDeliveryAt =
    history.find((entry: any) => String(entry.status).toUpperCase() === 'OUT_FOR_DELIVERY')
      ?.createdAt ?? order.updatedAt ?? order.createdAt;
  const elapsedMinutes = Math.max(0, (Date.now() - new Date(outForDeliveryAt).getTime()) / 60000);
  const statusBase = status === 'READY' ? 0.12 : 0.35;
  const progress = Math.min(0.92, statusBase + elapsedMinutes / 18);

  return {
    latitude: pickupLat + (dropLat - pickupLat) * progress,
    longitude: pickupLng + (dropLng - pickupLng) * progress,
  };
}

async function resolveDeliveryPartnerName(order: {
  tenantId: string;
  deliveryPartnerId?: string | null;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
}): Promise<string | null> {
  const phone = String(order.deliveryPartnerPhone || '').trim();
  const savedName = String(order.deliveryPartnerName || '').trim();
  if (savedName && savedName !== phone) return savedName;

  const user = order.deliveryPartnerId || phone
    ? await prisma.user.findFirst({
        where: {
          tenantId: order.tenantId,
          role: 'DELIVERY_PARTNER',
          OR: [
            ...(order.deliveryPartnerId ? [{ id: order.deliveryPartnerId }] : []),
            ...(phone ? [{ phone }] : []),
          ],
        },
        select: { name: true, phone: true },
      })
    : null;
  const userPhone = String(user?.phone || '').trim();
  const userName = String(user?.name || '').trim();
  if (userName && userName !== userPhone) return userName;

  const application = phone
    ? await (prisma as any).partnerApplication.findFirst({
        where: { tenantId: order.tenantId, type: 'DELIVERYMAN', phone },
        orderBy: { createdAt: 'desc' },
        select: { applicantName: true },
      })
    : null;
  const applicationName = String(application?.applicantName || '').trim();
  return applicationName || null;
}

/**
 * Create order (checkout)
 * POST /api/orders
 */
export async function createOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const data = createOrderSchema.parse(req.body);
    const order = await orderService.createOrder(req.user.id, data);

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
        razorpayOrderId: order.razorpayOrderId,
        razorpayKeyId: order.razorpayKeyId,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get order by ID
 * GET /api/orders/:id
 */
export async function getOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const orderId = req.params['id'] as string;
    const userId = req.user?.id;

    // If user is customer, verify ownership
    const order = await orderService.getOrderById(orderId, userId);
    const deliveryPartnerName = await resolveDeliveryPartnerName(order);

    res.json({
      success: true,
      data: { ...order, deliveryPartnerName },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get order by ID (public/auth tracking)
 * GET /api/orders/:id/track
 */
export async function trackOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const orderId = req.params['id'] as string;
    const order = await orderService.getOrderById(orderId, req.user?.id);
    const deliveryPartnerName = await resolveDeliveryPartnerName(order);

    // Map DB status to Flutter-friendly tracking steps
    const allStatuses = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    const statusLabels: Record<string, string> = {
      PENDING: 'Order Placed',
      CONFIRMED: 'Order Confirmed',
      PREPARING: 'Preparing your order',
      READY: 'Delivery partner about to reach pickup',
      OUT_FOR_DELIVERY: 'On the way',
      DELIVERED: 'Order Delivered',
      CANCELLED: 'Order Cancelled',
      REFUNDED: 'Order Refunded',
    };
    const statusSubtitles: Record<string, string> = {
      PENDING: 'We received your order.',
      CONFIRMED: 'The restaurant accepted your order.',
      PREPARING: 'The kitchen is preparing your food.',
      READY: 'Your delivery partner is moving towards the restaurant.',
      OUT_FOR_DELIVERY: 'Your order is on the way to you.',
      DELIVERED: 'Your order has been delivered.',
    };
    const normalizedStatus = order.status.toUpperCase();
    const currentIdx = Math.max(0, allStatuses.indexOf(normalizedStatus));
    const statusHistory: Record<string, Date> = {};
    for (const h of ((order as any).statusHistory ?? [])) {
      statusHistory[h.status.toUpperCase()] = h.createdAt;
    }
    const doorstepHistory = ((order as any).statusHistory ?? []).find((h: any) =>
      String(h.note ?? '').toLowerCase().includes('doorstep')
    );
    const reachedPickupHistory = ((order as any).statusHistory ?? []).find((h: any) =>
      String(h.note ?? '').toLowerCase().includes('pickup')
    );

    let steps = allStatuses.map((s, idx) => {
      let stepStatus: string;
      if (idx < currentIdx) stepStatus = 'completed';
      else if (idx === currentIdx) stepStatus = 'current';
      else stepStatus = 'pending';

      if (s === 'READY' && reachedPickupHistory) {
        stepStatus = ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(normalizedStatus)
          ? 'completed'
          : 'current';
      }

      return {
        title: statusLabels[s] ?? s,
        subtitle: statusSubtitles[s] ?? null,
        status: stepStatus,
        timestamp:
          s === 'READY' && reachedPickupHistory
            ? reachedPickupHistory.createdAt?.toISOString() ?? null
            : statusHistory[s]?.toISOString() ?? null,
      };
    });

    const outForDeliveryIndex = steps.findIndex(step => step.title === statusLabels['OUT_FOR_DELIVERY']);
    if (outForDeliveryIndex >= 0) {
      const deliveredIndex = allStatuses.indexOf('DELIVERED');
      const doorstepStatus =
        normalizedStatus === 'DELIVERED'
          ? 'completed'
          : doorstepHistory
            ? 'current'
            : currentIdx > outForDeliveryIndex && currentIdx < deliveredIndex
              ? 'current'
              : 'pending';
      steps.splice(outForDeliveryIndex + 1, 0, {
        title: 'At your doorstep',
        subtitle: 'Your delivery partner is outside or almost there.',
        status: doorstepStatus,
        timestamp: doorstepHistory?.createdAt?.toISOString() ?? null,
      });
    }

    if (normalizedStatus === 'CANCELLED' || normalizedStatus === 'REFUNDED') {
      steps = [
        ...steps.map((step) => ({
          ...step,
          status: step.status === 'pending' ? 'pending' : 'completed',
        })),
        {
          title: statusLabels[normalizedStatus] ?? normalizedStatus,
          subtitle: order.cancellationReason ?? null,
          status: 'current',
          timestamp:
            statusHistory[normalizedStatus]?.toISOString() ??
            order.cancelledAt?.toISOString() ??
            null,
        },
      ];
    }

    const estimatedMinutes =
      order.deliveredAt
        ? 0
        : order.estimatedDeliveryAt
          ? Math.max(0, Math.ceil((order.estimatedDeliveryAt.getTime() - Date.now()) / 60000))
          : order.prepTimeMinutes ?? 30;

    const deliveryShift = order.deliveryPartnerId
      ? await (prisma as any).deliveryShift.findFirst({
          where: {
            tenantId: order.tenantId,
            deliverymanId: order.deliveryPartnerId,
            endsAt: null,
            isOnline: true,
          },
          orderBy: { lastSeenAt: 'desc' },
          select: { lastLat: true, lastLng: true, lastSeenAt: true },
        })
      : null;
    const deliveryPolicy = await getDeliveryPolicySettings(order.tenantId);
    const fallbackRider =
      deliveryPolicy.demoSimulationEnabled && !deliveryShift ? simulatedRiderPoint(order) : null;

    res.json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status.toLowerCase(),
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        restaurantName: order.restaurant?.name ?? null,
        restaurantPhone: order.restaurant?.phone ?? null,
        restaurantAddress: [order.restaurant?.addressLine1, order.restaurant?.city].filter(Boolean).join(', '),
        restaurantLatitude: order.restaurant?.latitude ?? null,
        restaurantLongitude: order.restaurant?.longitude ?? null,
        deliveryAddress: order.address
          ? [order.address.addressLine1, order.address.city, order.address.pincode].filter(Boolean).join(', ')
          : null,
        customerLatitude: order.address?.latitude ?? null,
        customerLongitude: order.address?.longitude ?? null,
        deliveryPartnerName,
        deliveryPartnerPhone: order.deliveryPartnerPhone,
        deliveryOtp: order.status === 'DELIVERED' ? null : order.deliveryOtp,
        estimatedDeliveryAt: order.estimatedDeliveryAt?.toISOString() ?? null,
        prepTimeMinutes: order.prepTimeMinutes,
        steps,
        estimatedMinutes,
        deliveryLatitude: deliveryShift?.lastLat ?? fallbackRider?.latitude ?? null,
        deliveryLongitude: deliveryShift?.lastLng ?? fallbackRider?.longitude ?? null,
        isSimulatedDeliveryLocation: Boolean(fallbackRider),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List user's orders
 * GET /api/orders
 */
export async function listOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const query = listOrdersSchema.parse(req.query);
    const result = await orderService.listUserOrders(req.user.id, query);

    res.json({
      success: true,
      data: result.orders,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update order status (kitchen/admin)
 * PATCH /api/orders/:id/status
 */
export async function updateOrderStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const orderId = req.params['id'] as string;
    const data = updateOrderStatusSchema.parse(req.body);
    const order = await orderService.updateOrderStatus(orderId, data, req.user.id);

    res.json({
      success: true,
      message: `Order status updated to ${order.status}`,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Cancel order
 * POST /api/orders/:id/cancel
 */
export async function cancelOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const orderId = req.params['id'] as string;
    const data = cancelOrderSchema.parse(req.body);
    const order = await orderService.cancelOrder(orderId, data.reason, req.user.id);
    
    // Fetch full order to satisfy mobile app's data model
    const fullOrder = await orderService.getOrderById(order.id, req.user.id);

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: fullOrder,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Customer refund request
 * POST /api/orders/:id/refund-request
 */
export async function createRefundRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const orderId = req.params['id'] as string;
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.user.id, tenantId: req.user.tenantId },
      select: { id: true, tenantId: true, userId: true, total: true, orderNumber: true },
    });
    if (!order) throw new NotFoundError('Order not found');

    const existing = await (prisma as any).refundRequest.findFirst({
      where: {
        tenantId: order.tenantId,
        orderId: order.id,
        userId: req.user.id,
        status: { in: ['REQUESTED', 'APPROVED', 'PROCESSING'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) {
      res.json({ success: true, message: 'Refund request already submitted', data: existing });
      return;
    }

    const reason = String(req.body?.reason || 'Customer requested refund from app').trim();
    const request = await (prisma as any).refundRequest.create({
      data: {
        tenantId: order.tenantId,
        orderId: order.id,
        userId: req.user.id,
        amount: Number(order.total || 0),
        reason,
      },
    });

    res.status(201).json({
      success: true,
      message: `Refund request submitted for order #${order.orderNumber}`,
      data: request,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reorder (add previous order items to cart)
 * POST /api/orders/:id/reorder
 */
export async function reorder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const orderId = req.params['id'] as string;
    const result = await orderService.reorder(orderId, req.user.id);

    res.json({
      success: true,
      message: result.skippedItems.length > 0
        ? 'Available items added to cart'
        : 'Items added to cart',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Review an order
 * POST /api/orders/:id/review
 */
export async function reviewOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const orderId = req.params['id'] as string;
    const order = await orderService.getOrderById(orderId, req.user.id);

    // Prepare data for createReview
    const reviewData = {
      restaurantId: order.restaurantId,
      orderId: orderId,
      menuItemId: req.body['menuItemId'] as string | undefined,
      rating: Number(req.body['rating']),
      comment: req.body['comment'] as string | undefined,
      images: (req.body['photos'] || req.body['images'] || []) as string[],
    };

    const review = await reviewService.createReview(req.user.id, reviewData);

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Verify Razorpay payment
 * POST /api/orders/:id/verify-payment
 */
export async function verifyPayment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const orderId = req.params['id'] as string;
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, cashfreeOrderId } = req.body;

    if (cashfreeOrderId) {
      const order = await orderService.verifyCashfreePayment(orderId, req.user.id, cashfreeOrderId);

      res.json({
        success: true,
        message: 'Payment verified successfully',
        data: {
          orderId: order.id,
          status: order.status,
          paymentStatus: order.paymentStatus,
        },
      });
      return;
    }

    if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
      throw new BadRequestError('Missing payment verification details');
    }

    const order = await orderService.verifyPayment(
      orderId,
      req.user.id,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature
    );

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: {
        orderId: order.id,
        status: order.status,
        paymentStatus: order.paymentStatus,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handle incoming Razorpay Webhooks
 * POST /api/orders/webhook/razorpay
 */
export async function razorpayWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    if (!signature) {
      throw new BadRequestError('Missing Razorpay signature header');
    }

    const body = (req as any).rawBody || req.body;
    await orderService.handleRazorpayWebhook(body, signature);

    // Razorpay expects a 200 OK
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    // We send an error so Razorpay might retry
    next(error);
  }
}

/**
 * Handle incoming Cashfree Webhooks
 * POST /api/orders/webhook/cashfree
 */
export async function cashfreeWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const signature = req.headers['x-webhook-signature'] as string;
    const timestamp = req.headers['x-webhook-timestamp'] as string;
    if (!signature || !timestamp) {
      throw new BadRequestError('Missing Cashfree webhook signature headers');
    }

    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    await orderService.handleCashfreeWebhook(rawBody, signature, timestamp, req.body);

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
}
