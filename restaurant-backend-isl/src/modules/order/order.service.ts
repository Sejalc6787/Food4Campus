import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import { envConfig } from '../../config/env.js';
import type { CreateOrderDTO, UpdateOrderStatusDTO, ListOrdersDTO } from './order.dto.js';
import { Prisma } from '@prisma/client';
import type { Order, OrderStatus, OrderType, PaymentMethod } from '@prisma/client';
import { cartService } from '../cart/cart.service.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';

import { emailService } from '../../services/email.service.js';
import { adminService } from '../admin/admin.service.js';
import { emitOrderEvent } from '../../shared/realtime/order-events.js';
import {
  resolveLineUnitPrice,
  selectedAddonsFromStoredCustomizations,
} from '../../shared/utils/menu-pricing.js';
import { quoteRestaurantDelivery } from '../../shared/utils/delivery-policy.js';
import { autoAssignDeliveryPartner } from '../../shared/utils/delivery-assignment.js';
import { settleDeliveredOrder } from '../../shared/utils/order-settlement.js';
import { computeRestaurantOpenStatus } from '../../shared/utils/restaurant-hours.js';

/**
 * Order Service
 * Handles order creation, status updates, and order history
 */
export class OrderService extends BaseService {
  private readonly TAX_RATE = 0.05;
  private readonly PACKAGING_FEE = 10;

  constructor() {
    super('OrderService');
  }

