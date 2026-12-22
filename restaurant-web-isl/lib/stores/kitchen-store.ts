// ============================================================
// Kitchen Store — Zustand store for kitchen order management
// ============================================================

import { create } from "zustand";
import { api } from "@/lib/api/client";
import {
  isNotificationSoundEnabled,
  KITCHEN_SOUND_STORAGE_KEY,
} from "@/lib/realtime/notification-sound";

export type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "READY" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  customizations?: string[];
}

export interface KitchenOrder {
  id: string;
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: "DINE_IN" | "DELIVERY" | "TAKEOUT";
  items: OrderItem[];
  customerName: string;
  customerPhone?: string;
  total: number;
  totalQuantity?: number;
  specialInstructions?: string;
  estimatedPrepTime?: number;
  timeRemainingMinutes?: number | null;
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
  preparedAt?: string;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    pincode: string;
  } | null;
}

interface OrderCounts {
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  total: number;
}

interface TodayStats {
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  avgPrepTime: number;
}

interface RawKitchenOrder {
  id: string;
  orderId?: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: "DINE_IN" | "DELIVERY" | "TAKEOUT";
  items?: OrderItem[];
  customerName?: string;
  customerPhone?: string | null;
  total?: number;
  totalAmount?: number;
  totalQuantity?: number;
  specialInstructions?: string;
  estimatedPrepTime?: number;
  timeRemainingMinutes?: number | null;
  createdAt: string;
  updatedAt?: string;
  acceptedAt?: string;
  preparedAt?: string;
  address?: KitchenOrder["address"];
}

function mapKitchenOrder(raw: RawKitchenOrder): KitchenOrder {
  return {
    id: raw.id,
    orderId: raw.orderId ?? raw.id,
    orderNumber: raw.orderNumber,
    status: raw.status,
    orderType: raw.orderType,
    items: raw.items ?? [],
    customerName: raw.customerName ?? "Walk-in Customer",
    customerPhone: raw.customerPhone ?? undefined,
    total: Number(raw.total ?? raw.totalAmount ?? 0),
    totalQuantity: raw.totalQuantity ?? raw.items?.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0) ?? 0,
    specialInstructions: raw.specialInstructions ?? undefined,
    estimatedPrepTime: raw.estimatedPrepTime ?? undefined,
    timeRemainingMinutes: raw.timeRemainingMinutes ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt ?? raw.createdAt,
    acceptedAt: raw.acceptedAt ?? undefined,
    preparedAt: raw.preparedAt ?? undefined,
    address: raw.address ?? null,
  };
}

interface KitchenState {
  orders: KitchenOrder[];
  counts: OrderCounts;
  todayStats: TodayStats | null;
  isLoading: boolean;
  hasLoadedOrders: boolean;
  activeTab: OrderStatus | "ALL";
  soundEnabled: boolean;

  fetchOrders: (status?: string) => Promise<void>;
  fetchCounts: () => Promise<void>;
  fetchTodayStats: () => Promise<void>;
  acceptOrder: (id: string, prepTimeMinutes?: number) => Promise<void>;
  startPreparing: (id: string) => Promise<void>;
  markReady: (id: string) => Promise<void>;
  dispatchOrder: (id: string) => Promise<void>;
  markDelivered: (id: string) => Promise<void>;
  cancelOrder: (id: string, reason?: string) => Promise<void>;
  updatePrepTime: (id: string, minutes: number, reason?: string) => Promise<void>;
  setActiveTab: (tab: OrderStatus | "ALL") => void;
  toggleSound: () => void;
  hydrateSoundSetting: () => void;
}

export const useKitchenStore = create<KitchenState>((set, get) => ({
  orders: [],
  counts: { pending: 0, confirmed: 0, preparing: 0, ready: 0, total: 0 },
  todayStats: null,
  isLoading: false,
  hasLoadedOrders: false,
  activeTab: "ALL",
  soundEnabled: true,

  hydrateSoundSetting: () => {
    set({ soundEnabled: isNotificationSoundEnabled() });
  },

  fetchOrders: async (status?: string) => {
    set({ isLoading: true });
    try {
      const params: Record<string, string> = {};
      if (status && status !== "ALL") params.status = status;
      const res = await api.get<{ data: RawKitchenOrder[] }>("/kitchen/orders", { params });
      set({ orders: (res.data || []).map(mapKitchenOrder), isLoading: false, hasLoadedOrders: true });
    } catch {
      set({ isLoading: false, hasLoadedOrders: true });
    }
  },

  fetchCounts: async () => {
    try {
      const res = await api.get<{ data: Record<string, number> }>("/kitchen/counts");
      const counts = res.data || {};
      set({
        counts: {
          pending: counts.PENDING ?? 0,
          confirmed: counts.CONFIRMED ?? 0,
          preparing: counts.PREPARING ?? 0,
          ready: counts.READY ?? 0,
          total: counts.total ?? 0,
        },
      });
    } catch { /* ignore */ }
  },

  fetchTodayStats: async () => {
    try {
      const res = await api.get<{ data: Partial<TodayStats> & { averagePrepTime?: number } }>("/kitchen/stats/today");
      const stats = res.data || {};
      set({
        todayStats: {
          totalOrders: stats.totalOrders ?? 0,
          completedOrders: stats.completedOrders ?? 0,
          cancelledOrders: stats.cancelledOrders ?? 0,
          totalRevenue: stats.totalRevenue ?? 0,
          avgPrepTime: stats.avgPrepTime ?? stats.averagePrepTime ?? 0,
        },
      });
    } catch { /* ignore */ }
  },

  acceptOrder: async (id: string, prepTimeMinutes?: number) => {
    await api.post(`/kitchen/orders/${id}/accept`, { prepTimeMinutes });
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  startPreparing: async (id: string) => {
    await api.post(`/kitchen/orders/${id}/prepare`, {});
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  markReady: async (id: string) => {
    await api.post(`/kitchen/orders/${id}/ready`, {});
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  dispatchOrder: async (id: string) => {
    await api.post(`/kitchen/orders/${id}/dispatch`, {});
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  markDelivered: async (id: string) => {
    await api.post(`/kitchen/orders/${id}/delivered`, {});
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  cancelOrder: async (id: string, reason = "Cancelled by kitchen staff") => {
    await api.post(`/kitchen/orders/${id}/cancel`, { reason });
    get().fetchOrders(get().activeTab);
    get().fetchCounts();
  },

  updatePrepTime: async (id: string, minutes: number, reason?: string) => {
    await api.patch(`/kitchen/orders/${id}/prep-time`, { prepTimeMinutes: minutes, reason });
    get().fetchOrders(get().activeTab);
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab });
    get().fetchOrders(tab === "ALL" ? undefined : tab);
  },

  toggleSound: () =>
    set((s) => {
      const next = !s.soundEnabled;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(KITCHEN_SOUND_STORAGE_KEY, String(next));
        } catch {
          // Ignore storage errors
        }
      }
      return { soundEnabled: next };
    }),
}));
