import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import { log } from './shared/index.js';
import { orderRooms } from './shared/realtime/order-rooms.js';

let io: SocketIOServer;

type OrderRoomJoinPayload = {
  tenantId?: string;
  userId?: string;
  restaurantId?: string;
  deliveryPartnerId?: string;
  roles?: string[];
};

export const initializeSocket = (httpServer: HTTPServer, corsOrigins: string[]) => {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    log.info(`Socket connected: ${socket.id}`);

    // Join room based on user ID or restaurant ID for targeted updates
    socket.on('joinRoom', (roomId: string) => {
      socket.join(roomId);
      log.info(`Socket ${socket.id} joined room ${roomId}`);
    });

    socket.on('leaveRoom', (roomId: string) => {
      socket.leave(roomId);
      log.info(`Socket ${socket.id} left room ${roomId}`);
    });

    socket.on('joinOrderRooms', (payload: OrderRoomJoinPayload = {}) => {
      const joinedRooms: string[] = [];
      const roles = new Set(payload.roles ?? []);

      if (payload.tenantId) {
        const tenantRoom = orderRooms.tenant(payload.tenantId);
        socket.join(tenantRoom);
        joinedRooms.push(tenantRoom);

        if (roles.has('ADMIN') || roles.has('SUPER_ADMIN')) {
          const adminRoom = orderRooms.admin(payload.tenantId);
          socket.join(adminRoom);
          joinedRooms.push(adminRoom);
        }
      }

      if (payload.userId) {
        const customerRoom = orderRooms.customer(payload.userId);
        socket.join(customerRoom);
        socket.join(payload.userId);
        joinedRooms.push(customerRoom, payload.userId);
      }

      if (payload.restaurantId) {
        const restaurantRoom = orderRooms.restaurant(payload.restaurantId);
        const kitchenRoom = orderRooms.kitchen(payload.restaurantId);
        socket.join(restaurantRoom);
        socket.join(kitchenRoom);
        joinedRooms.push(restaurantRoom, kitchenRoom);
      }

      if (payload.deliveryPartnerId) {
        const deliveryRoom = orderRooms.delivery(payload.deliveryPartnerId);
        socket.join(deliveryRoom);
        joinedRooms.push(deliveryRoom);
      }

      log.info(`Socket ${socket.id} joined order rooms`, { rooms: joinedRooms });
    });

    socket.on('disconnect', () => {
      log.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): SocketIOServer => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};
