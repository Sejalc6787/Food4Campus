import type { Order, OrderStatus, PaymentStatus } from '@prisma/client';
import { getIO } from '../../socket.js';
import { log } from '../utils/logger.js';
import { orderRooms } from './order-rooms.js';

export type OrderEventType =
  | 'order.created'
  | 'order.updated'
  | 'order.accepted'
  | 'order.confirmed'
  | 'order.preparing'
  | 'order.ready'
  | 'order.assigned'
  | 'order.assignment_cleared'
  | 'order.assignment_rejected'
  | 'order.picked_up'
  | 'order.out_for_delivery'
  | 'order.delivered'
  | 'order.cancelled'
  | 'order.refunded'
  | 'order.payment_updated';

type OrderEventActor = {
  id?: string | null;
  role?: string | null;
  source?: 'customer_app' | 'delivery_app' | 'admin_panel' | 'kitchen_panel' | 'backend';
};

type OrderEventInput = Pick<
  Order,
  | 'id'
  | 'orderNumber'
  | 'tenantId'
  | 'userId'
  | 'restaurantId'
  | 'status'
  | 'paymentStatus'
  | 'total'
  | 'orderType'
  | 'deliveryPartnerId'
  | 'deliveryPartnerName'
  | 'deliveryPartnerPhone'
  | 'createdAt'
  | 'updatedAt'
> & {
  previousStatus?: OrderStatus | null;
};

export type OrderEventPayload = {
  type: OrderEventType;
  order: {
    id: string;
    orderNumber: string;
    tenantId: string;
    userId: string;
    restaurantId: string;
    status: OrderStatus;
    previousStatus?: OrderStatus | null;
    paymentStatus: PaymentStatus;
    total: number;
    orderType: string;
    deliveryPartnerId?: string | null;
    deliveryPartnerName?: string | null;
    deliveryPartnerPhone?: string | null;
    createdAt: string;
    updatedAt: string;
  };
  actor?: OrderEventActor;
  note?: string | null;
  emittedAt: string;
};

export function emitOrderEvent(
  type: OrderEventType,
  order: OrderEventInput,
  options: { actor?: OrderEventActor; note?: string | null; previousStatus?: OrderStatus | null } = {},
): void {
  try {
    const io = getIO();
    const previousStatus = options.previousStatus ?? order.previousStatus ?? null;
    const payload: OrderEventPayload = {
      type,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        tenantId: order.tenantId,
        userId: order.userId,
        restaurantId: order.restaurantId,
        status: order.status,
        previousStatus,
        paymentStatus: order.paymentStatus,
        total: order.total,
        orderType: order.orderType,
        deliveryPartnerId: order.deliveryPartnerId,
        deliveryPartnerName: order.deliveryPartnerName,
        deliveryPartnerPhone: order.deliveryPartnerPhone,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
      },
      note: options.note ?? null,
      emittedAt: new Date().toISOString(),
    };
    if (options.actor) {
      payload.actor = options.actor;
    }

    const rooms = new Set<string>([
      orderRooms.tenant(order.tenantId),
      orderRooms.admin(order.tenantId),
      orderRooms.restaurant(order.restaurantId),
      orderRooms.kitchen(order.restaurantId),
      orderRooms.customer(order.userId),
      order.userId,
    ]);

    if (order.deliveryPartnerId) {
      rooms.add(orderRooms.delivery(order.deliveryPartnerId));
    }

    for (const room of rooms) {
      io.to(room).emit('order.event', payload);
    }

    // Backward-compatible event for existing mobile/web listeners.
    io.to(order.userId).emit('orderStatusUpdated', {
      orderId: order.id,
      status: order.status,
      paymentStatus: order.paymentStatus,
    });
  } catch (error) {
    log.warn('Failed to emit order event', {
      type,
      orderId: order.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
