"use client";

import { useEffect } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Sidebar } from "@/components/layout/sidebar";
import {
  fetchPendingOrdersFromKitchenApi,
  notifyOrderEvent,
  shouldHandleOrderEventForUser,
  startPendingOrderPoller,
} from "@/lib/realtime/order-alerts";
import { registerAudioUnlockListeners } from "@/lib/realtime/notification-sound";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useLayoutStore } from "@/lib/stores/layout-store";
import { useTenant } from "@/lib/whitelabel";
import { usePathname } from "next/navigation";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const isDesktopSidebarCollapsed = useLayoutStore((state) => state.isDesktopSidebarCollapsed);
  const isPublicAdminRoute = pathname === "/admin" || pathname === "/admin/login";
  const allowedRoles = pathname.startsWith("/admin/kitchen")
    ? ["RESTAURANT_OWNER", "RESTAURANT_MANAGER", "KITCHEN_STAFF", "ADMIN", "SUPER_ADMIN"]
    : ["SUPER_ADMIN", "ADMIN"];

  useEffect(() => registerAudioUnlockListeners(), []);

  useEffect(() => {
    if (!user || isPublicAdminRoute) return;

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
        notifyOrderEvent(
          event,
          user.restaurantId ? "New restaurant order" : "New admin order",
        );
      },
    );

    const stopPoller = pathname.startsWith("/admin/kitchen")
      ? startPendingOrderPoller({
          fetchPending: fetchPendingOrdersFromKitchenApi,
          label: "New kitchen order",
          intervalMs: 6000,
        })
      : undefined;

    return () => {
      unsubscribeSocket();
      stopPoller?.();
    };
  }, [isPublicAdminRoute, pathname, tenant.tenantId, user]);

  if (isPublicAdminRoute) {
    return <>{children}</>;
  }

  return (
    <AuthGuard allowedRoles={allowedRoles}>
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
