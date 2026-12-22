"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { registerAudioUnlockListeners } from "@/lib/realtime/notification-sound";
import type { TenantConfig } from "./types";

const TenantContext = createContext<TenantConfig | null>(null);

export function TenantProvider({
  tenant,
  children,
}: {
  tenant: TenantConfig;
  children: ReactNode;
}) {
  useEffect(() => registerAudioUnlockListeners(), []);

  return (
    <TenantContext.Provider value={tenant}>{children}</TenantContext.Provider>
  );
}

/**
 * Hook to access tenant config from any client component.
 *
 * Usage:
 *   const tenant = useTenant();
 *   tenant.branding.appName    // "Dharfar"
 *   tenant.colors.primary      // "#ee8c2b"
 *   tenant.features.kitchen.busyMode // true
 */
export function useTenant(): TenantConfig {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error("useTenant must be used within a <TenantProvider>");
  }
  return ctx;
}