  /**
   * Generate unique order number
   */
  private generateOrderNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }

  private generateDeliveryOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private async decrementStockForPaidOrder(
    tx: Prisma.TransactionClient,
    orderId: string
  ): Promise<void> {
    const orderItems = await tx.orderItem.findMany({
      where: { orderId },
      select: { menuItemId: true, name: true, quantity: true },
    });

    const requestedQuantities = new Map<string, { name: string; quantity: number }>();
    for (const item of orderItems) {
      if (!item.menuItemId) continue;
      const existing = requestedQuantities.get(item.menuItemId);
      requestedQuantities.set(item.menuItemId, {
        name: item.name,
        quantity: (existing?.quantity ?? 0) + item.quantity,
      });
    }

    if (requestedQuantities.size === 0) return;

    const menuItems = await tx.menuItem.findMany({
      where: { id: { in: [...requestedQuantities.keys()] } },
      select: { id: true, name: true, isAvailable: true, remainingStock: true },
    });

    for (const [menuItemId, requested] of requestedQuantities) {
      const menuItem = menuItems.find(item => item.id === menuItemId);
      if (!menuItem || menuItem.remainingStock == null) continue;

      if (!menuItem.isAvailable || menuItem.remainingStock < requested.quantity) {
        throw new BadRequestError(
          `${menuItem.name || requested.name} has only ${Math.max(menuItem.remainingStock, 0)} plate(s) left`
        );
      }

      const stockUpdate = await tx.menuItem.updateMany({
        where: {
          id: menuItemId,
          remainingStock: { gte: requested.quantity },
        },
        data: {
          remainingStock: { decrement: requested.quantity },
        },
      });

      if (stockUpdate.count === 0) {
        throw new BadRequestError(
          `${menuItem.name || requested.name} does not have enough stock left`
        );
      }

      await tx.menuItem.updateMany({
        where: {
          id: menuItemId,
          remainingStock: { lte: 0 },
        },
        data: { isAvailable: false },
      });
    }
  }

  /**
   * Create order from cart (checkout)
   */
  async createOrder(
    userId: string,
    data: CreateOrderDTO
  ): Promise<Order & { razorpayKeyId?: string }> {
    // Get user's cart with items
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            menuItem: {
              include: {
                restaurant: true,
                customizations: {
                  include: { options: true },
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestError('Cart is empty');
    }

    // Get restaurant from first item
    const firstItem = cart.items[0];
    if (!firstItem) {
      throw new BadRequestError('Cart is empty');
    }
    const restaurant = firstItem.menuItem.restaurant;

    // Validate restaurant is open (manual toggle + opening/closing hours)
    const openStatus = computeRestaurantOpenStatus(restaurant);
    if (!openStatus.isOpenNow) {
      throw new BadRequestError(
        openStatus.closingTime && openStatus.openingTime
          ? `Restaurant is currently closed. Opens at ${openStatus.openingTime}`
          : 'Restaurant is currently closed'
      );
    }

    // Validate delivery address for delivery orders
    if (data.orderType === 'DELIVERY' && !data.addressId) {
      throw new BadRequestError('Delivery address is required');
    }

    // Validate address belongs to user
    const address = data.addressId
      ? await prisma.address.findFirst({
          where: {
            id: data.addressId,
            userId,
          },
        })
      : null;

    if (data.addressId) {
      if (!address) {
        throw new NotFoundError('Address not found');
      }
    }

    // Check item availability
    for (const item of cart.items) {
      if (!item.menuItem.isAvailable) {
        throw new BadRequestError(`${item.menuItem.name} is no longer available`);
      }
      if (item.menuItem.remainingStock != null && item.menuItem.remainingStock < item.quantity) {
        throw new BadRequestError(
          `${item.menuItem.name} has only ${item.menuItem.remainingStock} plate(s) left`
        );
      }
    }

    // Calculate pricing
    const subtotal = cart.items.reduce((sum, item) => {
      const price = resolveLineUnitPrice(
        item.menuItem,
        selectedAddonsFromStoredCustomizations(item.customizations, item.menuItem)
      );
      return sum + price * item.quantity;
    }, 0);

    // Check minimum order amount
    if (restaurant.minOrderAmount && subtotal < restaurant.minOrderAmount) {
      throw new BadRequestError(`Minimum order amount is ₹${restaurant.minOrderAmount}`);
    }

    // Calculate delivery fee
    let deliveryFee = 0;
    if (data.orderType === 'DELIVERY') {
      const customerLocation =
        address?.latitude != null && address.longitude != null
          ? { latitude: address.latitude, longitude: address.longitude }
          : null;
      if (!customerLocation || restaurant.latitude == null || restaurant.longitude == null) {
        throw new BadRequestError('Select a map location for delivery; restaurant and delivery address must have a saved location');
      }
      const customer = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true } });
      const deliveryQuote = await quoteRestaurantDelivery(
        restaurant.tenantId,
        restaurant,
        customerLocation,
        customer?.phone
      );

      if (!deliveryQuote.isDeliverable) {
        throw new BadRequestError(
          deliveryQuote.reason ?? 'Delivery is not available at the selected address'
        );
      }

      deliveryFee = deliveryQuote.deliveryFee;
      if (restaurant.freeDeliveryAbove && subtotal >= restaurant.freeDeliveryAbove) {
        deliveryFee = 0;
      }
    }

    // Apply coupon if provided
    let discount = 0;
    let couponId: string | null = null;
    let couponCode: string | null = null;

    if (data.couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: data.couponCode.toUpperCase(),
          isActive: true,
          validFrom: { lte: new Date() },
          OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
        },
      });

      if (!coupon) {
        throw new BadRequestError('Invalid or expired coupon');
      }

      if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
        throw new BadRequestError(
          `Minimum order of ₹${coupon.minOrderAmount} required for this coupon`
        );
      }

      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        throw new BadRequestError('Coupon has reached its usage limit');
      }

      // Calculate discount
      if (coupon.type === 'PERCENTAGE') {
        discount = (subtotal * coupon.value) / 100;
        if (coupon.maxDiscount) {
          discount = Math.min(discount, coupon.maxDiscount);
        }
      } else {
        discount = Math.min(coupon.value, subtotal);
      }

      couponId = coupon.id;
      couponCode = coupon.code;

      // Increment coupon usage
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    // Calculate tax and total
    const taxableAmount = subtotal - discount;
    const taxAmount = Math.round(taxableAmount * this.TAX_RATE * 100) / 100;
    const packagingFee = this.PACKAGING_FEE;
    const total =
      Math.round((subtotal - discount + deliveryFee + taxAmount + packagingFee) * 100) / 100;

    const isOnlinePayment =
      !!data.paymentMethod && ['CARD', 'UPI', 'WALLET', 'NET_BANKING'].includes(data.paymentMethod);

    // Create order with items in a transaction
    const order = await prisma.$transaction(async tx => {
      // Create order with explicit type casting
      const orderData: Prisma.OrderUncheckedCreateInput = {
        orderNumber: this.generateOrderNumber(),
        userId,
        restaurantId: restaurant.id,
        tenantId: restaurant.tenantId,
        addressId: data.addressId ?? null,
        orderType: data.orderType as OrderType,
        status: 'PENDING',
        subtotal,
        taxAmount,
        deliveryFee,
        packagingFee,
        discount,
        total,
        paymentStatus: 'PENDING',
        paymentMethod: data.paymentMethod ? (data.paymentMethod as PaymentMethod) : null,
        couponId,
        couponCode,
        specialInstructions: data.specialInstructions ?? null,
        prepTimeMinutes: restaurant.prepTimeMinutes,
        deliveryOtp: data.orderType === 'DELIVERY' ? this.generateDeliveryOtp() : null,
      };

      const newOrder = await tx.order.create({
        data: orderData as any,
      });

      // Create order items with explicit typing for customizations
      const orderItems: Prisma.OrderItemCreateManyInput[] = cart.items.map(item => {
        const unitPrice = resolveLineUnitPrice(
          item.menuItem,
          selectedAddonsFromStoredCustomizations(item.customizations, item.menuItem)
        );
        return {
          orderId: newOrder.id,
          menuItemId: item.menuItemId,
          name: item.menuItem.name,
          quantity: item.quantity,
          unitPrice,
          totalPrice: unitPrice * item.quantity,
          customizations: item.customizations ?? Prisma.JsonNull,
          specialInstructions: item.specialInstructions,
        };
      });

      await tx.orderItem.createMany({
        data: orderItems,
      });

      // Add initial status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          status: 'PENDING',
          note: 'Order placed',
          createdBy: userId,
        },
      });

      // Clear cart
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return newOrder;
    });

    this.logInfo('Order created', { orderId: order.id, orderNumber: order.orderNumber });
    emitOrderEvent('order.created', order, {
      actor: { id: userId, role: 'CUSTOMER', source: 'customer_app' },
      note: 'Order placed',
    });

    // Notify admins of new order
    adminService
      .notifyAdmins({
        title: 'New Order Received 🛒',
        body: `Order #${order.orderNumber} placed by user. Total: ₹${order.total}`,
        payload: { orderId: order.id, type: 'NEW_ORDER' },
      })
      .catch(err => this.logWarn('Failed to notify admins', err));

    // Initialize Razorpay order if online payment
    if (isOnlinePayment) {
      try {
        if (!envConfig.RAZORPAY_KEY_ID || !envConfig.RAZORPAY_KEY_SECRET) {
          throw new Error('Razorpay keys are not configured in the environment');
        }

        const razorpay = new Razorpay({
          key_id: envConfig.RAZORPAY_KEY_ID,
          key_secret: envConfig.RAZORPAY_KEY_SECRET,
        });

        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(order.total * 100), // amount in paise
          currency: 'INR',
          receipt: order.orderNumber,
        });

        await prisma.order.update({
          where: { id: order.id },
          data: { razorpayOrderId: rzpOrder.id },
        });

        return {
          ...order,
          razorpayOrderId: rzpOrder.id,
          razorpayKeyId: envConfig.RAZORPAY_KEY_ID as string,
        };
      } catch (error) {
        this.logError('Failed to create Razorpay order', error);
        throw new BadRequestError('Failed to initialize payment gateway');
      }
    }

    return order;
  }

  /**
   * Get order by ID
   */
  async getOrderById(orderId: string, userId?: string): Promise<any> {
    const where: Prisma.OrderWhereUniqueInput = { id: orderId };

    const [order, review] = await Promise.all([
      prisma.order.findUnique({
        where,
        include: {
          items: {
            include: {
              menuItem: {
                select: { id: true, name: true, imageUrl: true },
              },
            },
          },
          restaurant: {
            select: {
              id: true,
              name: true,
              phone: true,
              addressLine1: true,
              city: true,
              latitude: true,
              longitude: true,
            },
          },
          address: true,
          statusHistory: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.review.findFirst({
        where: { orderId, isVisible: true },
        select: { id: true },
      }),
    ]);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // If userId provided, verify ownership
    if (userId && order.userId !== userId) {
      throw new NotFoundError('Order not found');
    }

    return {
      ...order,
      isReviewed: !!review,
    };
  }

  /**
   * Get order by order number
   */
  async getOrderByNumber(orderNumber: string): Promise<Order> {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        restaurant: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return order;
  }

  /**
   * List orders for a user
   */
  async listUserOrders(
    userId: string,
    query: ListOrdersDTO
  ): Promise<{
    orders: any[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, status, fromDate, toDate } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { userId };

    if (status) {
      where.status = status;
    }

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) {
        where.createdAt.gte = fromDate;
      }
      if (toDate) {
        where.createdAt.lte = toDate;
      }
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          restaurant: {
            select: { id: true, name: true, logoUrl: true },
          },
          items: {
            take: 3,
            select: { name: true, quantity: true },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    const orderIds = orders.map(o => o.id);
    const userReviews = orderIds.length
      ? await prisma.review.findMany({
          where: { userId, orderId: { in: orderIds } },
          select: { orderId: true },
        })
      : [];

    const reviewedOrderIds = new Set(userReviews.map(r => r.orderId));

    return {
      orders: orders.map(o => ({
        ...o,
        isReviewed: reviewedOrderIds.has(o.id),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * List orders for a restaurant (kitchen/admin)
   */
  async listRestaurantOrders(
    restaurantId: string,
    query: ListOrdersDTO
  ): Promise<{
    orders: Order[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, status, fromDate, toDate } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { restaurantId };

    if (status) {
      where.status = status;
    }

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) {
        where.createdAt.gte = fromDate;
      }
      if (toDate) {
        where.createdAt.lte = toDate;
      }
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, phone: true },
          },
          items: true,
          address: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update order status
   */
  async updateOrderStatus(
    orderId: string,
    data: UpdateOrderStatusDTO,
    updatedBy: string
  ): Promise<Order> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Validate status transition
    const validTransitions: Record<string, OrderStatus[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY', 'CANCELLED'],
      READY: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'], // DELIVERED for pickup
      OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
      DELIVERED: ['REFUNDED'],
      CANCELLED: ['REFUNDED'],
      REFUNDED: [],
    };

    const currentStatus = order.status as string;
    const allowedNextStatuses = validTransitions[currentStatus] || [];

    if (!allowedNextStatuses.includes(data.status as OrderStatus)) {
      throw new BadRequestError(
        `Cannot change order status from ${order.status} to ${data.status}`
      );
    }

    // Update timestamps based on status
    const timestamps: Partial<{
      confirmedAt: Date;
      preparingAt: Date;
      readyAt: Date;
      deliveredAt: Date;
      cancelledAt: Date;
    }> = {};

    const now = new Date();
    switch (data.status) {
      case 'CONFIRMED':
        timestamps.confirmedAt = now;
        break;
      case 'PREPARING':
        timestamps.preparingAt = now;
        break;
      case 'READY':
        timestamps.readyAt = now;
        break;
      case 'DELIVERED':
        timestamps.deliveredAt = now;
        break;
      case 'CANCELLED':
        timestamps.cancelledAt = now;
        break;
    }

    // Update order and add status history
    const updatedOrder = await prisma.$transaction(async tx => {
      if (data.status === 'CONFIRMED' && order.paymentStatus !== 'PAID') {
        await this.decrementStockForPaidOrder(tx, orderId);
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: data.status as OrderStatus,
          ...timestamps,
        },
        include: {
          items: true,
          restaurant: {
            select: { id: true, name: true, phone: true },
          },
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: data.status as OrderStatus,
          note: data.note ?? null,
          createdBy: updatedBy,
        },
      });

      return updated;
    });

    this.logInfo('Order status updated', {
      orderId,
      oldStatus: order.status,
      newStatus: data.status,
    });

    const eventTypeByStatus: Partial<Record<OrderStatus, Parameters<typeof emitOrderEvent>[0]>> = {
      CONFIRMED: 'order.accepted',
      PREPARING: 'order.preparing',
      READY: 'order.ready',
      OUT_FOR_DELIVERY: 'order.out_for_delivery',
      DELIVERED: 'order.delivered',
      CANCELLED: 'order.cancelled',
      REFUNDED: 'order.refunded',
    };
    emitOrderEvent(eventTypeByStatus[data.status as OrderStatus] ?? 'order.updated', updatedOrder, {
      actor: { id: updatedBy, source: 'backend' },
      note: data.note ?? null,
      previousStatus: order.status,
    });

    const assignedOrder =
      data.status === 'CONFIRMED' ? await autoAssignDeliveryPartner(orderId) : null;
    if (updatedOrder.status === 'DELIVERED') {
      await settleDeliveredOrder(updatedOrder.id);
    }

    // Send Emails if status changed to specific states
    try {
      if (updatedOrder.status === 'DELIVERED') {
        // Optionally send delivery email, but let's stick to receipt on payment currently
      }
      if (updatedOrder.status === 'CANCELLED') {
        const user = await prisma.user.findUnique({ where: { id: updatedOrder.userId } });
        if (user?.email) {
          await emailService.sendOrderCancelled(
            user.email,
            user.name || 'Customer',
            updatedOrder.orderNumber,
            updatedOrder.cancellationReason || 'Cancelled by restaurant'
          );
        }
      }
    } catch (e) {
      this.logWarn(`Failed sending email on status update`, {
        error: e instanceof Error ? e.message : String(e),
      });
    }

    return assignedOrder ?? updatedOrder;
  }

  /**
   * Cancel order
   */
  async cancelOrder(orderId: string, reason: string, userId: string): Promise<Order> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    // Only allow cancellation for pending or confirmed orders
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestError('Order cannot be cancelled at this stage');
    }

    // Verify ownership for customer cancellation
    if (order.userId !== userId) {
      throw new BadRequestError('You can only cancel your own orders');
    }

    const cancelledOrder = await prisma.$transaction(async tx => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason,
          cancelledAt: new Date(),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'CANCELLED',
          note: reason,
          createdBy: userId,
        },
      });

      // Restore coupon usage if any
      if (order.couponId) {
        await tx.coupon.update({
          where: { id: order.couponId },
          data: { usageCount: { decrement: 1 } },
        });
      }

      return updated;
    });

    this.logInfo('Order cancelled', { orderId, reason });

    emitOrderEvent('order.cancelled', cancelledOrder, {
      actor: { id: userId, role: 'CUSTOMER', source: 'customer_app' },
      note: reason,
      previousStatus: order.status,
    });

    // Send Cancellation Email
    try {
      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      if (user?.email) {
        await emailService.sendOrderCancelled(
          user.email,
          user.name || 'Customer',
          cancelledOrder.orderNumber,
          reason
        );
      }
    } catch (e) {
      this.logWarn(`Failed sending cancellation email`, {
        error: e instanceof Error ? e.message : String(e),
      });
    }

    return cancelledOrder;
  }

  /**
   * Get active orders for kitchen display
   */
  async getKitchenOrders(restaurantId: string): Promise<Order[]> {
    return prisma.order.findMany({
      where: {
        restaurantId,
        status: { in: ['CONFIRMED', 'PREPARING', 'READY'] },
      },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: { name: true, phone: true },
        },
        items: {
          include: {
            menuItem: {
              select: { name: true, imageUrl: true },
            },
          },
        },
        address: true,
      },
    });
  }

  /**
   * Get order statistics for a restaurant
   */
  async getOrderStats(
    restaurantId: string,
    date?: Date
  ): Promise<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    avgOrderValue: number;
  }> {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    const where: Prisma.OrderWhereInput = {
      restaurantId,
      createdAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    const [totalOrders, pendingOrders, completedOrders, cancelledOrders, revenueData] =
      await Promise.all([
        prisma.order.count({ where }),
        prisma.order.count({
          where: {
            ...where,
            status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] },
          },
        }),
        prisma.order.count({ where: { ...where, status: 'DELIVERED' } }),
        prisma.order.count({ where: { ...where, status: 'CANCELLED' } }),
        prisma.order.aggregate({
          where: { ...where, status: 'DELIVERED' },
          _sum: { total: true },
          _avg: { total: true },
        }),
      ]);

    return {
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue: revenueData._sum.total ?? 0,
      avgOrderValue: revenueData._avg.total ?? 0,
    };
  }

  /**
   * Reorder (add previous order items to cart)
   */
  async reorder(
    orderId: string,
    userId: string
  ): Promise<{
    addedItems: number;
    skippedItems: Array<{ name: string; reason: string }>;
    cart: Awaited<ReturnType<typeof cartService.getCart>>;
  }> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.userId !== userId) {
      throw new BadRequestError('You can only reorder your own orders');
    }

    // Get or create cart
    const cart = await cartService.getOrCreateCart(userId);
    const skippedItems: Array<{ name: string; reason: string }> = [];
    let addedItems = 0;

    // Clear existing cart items and copy items from order to cart in a transaction
    await prisma.$transaction(async tx => {
      // Clear existing cart items
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      // Add items from order to cart
      // We check if menu items still exist and are available
      for (const item of order.items) {
        if (!item.menuItemId) continue; // Item likely deleted from system

        const menuItem = await tx.menuItem.findUnique({
          where: { id: item.menuItemId },
        });

        if (!menuItem) {
          skippedItems.push({ name: item.name, reason: 'Item no longer exists' });
          continue;
        }

        if (!menuItem.isAvailable) {
          skippedItems.push({ name: item.name, reason: 'Item is currently unavailable' });
          continue;
        }

        const availableStock = menuItem.remainingStock;
        const quantity =
          availableStock == null ? item.quantity : Math.min(item.quantity, availableStock);
        if (quantity <= 0) {
          skippedItems.push({ name: item.name, reason: 'Item is out of stock' });
          continue;
        }

        if (quantity < item.quantity) {
          skippedItems.push({ name: item.name, reason: `Only ${quantity} available now` });
        }

        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            menuItemId: item.menuItemId,
            quantity,
            customizations: item.customizations ?? Prisma.JsonNull,
            specialInstructions: item.specialInstructions,
          },
        });
        addedItems += quantity;
      }
    });

    if (addedItems === 0) {
      throw new BadRequestError('None of the previous order items are available right now');
    }

    this.logInfo('Reorder successful', { userId, orderId });
    return {
      addedItems,
      skippedItems,
      cart: await cartService.getCart(userId),
    };
  }

  /**
   * Verify Razorpay Payment
   */
  private cashfreeBaseUrl(): string {
    return envConfig.CASHFREE_ENVIRONMENT === 'sandbox'
      ? 'https://sandbox.cashfree.com'
      : 'https://api.cashfree.com';
  }

  private verifyCashfreeWebhookSignature(rawBody: string, signature: string, timestamp: string): void {
    if (!envConfig.CASHFREE_WEBHOOK_SECRET) {
      throw new Error('Cashfree webhook secret is not configured in the environment');
    }

    const expectedSignature = crypto
      .createHmac('sha256', envConfig.CASHFREE_WEBHOOK_SECRET)
      .update(`${timestamp}${rawBody}`)
      .digest('base64');

    const received = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
      throw new BadRequestError('Invalid Cashfree webhook signature');
    }
  }

  private mapCashfreePaymentMethod(value?: unknown): PaymentMethod | undefined {
    const normalized = String(value ?? '').toUpperCase();
    if (normalized.includes('UPI')) return 'UPI';
    if (normalized.includes('CARD')) return 'CARD';
    if (normalized.includes('WALLET')) return 'WALLET';
    if (normalized.includes('NET')) return 'NET_BANKING';
    return undefined;
  }

  private async getCashfreePayments(cashfreeOrderId: string): Promise<Array<{
    cf_payment_id?: string | number;
    payment_status?: string;
    payment_group?: string;
    payment_method?: unknown;
  }>> {
    const response = await fetch(
      `${this.cashfreeBaseUrl()}/pg/orders/${encodeURIComponent(cashfreeOrderId)}/payments`,
      {
        headers: {
          accept: 'application/json',
          'x-api-version': envConfig.CASHFREE_API_VERSION,
          'x-client-id': envConfig.CASHFREE_CLIENT_ID as string,
          'x-client-secret': envConfig.CASHFREE_CLIENT_SECRET as string,
        },
      }
    );

    if (!response.ok) return [];
    return (await response.json().catch(() => [])) as Array<{
      cf_payment_id?: string | number;
      payment_status?: string;
      payment_group?: string;
      payment_method?: unknown;
    }>;
  }

  async verifyCashfreePayment(orderId: string, userId: string, cashfreeOrderId: string): Promise<Order> {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order not found');

    if (order.userId !== userId) {
      throw new NotFoundError('Order not found');
    }

    if (cashfreeOrderId !== order.id && cashfreeOrderId !== order.paymentId) {
      throw new BadRequestError('Invalid Cashfree order ID');
    }

    if (order.paymentStatus === 'PAID') {
      return order;
    }

    if (!envConfig.CASHFREE_CLIENT_ID || !envConfig.CASHFREE_CLIENT_SECRET) {
      throw new Error('Cashfree credentials are not configured in the environment');
    }

    const response = await fetch(
      `${this.cashfreeBaseUrl()}/pg/orders/${encodeURIComponent(cashfreeOrderId)}`,
      {
        headers: {
          accept: 'application/json',
          'x-api-version': envConfig.CASHFREE_API_VERSION,
          'x-client-id': envConfig.CASHFREE_CLIENT_ID,
          'x-client-secret': envConfig.CASHFREE_CLIENT_SECRET,
        },
      }
    );

    const cashfreeOrder = (await response.json().catch(() => ({}))) as {
      order_status?: string;
      payment_session_id?: string;
    };

    if (!response.ok) {
      throw new BadRequestError('Unable to verify Cashfree payment');
    }

    if (String(cashfreeOrder.order_status ?? '').toUpperCase() !== 'PAID') {
      throw new BadRequestError('Cashfree payment is not successful yet');
    }

    const payments = await this.getCashfreePayments(cashfreeOrderId);
    const successPayment = payments.find(
      payment => String(payment.payment_status ?? '').toUpperCase() === 'SUCCESS'
    );
    const paymentMethod =
      this.mapCashfreePaymentMethod(successPayment?.payment_group) ??
      this.mapCashfreePaymentMethod(successPayment?.payment_method);

    const updatedOrder = await prisma.$transaction(async tx => {
      await this.decrementStockForPaidOrder(tx, orderId);

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          paymentId: String(successPayment?.cf_payment_id ?? cashfreeOrderId),
          ...(paymentMethod ? { paymentMethod } : {}),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: updated.status,
          note: 'Payment verified via Cashfree',
        },
      });

      return updated;
    });

    this.logInfo('Cashfree payment verified successfully', {
      orderId,
      cashfreeOrderId,
    });
    emitOrderEvent('order.payment_updated', updatedOrder, {
      actor: { source: 'backend' },
      note: 'Payment verified via Cashfree',
    });
    return updatedOrder;
  }

  async handleCashfreeWebhook(
    rawBody: string,
    signature: string,
    timestamp: string,
    payload: any
  ): Promise<void> {
    this.verifyCashfreeWebhookSignature(rawBody, signature, timestamp);

    const eventType = String(payload?.type ?? payload?.event ?? '').toUpperCase();
    const orderPayload = payload?.data?.order ?? payload?.order ?? {};
    const paymentPayload = payload?.data?.payment ?? payload?.payment ?? {};
    const cashfreeOrderId = String(
      orderPayload?.order_id ?? payload?.order_id ?? paymentPayload?.order_id ?? ''
    ).trim();

    if (!cashfreeOrderId) {
      this.logWarn('Cashfree webhook received without order_id', { eventType });
      return;
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: cashfreeOrderId }, { paymentId: cashfreeOrderId }],
      },
    });

    if (!order) {
      this.logWarn('Cashfree webhook received for unknown order', { cashfreeOrderId, eventType });
      return;
    }

    const orderStatus = String(orderPayload?.order_status ?? '').toUpperCase();
    const paymentStatus = String(paymentPayload?.payment_status ?? '').toUpperCase();
    const isPaid =
      orderStatus === 'PAID' ||
      paymentStatus === 'SUCCESS' ||
      eventType.includes('PAYMENT_SUCCESS');
    const isFailed =
      paymentStatus === 'FAILED' ||
      paymentStatus === 'USER_DROPPED' ||
      eventType.includes('PAYMENT_FAILED') ||
      eventType.includes('USER_DROPPED');

    if (isPaid && order.paymentStatus !== 'PAID') {
      const paymentMethod =
        this.mapCashfreePaymentMethod(paymentPayload?.payment_group) ??
        this.mapCashfreePaymentMethod(paymentPayload?.payment_method);

      const updatedOrder = await prisma.$transaction(async tx => {
        await this.decrementStockForPaidOrder(tx, order.id);

        const updated = await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: 'PAID',
            paymentId: String(paymentPayload?.cf_payment_id ?? cashfreeOrderId),
            ...(paymentMethod ? { paymentMethod } : {}),
          },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            status: updated.status,
            note: 'Payment verified via Cashfree webhook',
          },
        });

        return updated;
      });

      emitOrderEvent('order.payment_updated', updatedOrder, {
        actor: { source: 'backend' },
        note: 'Payment verified via Cashfree webhook',
      });
      return;
    }

    if (isFailed && order.paymentStatus === 'PENDING') {
      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: 'FAILED' },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: updatedOrder.status,
          note: 'Cashfree payment failed or dropped',
        },
      });

      emitOrderEvent('order.payment_updated', updatedOrder, {
        actor: { source: 'backend' },
        note: 'Cashfree payment failed or dropped',
      });
    }
  }

  async verifyPayment(
    orderId: string,
    userId: string,
    razorpayPaymentId: string,
    razorpayOrderId: string,
    razorpaySignature: string
  ): Promise<Order> {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order not found');

    if (order.userId !== userId) {
      throw new NotFoundError('Order not found');
    }

    if (order.razorpayOrderId !== razorpayOrderId) {
      throw new BadRequestError('Invalid order ID in payment verification');
    }

    const secret = envConfig.RAZORPAY_KEY_SECRET;
    if (!secret) {
      throw new Error('Razorpay key secret is not configured in the environment');
    }

    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

    const received = Buffer.from(razorpaySignature ?? '', 'hex');
    const expected = Buffer.from(expectedSignature, 'hex');
    if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
      throw new BadRequestError('Invalid payment signature');
    }

    if (order.paymentStatus === 'PAID') {
      return order;
    }

    // Update order
    const updatedOrder = await prisma.$transaction(async tx => {
      await this.decrementStockForPaidOrder(tx, orderId);

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          paymentId: razorpayPaymentId,
          razorpayPaymentId,
          razorpaySignature,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: updated.status,
          note: 'Payment verified via Razorpay',
        },
      });

      return updated;
    });

    this.logInfo('Payment verified successfully', { orderId, paymentId: razorpayPaymentId });
    emitOrderEvent('order.payment_updated', updatedOrder, {
      actor: { source: 'backend' },
      note: 'Payment verified via Razorpay',
    });
    return updatedOrder;
  }

  /**
   * Handle Razorpay Webhook
   */
  async handleRazorpayWebhook(body: any, signature: string): Promise<void> {
    const secret = envConfig.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      throw new Error('Razorpay webhook secret is not configured in the environment');
    }

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(typeof body === 'string' ? body : JSON.stringify(body))
      .digest('hex');

    const received = Buffer.from(signature ?? '', 'hex');
    const expected = Buffer.from(expectedSignature, 'hex');
    if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
      throw new BadRequestError('Invalid webhook signature');
    }

    // Process event
    const event = body.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = body.payload.payment?.entity;
      const orderEntity = body.payload.order?.entity;

      const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
      const razorpayPaymentId = paymentEntity?.id;

      if (!razorpayOrderId) return; // Cannot map to our order

      const order = await prisma.order.findFirst({
        where: { razorpayOrderId },
      });

      if (!order) {
        this.logWarn('Webhook received for unknown Razorpay Order ID', { razorpayOrderId });
        return;
      }

      // Update status if it's currently PENDING and payment wasn't already verified
      if (order.status === 'PENDING' && order.paymentStatus !== 'PAID') {
        await prisma.$transaction(async tx => {
          await this.decrementStockForPaidOrder(tx, order.id);

          await tx.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'PAID',
              paymentId: razorpayPaymentId,
              razorpayPaymentId,
            },
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: order.status,
              note: 'Payment verified via Razorpay Webhook',
            },
          });
        });

        this.logInfo('Order payment status marked PAID via Webhook', { orderId: order.id });

        emitOrderEvent(
          'order.payment_updated',
          { ...order, paymentStatus: 'PAID' },
          {
            actor: { source: 'backend' },
            note: 'Payment verified via Razorpay Webhook',
          }
        );

        try {
          const user = await prisma.user.findUnique({ where: { id: order.userId } });
          if (user?.email) {
            await emailService.sendOrderReceipt(
              user.email,
              user.name || 'Customer',
              order.orderNumber,
              order.total
            );
          }
        } catch (e) {
          this.logWarn('Failed sending receipt after Razorpay webhook', {
            error: e instanceof Error ? e.message : String(e),
          });
        }
      }
    }
  }
}

export const orderService = new OrderService();
