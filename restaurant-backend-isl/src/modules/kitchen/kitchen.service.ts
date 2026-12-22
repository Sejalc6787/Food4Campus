import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import { emitOrderEvent } from '../../shared/realtime/order-events.js';
import type { 
  ListKitchenOrdersDTO, 
  AcceptOrderDTO,
  StartPreparingDTO,
  MarkReadyDTO,
} from './kitchen.dto.js';
import { Prisma } from '@prisma/client';
import type { Order, OrderStatus } from '@prisma/client';
import { autoAssignDeliveryPartner } from '../../shared/utils/delivery-assignment.js';

/**
 * Kitchen Service
 * Handles kitchen panel operations - order queue, status updates, prep time
 */
export class KitchenService extends BaseService {
  constructor() {
    super('KitchenService');
  }

  private async decrementStockForAcceptedOrder(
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
          `${menuItem?.name || requested.name} has only ${Math.max(menuItem?.remainingStock ?? 0, 0)} plate(s) left`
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
        throw new BadRequestError(`${menuItem.name || requested.name} does not have enough stock left`);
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

  private getTimeRemainingMinutes(order: {
    estimatedDeliveryAt: Date | null;
    prepTimeMinutes: number | null;
    createdAt: Date;
  }) {
    const targetTime =
      order.estimatedDeliveryAt ??
      (order.prepTimeMinutes
        ? new Date(order.createdAt.getTime() + order.prepTimeMinutes * 60 * 1000)
        : null);

    if (!targetTime) {
      return null;
    }

    const remainingMs = targetTime.getTime() - Date.now();
    return Math.max(0, Math.ceil(remainingMs / 60000));
  }

  private mapKitchenOrder(order: any) {
    const totalQuantity = order.items.reduce(
      (sum: number, item: { quantity: number }) => sum + item.quantity,
      0,
    );

    return {
      id: order.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      orderType: order.orderType,
      items: order.items.map((item: any) => ({
        id: item.id,
        menuItemId: item.menuItemId,
        name: item.name,
        quantity: item.quantity,
        price: item.unitPrice,
        notes: item.specialInstructions,
        customizations: Array.isArray(item.customizations) ? item.customizations : [],
      })),
      customerName: order.user?.name ?? 'Walk-in Customer',
      customerPhone: order.user?.phone ?? null,
      total: order.total,
      totalQuantity,
      specialInstructions: order.specialInstructions,
      estimatedPrepTime: order.prepTimeMinutes,
      timeRemainingMinutes: this.getTimeRemainingMinutes(order),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      acceptedAt: order.confirmedAt,
      preparedAt: order.readyAt,
      deliveryPartnerName: order.deliveryPartnerName,
      deliveryPartnerPhone: order.deliveryPartnerPhone,
      address: order.address
        ? {
            line1: order.address.addressLine1,
            line2: order.address.addressLine2,
            city: order.address.city,
            pincode: order.address.pincode,
          }
        : null,
    };
  }

  /**
   * Get live kitchen orders for a restaurant
   */
  async getKitchenOrders(
    restaurantId: string,
    query: ListKitchenOrdersDTO
  ): Promise<any[]> {
    const { status, limit } = query;

    // Kitchen typically sees active orders (not delivered/cancelled)
    const activeStatuses: OrderStatus[] = status 
      ? [status]
      : ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'];

    const orders = await prisma.order.findMany({
      where: {
        restaurantId,
        status: { in: activeStatuses },
      },
      include: {
        items: {
          include: {
            menuItem: {
              select: { id: true, name: true, imageUrl: true },
            },
          },
        },
        user: {
          select: { id: true, name: true, phone: true },
        },
        address: true,
      },
      orderBy: [
        { createdAt: 'asc' }, // Oldest first (FIFO queue)
      ],
      take: limit,
    });

    return orders.map((order) => this.mapKitchenOrder(order));
  }

  async getKitchenOrderDetail(orderId: string, restaurantId: string) {
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        restaurantId,
      },
      include: {
        items: {
          include: {
            menuItem: {
              select: { id: true, name: true, imageUrl: true },
            },
          },
        },
        user: {
          select: { id: true, name: true, phone: true },
        },
        address: true,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return {
      ...this.mapKitchenOrder(order),
      statusHistory: order.statusHistory.map((entry) => ({
        id: entry.id,
        status: entry.status,
        note: entry.note,
        createdAt: entry.createdAt,
      })),
    };
  }

  /**
   * Get order counts by status for dashboard
   */
  async getOrderCounts(restaurantId: string): Promise<Record<string, number>> {
    const counts = await prisma.order.groupBy({
      by: ['status'],
      where: {
        restaurantId,
        status: {
          in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'],
        },
      },
      _count: { id: true },
    });

    const result: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PREPARING: 0,
      READY: 0,
      OUT_FOR_DELIVERY: 0,
      total: 0,
    };

    for (const count of counts) {
      const status = count.status;
      if (status && status in result) {
        result[status] = count._count.id;
        const currentTotal = result['total'] ?? 0;
        result['total'] = currentTotal + count._count.id;
      }
    }

    return result;
  }

