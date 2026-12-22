// ============================================================
// Admin Store — Zustand store for admin panel state
// ============================================================

import { create } from "zustand";
import { api } from "@/lib/api/client";

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  activeRestaurants: number;
  totalCustomers: number;
  todayOrders: number;
  todayRevenue: number;
  avgRating: number;
  pendingOrders: number;
  /** Aliases used by admin dashboard page */
  totalRestaurants?: number;
  totalUsers?: number;
  restaurantGrowth?: number;
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  phone: string;
  email?: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  rating: number;
  totalOrders: number;
  imageUrl?: string;
  createdAt: string;
  /** Derived from status */
  isActive: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: string;
  isActive: boolean;
  isGoldMember: boolean;
  goldMembershipSource?: string | null;
  goldMembershipActivatedAt?: string | null;
  goldMembershipExpiresAt?: string | null;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FLAT";
  value: number;
  description?: string;
  minOrderValue?: number;
  maxDiscount?: number;
  validFrom?: string;
  validUntil?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  /** Alias for minOrderValue */
  minOrderAmount?: number;
  createdAt: string;
  /** Aliases used by coupons page */
  discountType?: "PERCENTAGE" | "FLAT";
  discountValue?: number;
  usageCount?: number;
  applicableRestaurants?: string[];
  applicableItems?: string[];
  applicableCategories?: string[] | { restaurantIds?: string[]; categoryIds?: string[] };
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  restaurantName: string;
  status: string;
  totalAmount: number;
  orderType: string;
  createdAt: string;
  itemCount: number;
}

interface AdminState {
  dashboard: DashboardStats | null;
  restaurants: Restaurant[];
  users: AdminUser[];
  orders: AdminOrder[];
  coupons: Coupon[];
  recentActivity: Array<{ id: string; action: string; details: string; timestamp: string; type?: string; message?: string; createdAt?: string }>;
  isLoading: boolean;

  fetchDashboard: () => Promise<void>;
  fetchRestaurants: () => Promise<void>;
  fetchUsers: () => Promise<void>;
  fetchOrders: (params?: Record<string, string>) => Promise<void>;
  fetchCoupons: () => Promise<void>;
  fetchActivity: () => Promise<void>;
  updateUserStatus: (id: string, isActive: boolean) => Promise<void>;
  updateUserRole: (id: string, role: string) => Promise<void>;
  updateUserGoldMembership: (id: string, isGoldMember: boolean) => Promise<void>;
  updateRestaurantStatus: (id: string, status: string) => Promise<void>;
  createCoupon: (data: Partial<Coupon>) => Promise<void>;
  updateCoupon: (id: string, data: Partial<Coupon>) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set, get) => ({
  dashboard: null,
  restaurants: [],
  users: [],
  orders: [],
  coupons: [],
  recentActivity: [],
  isLoading: false,

  fetchDashboard: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get<{ data: any }>("/admin/dashboard");
      const d = res.data || {};
      
      set({
        dashboard: {
          totalOrders: d.orders?.total || 0,
          totalRevenue: d.orders?.todayRevenue || 0, // Using todayRevenue as fallback since full total isn't returned for performance
          activeRestaurants: d.restaurants?.active || 0,
          totalCustomers: d.users?.total || 0,
          todayOrders: d.orders?.todayCount || 0,
          todayRevenue: d.orders?.todayRevenue || 0,
          avgRating: d.reviews?.averageRating || 0,
          pendingOrders: d.orders?.total || 0, // Fallback
          // Aliases
          totalRestaurants: d.restaurants?.total || 0,
          totalUsers: d.users?.total || 0,
          restaurantGrowth: d.restaurants?.newThisMonth || 0,
        },
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchRestaurants: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get<{ data: Restaurant[] }>("/admin/restaurants");
      const restaurants = (res.data || []).map((r) => ({ ...r, isActive: r.status === "ACTIVE" }));
      set({ restaurants, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchUsers: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get<{ data: AdminUser[] }>("/admin/users");
      set({ users: res.data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchOrders: async (params) => {
    set({ isLoading: true });
    try {
      const queryParams = new URLSearchParams(params || {}).toString();
      const res = await api.get<{ data: { orders: AdminOrder[] } }>(`/admin/orders${queryParams ? '?' + queryParams : ''}`);
      set({ orders: res.data?.orders || [], isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchCoupons: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get<{ data: Coupon[] }>("/admin/coupons");
      const coupons = (res.data || []).map((c) => ({
        ...c,
        description: c.description ?? "",
        discountType: c.discountType ?? c.type,
        discountValue: c.discountValue ?? c.value,
        usageCount: c.usageCount ?? c.usedCount,
      }));
      set({ coupons, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchActivity: async () => {
    try {
      const res = await api.get<{ data: Array<Record<string, string>> }>("/admin/activity");
      const activity = (res.data || []).map((a) => ({
        id: a.id || "",
        action: a.action || "",
        details: a.details || "",
        timestamp: a.timestamp || a.createdAt || "",
        type: a.type,
        message: a.message || a.details || a.action || "",
        createdAt: a.createdAt || a.timestamp || "",
      }));
      set({ recentActivity: activity });
    } catch { /* ignore */ }
  },

  updateUserStatus: async (id, isActive) => {
    await api.patch(`/admin/users/${id}/status`, { isActive });
    get().fetchUsers();
  },

  updateUserRole: async (id, role) => {
    await api.patch(`/admin/users/${id}/role`, { role });
    get().fetchUsers();
  },

  updateUserGoldMembership: async (id, isGoldMember) => {
    await api.patch(`/admin/users/${id}/gold`, { isGoldMember });
    get().fetchUsers();
  },

  updateRestaurantStatus: async (id, status) => {
    await api.patch(`/admin/restaurants/${id}/status`, { status });
    get().fetchRestaurants();
  },

  createCoupon: async (data) => {
    await api.post("/admin/coupons", data);
    get().fetchCoupons();
  },

  updateCoupon: async (id, data) => {
    await api.patch(`/admin/coupons/${id}`, data);
    get().fetchCoupons();
  },

  deleteCoupon: async (id) => {
    await api.delete(`/admin/coupons/${id}`);
    get().fetchCoupons();
  },
}));
