"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/stores/auth-store";
import { getDefaultRouteForRole, getLoginRouteForPath } from "@/lib/auth/role-routes";

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles?: string[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { isAuthenticated, isLoading, user, fetchProfile } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const loginRoute = getLoginRouteForPath(pathname);
      const shouldIncludeRedirect =
        Boolean(pathname) &&
        pathname !== "/" &&
        pathname !== "/login" &&
        pathname !== "/admin" &&
        pathname !== "/admin/login" &&
        pathname !== "/restaurant";
      router.replace(
        shouldIncludeRedirect
          ? `${loginRoute}?redirect=${encodeURIComponent(pathname)}`
          : loginRoute,
      );
    }
  }, [isLoading, isAuthenticated, router, pathname]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && allowedRoles && user) {
      if (!allowedRoles.includes(user.role)) {
        const fallbackRoute = getDefaultRouteForRole(user.role);
        router.replace(fallbackRoute === pathname ? "/unauthorized" : fallbackRoute);
      }
    }
  }, [isLoading, isAuthenticated, allowedRoles, pathname, user, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
