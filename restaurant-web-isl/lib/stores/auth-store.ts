// ============================================================
// Auth Store — Zustand store for authentication state
// ============================================================

import { create } from "zustand";
import { api, ApiError } from "@/lib/api/client";

export type UserRole =
  | "CUSTOMER"
  | "RESTAURANT_OWNER"
  | "RESTAURANT_MANAGER"
  | "ADMIN"
  | "KITCHEN_STAFF"
  | "DELIVERY_PARTNER"
  | "SUPER_ADMIN";

export interface User {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: UserRole;
  restaurantId?: string | null;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<boolean>;
  loginWithOtp: (phone: string, otp: string) => Promise<boolean>;
  sendOtp: (phone: string) => Promise<boolean>;
  completeOutletOnboarding: (payload: Record<string, unknown>) => Promise<boolean>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  clearError: () => void;
}

let authEpoch = 0;
let profileFetchInFlight: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post<{ data: { accessToken: string; refreshToken: string; user: User } }>(
        "/auth/login",
        { email, password }
      );
      authEpoch += 1;
      localStorage.setItem("access_token", res.data.accessToken);
      localStorage.setItem("refresh_token", res.data.refreshToken);
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err) {
      set({ error: err instanceof ApiError ? err.message : "Login failed", isLoading: false });
      return false;
    }
  },

  sendOtp: async (phone: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.post("/auth/send-otp", { phone });
      set({ isLoading: false });
      return true;
    } catch (err) {
      set({ error: err instanceof ApiError ? err.message : "Failed to send OTP", isLoading: false });
      return false;
    }
  },

  loginWithOtp: async (phone: string, otp: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post<{ data: { accessToken: string; refreshToken: string; user: User } }>(
        "/auth/verify-otp",
        { phone, otp }
      );
      authEpoch += 1;
      localStorage.setItem("access_token", res.data.accessToken);
      localStorage.setItem("refresh_token", res.data.refreshToken);
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err) {
      set({ error: err instanceof ApiError ? err.message : "Invalid OTP", isLoading: false });
      return false;
    }
  },

  completeOutletOnboarding: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post<{ data: { accessToken: string; refreshToken: string; user: User } }>(
        "/auth/outlet-onboard",
        payload,
      );
      authEpoch += 1;
      localStorage.setItem("access_token", res.data.accessToken);
      localStorage.setItem("refresh_token", res.data.refreshToken);
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (err) {
      set({ error: err instanceof ApiError ? err.message : "Outlet onboarding failed", isLoading: false });
      return false;
    }
  },

  logout: async () => {
    authEpoch += 1;
    try {
      const refreshToken = localStorage.getItem("refresh_token");
      if (refreshToken) {
        await api.post("/auth/logout", { refreshToken }).catch(() => {});
      }
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  fetchProfile: async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      set({ user: null, isLoading: false, isAuthenticated: false });
      return;
    }
    if (profileFetchInFlight) {
      return profileFetchInFlight;
    }

    const requestEpoch = authEpoch;
    profileFetchInFlight = (async () => {
      try {
        const res = await api.get<{ data: User }>("/auth/me");
        if (requestEpoch !== authEpoch) return;
        set({ user: res.data, isAuthenticated: true, isLoading: false });
      } catch (err) {
        if (requestEpoch !== authEpoch) return;
        const status = err instanceof ApiError ? err.status : 0;
        const stillHasToken = Boolean(localStorage.getItem("access_token"));
        if (status !== 401 && stillHasToken && get().isAuthenticated && get().user) {
          set({ isLoading: false });
          return;
        }
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    })();

    try {
      return await profileFetchInFlight;
    } finally {
      profileFetchInFlight = null;
    }
  },

  clearError: () => set({ error: null }),
}));
