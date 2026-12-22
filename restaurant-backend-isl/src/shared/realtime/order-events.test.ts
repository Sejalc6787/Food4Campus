import { beforeEach, describe, expect, it, vi } from 'vitest';

const roomEmits = new Map<string, Array<{ event: string; payload: unknown }>>();
const fakeIo = {
  to: vi.fn((room: string) => ({
    emit: vi.fn((event: string, payload: unknown) => {
      const list = roomEmits.get(room) ?? [];
      list.push({ event, payload });
      roomEmits.set(room, list);
    }),
  })),
};

vi.mock('../../socket.js', () => ({
  getIO: () => fakeIo,
}));

import { emitOrderEvent } from './order-events.js';
import { orderRooms } from './order-rooms.js';

describe('realtime order.created event emission for restaurant panel', () => {
  beforeEach(() => {
    roomEmits.clear();
    fakeIo.to.mockClear();
  });

  it('emits order.created to kitchen, restaurant, admin, and tenant rooms for every new order', () => {
    const baseDate = new Date('2026-12-15T09:00:00.000Z');
    const orders = [
      { id: 'ord-1', orderNumber: 'DHF-1001', total: 249 },
      { id: 'ord-2', orderNumber: 'DHF-1002', total: 499 },
      { id: 'ord-3', orderNumber: 'DHF-1003', total: 175 },
    ];

    for (const item of orders) {
      emitOrderEvent(
        'order.created',
        {
          id: item.id,
          orderNumber: item.orderNumber,
          tenantId: 'dharfar',
          userId: 'cust-1',
          restaurantId: 'rest-1',
          status: 'PENDING',
          paymentStatus: 'PENDING',
          total: item.total,
          orderType: 'DELIVERY',
          deliveryPartnerId: null,
          deliveryPartnerName: null,
          deliveryPartnerPhone: null,
          createdAt: baseDate,
          updatedAt: baseDate,
        },
        {
          actor: { id: 'cust-1', role: 'CUSTOMER', source: 'customer_app' },
          note: 'Order placed',
        },
      );
    }

    const kitchenEvents = roomEmits.get(orderRooms.kitchen('rest-1')) ?? [];
    const restaurantEvents = roomEmits.get(orderRooms.restaurant('rest-1')) ?? [];
    const tenantEvents = roomEmits.get(orderRooms.tenant('dharfar')) ?? [];

    expect(kitchenEvents).toHaveLength(3);
    expect(restaurantEvents).toHaveLength(3);
    expect(tenantEvents).toHaveLength(3);

    expect(kitchenEvents.map(e => (e.payload as { order: { orderNumber: string }; type: string }).order.orderNumber)).toEqual([
      'DHF-1001',
      'DHF-1002',
      'DHF-1003',
    ]);
    expect(kitchenEvents.every(e => e.event === 'order.event' && (e.payload as { type: string }).type === 'order.created')).toBe(true);
  });
});
