"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, UtensilsCrossed, ClipboardList, ShoppingBag,
  Star, BarChart3, Users, Store, Ticket, MapPin, Settings,
  ChevronLeft, ChevronRight, LogOut, ChefHat,
  Shield, Megaphone, FileText, Plus, Activity, X,
} from "lucide-react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useLayoutStore } from "@/lib/stores/layout-store";
import { useTenant } from "@/lib/whitelabel";
import { getLoginRouteForPath } from "@/lib/auth/role-routes";
import { BrandLogo } from "@/components/brand-logo";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
  group?: string;
}

const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN"];
const KITCHEN_ROLES = ["RESTAURANT_OWNER", "RESTAURANT_MANAGER", "KITCHEN_STAFF", "ADMIN", "SUPER_ADMIN"];
const MANAGER_ROLES = ["RESTAURANT_OWNER", "RESTAURANT_MANAGER", "ADMIN", "SUPER_ADMIN"];

const kitchenNav: NavItem[] = [
  { group: "Kitchen", href: "/admin/kitchen", label: "Kitchen Display", icon: <ChefHat size={20} />, roles: KITCHEN_ROLES },
  { group: "Kitchen", href: "/admin/kitchen/settings", label: "Kitchen Settings", icon: <Settings size={20} />, roles: KITCHEN_ROLES },
];

const managerNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/orders", label: "Orders", icon: <ShoppingBag size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/menu", label: "Menu", icon: <UtensilsCrossed size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/finance", label: "Finance", icon: <BarChart3 size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/reviews", label: "Reviews", icon: <Star size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/reports", label: "Reports", icon: <BarChart3 size={20} />, roles: MANAGER_ROLES },
  { href: "/dashboard/settings", label: "Settings", icon: <Settings size={20} />, roles: MANAGER_ROLES },
];

const adminOnlyNav: NavItem[] = [
  { group: "Dashboard", href: "/admin", label: "Dashboard", icon: <LayoutDashboard size={20} /> },
  { group: "Users", href: "/admin/users", label: "Customers", icon: <Users size={20} /> },
  { group: "Users", href: "/admin/applications", label: "Join Requests", icon: <Plus size={20} /> },
  { group: "Restaurants", href: "/admin/restaurants", label: "Restaurants", icon: <Store size={20} /> },
  { group: "Restaurants", href: "/admin/restaurants/new", label: "Outlet Onboarding", icon: <Plus size={20} /> },
  { group: "Food", href: "/admin/menu", label: "Menu", icon: <UtensilsCrossed size={20} /> },
  { group: "Food", href: "/admin/coupons", label: "Coupons", icon: <Ticket size={20} /> },
  { group: "Food", href: "/admin/promotions", label: "Campaigns", icon: <Megaphone size={20} /> },
  { group: "Orders", href: "/admin/orders", label: "Orders", icon: <ClipboardList size={20} /> },
  { group: "Orders", href: "/admin/dispatch", label: "Dispatch", icon: <ShoppingBag size={20} /> },
  { group: "Orders", href: "/admin/refunds", label: "Refunds", icon: <FileText size={20} /> },
  { group: "Orders", href: "/admin/refund-requests", label: "Refund Requests", icon: <FileText size={20} /> },
  { group: "Orders", href: "/admin/cancellation-reasons", label: "Cancel Reasons", icon: <FileText size={20} /> },
  { group: "Delivery", href: "/admin/deliverymen", label: "Deliverymen", icon: <Users size={20} /> },
  { group: "Finance", href: "/admin/finance", label: "Finance Overview", icon: <BarChart3 size={20} /> },
  { group: "Finance", href: "/admin/wallets", label: "Wallets", icon: <BarChart3 size={20} /> },
  { group: "Finance", href: "/admin/withdraw-requests", label: "Withdraws", icon: <FileText size={20} /> },
  { group: "Finance", href: "/admin/cash-collections", label: "Cash Collection", icon: <FileText size={20} /> },
  { group: "Finance", href: "/admin/payouts", label: "Payouts", icon: <FileText size={20} /> },
  { group: "Marketing", href: "/admin/loyalty", label: "Loyalty", icon: <Star size={20} /> },
  { group: "Marketing", href: "/admin/referrals", label: "Referrals", icon: <Users size={20} /> },
  { group: "Reports", href: "/admin/analytics", label: "Analytics", icon: <BarChart3 size={20} /> },
  { group: "Reports", href: "/admin/reports", label: "Reports", icon: <FileText size={20} /> },
  { group: "System", href: "/admin/roles", label: "Roles", icon: <Shield size={20} /> },
  { group: "System", href: "/admin/notification-templates", label: "Templates", icon: <FileText size={20} /> },
  { group: "System", href: "/admin/reviews", label: "Reviews", icon: <Star size={20} /> },
  { group: "System", href: "/admin/geo-fencing", label: "Geo-Fencing", icon: <MapPin size={20} /> },
  { group: "System", href: "/admin/business-rules", label: "Business Rules", icon: <Settings size={20} /> },
  { group: "System", href: "/admin/system", label: "System Status", icon: <Activity size={20} /> },
  { group: "System", href: "/admin/settings", label: "Settings", icon: <Settings size={20} /> },
];

