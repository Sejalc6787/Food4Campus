"use client";

import { io, type Socket } from "socket.io-client";
import { getApiBaseUrl } from "@/lib/api/client";

export type OrderEventType =
  | "order.created"
  | "order.updated"
  | "order.accepted"
  | "order.preparing"
  | "order.ready"
  | "order.assigned"
  | "order.assignment_cleared"
  | "order.assignment_rejected"
  | "order.picked_up"
  | "order.out_for_delivery"
  | "order.delivered"
  | "order.cancelled"
  | "order.refunded"
  | "order.payment_updated";

export interface OrderEventPayload {
  type: OrderEventType;
  order: {
    id: string;
    orderNumber: string;
    tenantId: string;
    userId: string;
    restaurantId: string;
    status: string;
    previousStatus?: string | null;
    paymentStatus: string;
    total: number;
    orderType: string;
    deliveryPartnerId?: string | null;
    deliveryPartnerName?: string | null;
    deliveryPartnerPhone?: string | null;
    createdAt: string;
    updatedAt: string;
  };
  actor?: {
    id?: string | null;
    role?: string | null;
    source?: "customer_app" | "delivery_app" | "admin_panel" | "kitchen_panel" | "backend";
  };
  note?: string | null;
  emittedAt: string;
}

interface JoinOrderRoomsInput {
  tenantId?: string;
  userId?: string;
  restaurantId?: string;
  deliveryPartnerId?: string;
  roles?: string[];
}

let socket: Socket | null = null;

function getSocketUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (explicit) return explicit;

  return getApiBaseUrl().replace(/\/api\/v\d+\/?$/, "");
}

export function getOrderSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      autoConnect: true,
      transports: ["websocket", "polling"],
      withCredentials: false,
    });
  }
  return socket;
}

export function joinOrderRooms(payload: JoinOrderRoomsInput): void {
  getOrderSocket().emit("joinOrderRooms", payload);
}

export function subscribeToOrderEvents(
  payload: JoinOrderRoomsInput,
  handler: (event: OrderEventPayload) => void,
): () => void {
  const activeSocket = getOrderSocket();

  const join = () => joinOrderRooms(payload);
  if (activeSocket.connected) join();
  activeSocket.on("connect", join);
  activeSocket.on("order.event", handler);

  return () => {
    activeSocket.off("connect", join);
    activeSocket.off("order.event", handler);
  };
}