  /**
   * Accept an incoming order
   */
  async acceptOrder(
    orderId: string,
    restaurantId: string,
    userId: string,
    data: AcceptOrderDTO
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    if (order.status !== 'PENDING') {
      throw new BadRequestError('Order is not pending');
    }

    // Calculate estimated delivery time
    const prepTime = data.prepTimeMinutes ?? 30; // Default to 30 mins if undefined
    
    // Add delivery time for delivery orders (estimate 20 mins for delivery)
    const estimatedDeliveryAt = order.orderType === 'DELIVERY'
      ? new Date(Date.now() + (prepTime + 20) * 60 * 1000)
      : new Date(Date.now() + prepTime * 60 * 1000);

    const updated = await prisma.$transaction(async (tx) => {
      if (order.paymentStatus !== 'PAID') {
        await this.decrementStockForAcceptedOrder(tx, orderId);
      }

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CONFIRMED',
          prepTimeMinutes: prepTime ?? null,
          estimatedDeliveryAt,
          confirmedAt: new Date(),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'CONFIRMED',
          note: `Order accepted. Estimated prep time: ${prepTime} minutes`,
          createdBy: userId,
        },
      });

      return updatedOrder;
    });

    this.logInfo('Order accepted', { orderId, prepTime });
    emitOrderEvent('order.accepted', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: `Order accepted. Estimated prep time: ${prepTime} minutes`,
      previousStatus: order.status,
    });

    const assignedOrder = await autoAssignDeliveryPartner(orderId);
    return assignedOrder ?? updated;
  }

  /**
   * Start preparing an order
   */
  async startPreparing(
    orderId: string,
    restaurantId: string,
    userId: string,
    data?: StartPreparingDTO
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    if (order.status !== 'CONFIRMED') {
      throw new BadRequestError('Order must be confirmed before preparing');
    }

    // Build update data
    const orderUpdateData: Prisma.OrderUncheckedUpdateInput = {
      status: 'PREPARING',
      preparingAt: new Date(),
    };

    // Update prep time if provided
    if (data?.prepTimeMinutes) {
      const estimatedDeliveryAt = order.orderType === 'DELIVERY'
        ? new Date(Date.now() + (data.prepTimeMinutes + 20) * 60 * 1000)
        : new Date(Date.now() + data.prepTimeMinutes * 60 * 1000);
      orderUpdateData.prepTimeMinutes = data.prepTimeMinutes;
      orderUpdateData.estimatedDeliveryAt = estimatedDeliveryAt;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: orderUpdateData,
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'PREPARING',
          note: 'Order preparation started',
          createdBy: userId,
        },
      });

      return updatedOrder;
    });

    this.logInfo('Order preparation started', { orderId });
    emitOrderEvent('order.preparing', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: 'Order preparation started',
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Mark order as ready for pickup/delivery
   */
  async markReady(
    orderId: string,
    restaurantId: string,
    userId: string,
    data?: MarkReadyDTO
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    if (order.status !== 'PREPARING') {
      throw new BadRequestError('Order must be preparing before marking ready');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'READY',
          readyAt: new Date(),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'READY',
          note: data?.note ?? 'Order is ready',
          createdBy: userId,
        },
      });

      return updatedOrder;
    });

    this.logInfo('Order marked ready', { orderId });
    emitOrderEvent('order.ready', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: data?.note ?? 'Order is ready',
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Mark order as out for delivery
   */
  async markOutForDelivery(
    orderId: string,
    restaurantId: string,
    userId: string,
    deliveryPartnerInfo?: { name: string; phone: string }
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    if (order.status !== 'READY') {
      throw new BadRequestError('Order must be ready before dispatching');
    }

    if (order.orderType !== 'DELIVERY') {
      throw new BadRequestError('Only delivery orders can be marked as out for delivery');
    }

    // Build update data with proper typing
    const orderUpdateData: Prisma.OrderUncheckedUpdateInput = {
      status: 'OUT_FOR_DELIVERY',
    };

    if (deliveryPartnerInfo) {
      orderUpdateData.deliveryPartnerName = deliveryPartnerInfo.name;
      orderUpdateData.deliveryPartnerPhone = deliveryPartnerInfo.phone;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: orderUpdateData,
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'OUT_FOR_DELIVERY',
          note: deliveryPartnerInfo 
            ? `Out for delivery with ${deliveryPartnerInfo.name}` 
            : 'Out for delivery',
          createdBy: userId,
        },
      });

      return updatedOrder;
    });

    this.logInfo('Order out for delivery', { orderId });
    emitOrderEvent('order.out_for_delivery', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: deliveryPartnerInfo
        ? `Out for delivery with ${deliveryPartnerInfo.name}`
        : 'Out for delivery',
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Mark order as delivered (for pickup orders, this is when customer picks up)
   */
  async markDelivered(
    orderId: string,
    restaurantId: string,
    userId: string
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    const validPreviousStatuses: OrderStatus[] = ['READY', 'OUT_FOR_DELIVERY'];
    if (!validPreviousStatuses.includes(order.status)) {
      throw new BadRequestError('Order must be ready or out for delivery');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'DELIVERED',
          deliveredAt: new Date(),
          paymentStatus: 'PAID', // Assuming payment is collected on delivery
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'DELIVERED',
          note: 'Order delivered successfully',
          createdBy: userId,
        },
      });

      return updatedOrder;
    });

    this.logInfo('Order delivered', { orderId });
    emitOrderEvent('order.delivered', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: 'Order delivered successfully',
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Cancel/reject order from kitchen
   */
  async cancelOrder(
    orderId: string,
    restaurantId: string,
    userId: string,
    reason: string
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    // Can only cancel if not already delivered
    const nonCancellableStatuses: OrderStatus[] = ['DELIVERED', 'CANCELLED', 'REFUNDED'];
    if (nonCancellableStatuses.includes(order.status)) {
      throw new BadRequestError('This order cannot be cancelled');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: 'CANCELLED',
          note: `Cancelled by restaurant: ${reason}`,
          createdBy: userId,
        },
      });

      // If payment was already made, initiate refund
      if (order.paymentStatus === 'PAID') {
        await tx.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'REFUNDED',
            status: 'REFUNDED',
          },
        });
      }

      return updatedOrder;
    });

    this.logInfo('Order cancelled by kitchen', { orderId, reason });
    emitOrderEvent(updated.status === 'REFUNDED' ? 'order.refunded' : 'order.cancelled', updated, {
      actor: { id: userId, role: 'KITCHEN_STAFF', source: 'kitchen_panel' },
      note: `Cancelled by restaurant: ${reason}`,
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Update estimated prep time
   */
  async updatePrepTime(
    orderId: string,
    restaurantId: string,
    prepTimeMinutes: number,
    reason?: string
  ): Promise<Order> {
    const order = await this.getOrderForKitchen(orderId, restaurantId);

    const activeStatuses: OrderStatus[] = ['CONFIRMED', 'PREPARING'];
    if (!activeStatuses.includes(order.status)) {
      throw new BadRequestError('Can only update prep time for active orders');
    }

    const estimatedDeliveryAt = order.orderType === 'DELIVERY'
      ? new Date(Date.now() + (prepTimeMinutes + 20) * 60 * 1000)
      : new Date(Date.now() + prepTimeMinutes * 60 * 1000);

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        prepTimeMinutes,
        estimatedDeliveryAt,
      },
    });

    const note = reason
      ? `Prep time updated to ${prepTimeMinutes} minutes: ${reason}`
      : `Prep time updated to ${prepTimeMinutes} minutes`;

    this.logInfo('Prep time updated', { orderId, prepTimeMinutes, reason });
    emitOrderEvent('order.updated', updated, {
      actor: { source: 'kitchen_panel' },
      note,
      previousStatus: order.status,
    });
    return updated;
  }

  /**
   * Get today's order statistics
   */
  async getTodayStats(restaurantId: string): Promise<{
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    averagePrepTime: number;
  }> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [stats, avgPrepTime] = await Promise.all([
      prisma.order.groupBy({
        by: ['status'],
        where: {
          restaurantId,
          createdAt: { gte: startOfDay },
        },
        _count: { id: true },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: {
          restaurantId,
          status: 'DELIVERED',
          createdAt: { gte: startOfDay },
          prepTimeMinutes: { not: null },
        },
        _avg: { prepTimeMinutes: true },
      }),
    ]);

    let totalOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    let totalRevenue = 0;

    for (const stat of stats) {
      totalOrders += stat._count.id;
      if (stat.status === 'DELIVERED') {
        completedOrders = stat._count.id;
        totalRevenue = stat._sum.total ?? 0;
      } else if (stat.status === 'CANCELLED' || stat.status === 'REFUNDED') {
        cancelledOrders += stat._count.id;
      }
    }

    return {
      totalOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      averagePrepTime: avgPrepTime._avg.prepTimeMinutes ?? 0,
    };
  }

  /**
   * Helper: Get order and validate it belongs to the restaurant
   */
  private async getOrderForKitchen(orderId: string, restaurantId: string): Promise<Order> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.restaurantId !== restaurantId) {
      throw new ForbiddenError('Order does not belong to your restaurant');
    }

    return order;
  }
}

export const kitchenService = new KitchenService();
