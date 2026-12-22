"use client";

import { useEffect } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Sidebar } from "@/components/layout/sidebar";
import { registerAudioUnlockListeners } from "@/lib/realtime/notification-sound";
import {
  fetchPendingOrdersFromKitchenApi,
  notifyOrderEvent,
  shouldHandleOrderEventForUser,
  startPendingOrderPoller,
} from "@/lib/realtime/order-alerts";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useLayoutStore } from "@/lib/stores/layout-store";
import { useTenant } from "@/lib/whitelabel";

export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const isDesktopSidebarCollapsed = useLayoutStore((state) => state.isDesktopSidebarCollapsed);

  useEffect(() => registerAudioUnlockListeners(), []);

  useEffect(() => {
    if (!user) return;

    const unsubscribeSocket = subscribeToOrderEvents(
      {
        tenantId: tenant.tenantId,
        restaurantId: user.restaurantId || undefined,
        roles: [user.role],
      },
      (event) => {
        if (!shouldHandleOrderEventForUser(event, { tenantId: tenant.tenantId, restaurantId: user.restaurantId })) {
          return;
        }
        notifyOrderEvent(event, "New kitchen order");
      },
    );

    const stopPoller = startPendingOrderPoller({
      fetchPending: fetchPendingOrdersFromKitchenApi,
      label: "New kitchen order",
      intervalMs: 6000,
    });

    return () => {
      unsubscribeSocket();
      stopPoller();
    };
  }, [tenant.tenantId, user]);

  return (
    <AuthGuard allowedRoles={["RESTAURANT_OWNER", "RESTAURANT_MANAGER", "KITCHEN_STAFF", "ADMIN", "SUPER_ADMIN"]}>
      <div className="flex min-h-screen">
        <Sidebar variant="admin" />
        <main
          className={`flex-1 min-w-0 overflow-x-clip transition-all duration-200 ${
            isDesktopSidebarCollapsed ? "md:ml-[68px]" : "md:ml-[240px]"
          }`}
        >
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