const adminNav: NavItem[] = [
  ...adminOnlyNav.map((item) => ({ ...item, roles: ADMIN_ROLES })),
  ...kitchenNav,
];

export function Sidebar({ variant }: { variant: "kitchen" | "manager" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const {
    isMobileSidebarOpen,
    isDesktopSidebarCollapsed: collapsed,
    closeMobileSidebar,
    toggleDesktopSidebar,
  } = useLayoutStore();
  const tenant = useTenant();

  useEffect(() => {
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  const rawNavItems = variant === "kitchen" ? kitchenNav : variant === "admin" ? adminNav : managerNav;
  const navItems = rawNavItems.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const handleLogout = async () => {
    await logout();
    router.replace(getLoginRouteForPath(pathname));
  };

  return (
    <>
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={closeMobileSidebar}
        />
      )}
      <aside
        className={`fixed left-0 top-0 h-dvh bg-surface-light border-r border-border-light flex flex-col transition-all duration-200 z-50 md:translate-x-0 ${
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          collapsed ? "w-[260px] md:w-[68px]" : "w-[260px] md:w-[240px]"
        }`}
      >
      {/* Logo */}
      <div className="flex items-center justify-between gap-2.5 px-3.5 h-16 border-b border-border-light shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {collapsed ? (
            <BrandLogo
              src="/branding/food4campus-mark.png"
              alt={`${tenant.branding.appName} logo`}
              size={38}
              className="hidden md:inline-flex border border-border-light"
              priority
            />
          ) : null}
          <BrandLogo
            src={tenant.branding.logo.light}
            alt={`${tenant.branding.appName} logo`}
            size={44}
            variant="horizontal"
            className={`border border-border-light/70 ${collapsed ? "md:hidden" : ""}`}
            priority
          />
        </div>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
          className="md:hidden p-1.5 rounded-lg text-text-secondary hover:bg-border-light/60 hover:text-text-primary"
        >
          <X size={18} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item, index) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
          const showGroup = item.group && item.group !== navItems[index - 1]?.group;
          return (
            <div key={item.href}>
              {showGroup && (
                <p className={`px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-text-secondary ${collapsed ? "md:hidden" : ""}`}>
                  {item.group}
                </p>
              )}
              <Link
                href={item.href}
                onClick={closeMobileSidebar}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-text-secondary hover:bg-primary/5 hover:text-text-primary"
                } ${collapsed ? "md:justify-center" : ""}`}
                title={collapsed ? item.label : undefined}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>{item.label}</span>
              </Link>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border-light p-2 space-y-1">
        {user && (
          <div className={`px-3 py-2 ${collapsed ? "md:hidden" : ""}`}>
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-text-secondary truncate">{user.role.replace("_", " ")}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:bg-danger/10 hover:text-danger transition-colors ${
            collapsed ? "md:justify-center" : ""
          }`}
        >
          <LogOut size={20} className="shrink-0" />
          <span className={collapsed ? "md:hidden" : ""}>Logout</span>
        </button>
        <button
          onClick={toggleDesktopSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden md:flex items-center justify-center w-full py-2 text-text-secondary hover:text-text-primary"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
    </>
  );
}
