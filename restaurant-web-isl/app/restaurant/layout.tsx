"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Sidebar } from "@/components/layout/sidebar";
import {
  fetchPendingOrdersFromAdminApi,
  notifyOrderEvent,
  shouldHandleOrderEventForUser,
  startPendingOrderPoller,
} from "@/lib/realtime/order-alerts";
import { registerAudioUnlockListeners } from "@/lib/realtime/notification-sound";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useLayoutStore } from "@/lib/stores/layout-store";
import { useTenant } from "@/lib/whitelabel";

export default function RestaurantLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const isDesktopSidebarCollapsed = useLayoutStore((state) => state.isDesktopSidebarCollapsed);
  const isPublicRestaurantRoute = pathname === "/restaurant";

  useEffect(() => registerAudioUnlockListeners(), []);

  useEffect(() => {
    if (!user || isPublicRestaurantRoute) return;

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
        notifyOrderEvent(event, "New restaurant order");
      },
    );

    const stopPoller = startPendingOrderPoller({
      fetchPending: fetchPendingOrdersFromAdminApi,
      label: "New restaurant order",
      intervalMs: 8000,
    });

    return () => {
      unsubscribeSocket();
      stopPoller();
    };
  }, [isPublicRestaurantRoute, tenant.tenantId, user]);

  if (isPublicRestaurantRoute) {
    return <>{children}</>;
  }

  return (
    <AuthGuard allowedRoles={["RESTAURANT_OWNER", "RESTAURANT_MANAGER", "KITCHEN_STAFF"]}>
      <div className="flex min-h-screen">
        <Sidebar variant="manager" />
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
