"use client";

import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { OrderEventPayload } from "@/lib/realtime/order-socket";
import { playOrderAlertSound } from "@/lib/realtime/notification-sound";

const notifiedOrders = new Set<string>();

export function hasOrderBeenAlerted(orderId: string): boolean {
  return notifiedOrders.has(orderId);
}

export function markOrderAlerted(orderId: string): void {
  notifiedOrders.add(orderId);
}

export function clearAlertedOrders(): void {
  notifiedOrders.clear();
}

function pushRealtimeBellNotification(
  key: string,
  title: string,
  body: string,
  data: {
    orderId: string;
    orderNumber: string;
    restaurantId?: string;
    type: string;
  },
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("dharfar:order-notification", {
      detail: {
        id: `realtime-${key}`,
        title,
        body,
        isRead: false,
        createdAt: new Date().toISOString(),
        data: {
          realtime: true,
          ...data,
        },
      },
    }),
  );
}

function triggerOrderAlert(
  order: { id: string; orderNumber?: string; restaurantId?: string },
  label: string,
  eventType = "order.created",
): boolean {
  if (!order.id || notifiedOrders.has(order.id)) return false;
  notifiedOrders.add(order.id);

  const orderNumber = order.orderNumber || order.id.slice(0, 8);
  const title = `${label} #${orderNumber}`;
  const body = `Order #${orderNumber} is waiting for restaurant response.`;

  pushRealtimeBellNotification(`${eventType}:${order.id}`, title, body, {
    orderId: order.id,
    orderNumber,
    restaurantId: order.restaurantId,
    type: eventType,
  });
  void playOrderAlertSound();

  toast.success(title, {
    description: "Open orders and accept it from the panel.",
  });
  return true;
}

export function notifyNewOrderAlert(
  order: { id: string; orderNumber?: string; restaurantId?: string },
  label = "New order",
): boolean {
  return triggerOrderAlert(order, label, "order.created");
}

export function notifyOrderEvent(event: OrderEventPayload, label = "New order"): boolean {
  if (event.type !== "order.created") return false;
  return triggerOrderAlert(event.order, label, event.type);
}

export function shouldHandleOrderEventForUser(
  event: OrderEventPayload,
  options: { tenantId: string; restaurantId?: string | null },
): boolean {
  if (options.restaurantId) {
    return event.order.restaurantId === options.restaurantId;
  }
  return event.order.tenantId === options.tenantId;
}

export interface PendingOrderSummary {
  id: string;
  orderNumber?: string;
  restaurantId?: string;
  createdAt?: string;
}

export function startPendingOrderPoller(options: {
  fetchPending: () => Promise<PendingOrderSummary[]>;
  label: string;
  intervalMs?: number;
}): () => void {
  let cancelled = false;
  let hasSeeded = false;
  let inFlight = false;
  const startedAtMs = Date.now();

  const poll = async () => {
    if (cancelled || inFlight) return;
    inFlight = true;
    try {
      const pendingOrders = await options.fetchPending();
      if (cancelled) return;

      if (!hasSeeded) {
        hasSeeded = true;
        pendingOrders.forEach((order) => {
          if (!order?.id) return;
          const createdMs = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
          const isBrandNewDuringMount = Number.isFinite(createdMs) && createdMs >= startedAtMs - 2000;
          if (isBrandNewDuringMount && !hasOrderBeenAlerted(order.id)) {
            notifyNewOrderAlert(order, options.label);
          } else {
            markOrderAlerted(order.id);
          }
        });
        return;
      }

      pendingOrders.forEach((order) => {
        if (order?.id && !hasOrderBeenAlerted(order.id)) {
          notifyNewOrderAlert(order, options.label);
        }
      });
    } catch {
      // Ignore transient network errors; next poll will retry.
    } finally {
      inFlight = false;
    }
  };

  const handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      void poll();
    }
  };

  void poll();
  const timer = window.setInterval(() => {
    void poll();
  }, options.intervalMs ?? 8000);
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  return () => {
    cancelled = true;
    window.clearInterval(timer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

export async function fetchPendingOrdersFromAdminApi(): Promise<PendingOrderSummary[]> {
  const res = await api.get<{
    data?: { orders?: PendingOrderSummary[] };
  }>("/admin/orders?status=PENDING&limit=20");
  return res.data?.orders ?? [];
}

export async function fetchPendingOrdersFromKitchenApi(): Promise<PendingOrderSummary[]> {
  const res = await api.get<{ data?: PendingOrderSummary[] }>("/kitchen/orders", {
    params: { status: "PENDING" },
  });
  return Array.isArray(res.data) ? res.data : [];
}
