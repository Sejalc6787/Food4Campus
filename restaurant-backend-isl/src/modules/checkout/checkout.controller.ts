import type { Request, Response, NextFunction } from 'express';
import { checkoutService } from './checkout.service.js';
import { calculateCheckoutSchema, checkoutOrderSchema } from './checkout.dto.js';
import { UnauthorizedError } from '../../shared/errors/app-errors.js';

interface AuthRequest extends Request {
  user?: { id: string; phone: string; role: string; tenantId: string };
}

export async function calculateCheckout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const data = calculateCheckoutSchema.parse(req.body);
    const result = await checkoutService.calculateCheckout(data, req.user.id);

    res.json({
      success: true,
      message: 'Checkout calculated successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function createOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const data = checkoutOrderSchema.parse(req.body);
    const order = await checkoutService.createOrder(req.user.id, data);

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
        razorpayOrderId: (order as any).razorpayOrderId,
        razorpayKeyId: (order as any).razorpayKeyId,
        razorpayAmount: (order as any).razorpayAmount,
        razorpayCurrency: (order as any).razorpayCurrency,
        cashfreeOrderId: (order as any).cashfreeOrderId,
        cashfreePaymentSessionId: (order as any).cashfreePaymentSessionId,
        cashfreeEnvironment: (order as any).cashfreeEnvironment,
      },
    });
  } catch (error) {
    console.error('[CheckoutController] createOrder error:', error);
    next(error);
  }
}

export async function applyCoupon(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const { couponCode, subtotal } = req.body as { couponCode?: string; subtotal?: number };
    if (!couponCode) {
      res.status(400).json({ success: false, message: 'Coupon code is required' });
      return;
    }

    const result = await checkoutService.validateCoupon(couponCode, subtotal ?? 0);

    res.json({
      success: true,
      message: 'Coupon applied successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
