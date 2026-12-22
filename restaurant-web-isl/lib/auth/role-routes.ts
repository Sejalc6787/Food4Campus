import type { UserRole } from "@/lib/stores/auth-store";

const ADMIN_ROLES = new Set<UserRole>(["ADMIN", "SUPER_ADMIN"]);
const KITCHEN_ROLES = new Set<UserRole>(["KITCHEN_STAFF"]);
const MANAGER_ROLES = new Set<UserRole>([
  "RESTAURANT_OWNER",
  "RESTAURANT_MANAGER",
]);

export function getDefaultRouteForRole(role?: UserRole | string | null): string {
  if (!role) return "/login";

  const normalizedRole = role as UserRole;

  if (ADMIN_ROLES.has(normalizedRole)) return "/admin/dashboard";
  if (MANAGER_ROLES.has(normalizedRole)) return "/restaurant/dashboard";
  if (KITCHEN_ROLES.has(normalizedRole)) return "/kitchen";

  return "/unauthorized";
}

export function getLoginRouteForPath(pathname?: string | null): string {
  if (pathname?.startsWith("/admin")) return "/admin";
  if (
    pathname?.startsWith("/restaurant") ||
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/kitchen")
  ) {
    return "/restaurant";
  }
  return "/login";
}
