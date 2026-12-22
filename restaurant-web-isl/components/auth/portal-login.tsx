"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ChefHat,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui";
import { useAuthStore, type UserRole } from "@/lib/stores/auth-store";
import { getDefaultRouteForRole } from "@/lib/auth/role-routes";
import { Food4CampusLogo } from "@/components/brand-logo";

type PortalLoginMode = "admin" | "restaurant";

function resolvePostLoginRoute(redirect: string | null, role?: UserRole | string | null): string {
  const fallback = getDefaultRouteForRole(role);
  if (!redirect) return fallback;
  if (!redirect.startsWith("/") || redirect.startsWith("//")) return fallback;
  if (
    redirect === "/" ||
    redirect === "/login" ||
    redirect === "/admin" ||
    redirect === "/admin/login" ||
    redirect === "/restaurant" ||
    redirect === "/unauthorized"
  ) {
    return fallback;
  }
  return redirect;
}

export function PortalLogin({ mode = "restaurant" }: { mode?: PortalLoginMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");

  const { login, isLoading, error, clearError, fetchProfile, isAuthenticated, user } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const hasRedirected = useRef(false);

  const isAdminPanel = mode === "admin";
  const panelTitle = isAdminPanel ? "Admin Panel" : "Restaurant Panel";
  const panelSubtitle = isAdminPanel
    ? "Sign in with your Food4Campus admin credentials."
    : "Sign in with your Food4Campus restaurant owner credentials.";
  const panelDescription = isAdminPanel
    ? "Oversee campus outlets, delivery partners, live dispatch, settlements, and platform analytics in real time."
    : "Manage incoming campus orders, live kitchen queues, menu availability, and store performance from one unified workspace.";
  const emailPlaceholder = isAdminPanel ? "admin@dharfar.com" : "owner.tandoor@dharfar.com";

  const highlights = isAdminPanel
    ? [
        { icon: Activity, label: "Real-Time Platform Analytics" },
        { icon: MapPin, label: "Smart Campus Dispatch" },
        { icon: ChefHat, label: "Multi-Outlet Operations" },
      ]
    : [
        { icon: Activity, label: "Live Order Synchronization" },
        { icon: MapPin, label: "Smart Campus Dispatch" },
        { icon: ChefHat, label: "Real-Time Kitchen Management" },
      ];

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !hasRedirected.current) {
      hasRedirected.current = true;
      router.replace(resolvePostLoginRoute(redirect, user.role));
    }
  }, [isLoading, isAuthenticated, redirect, router, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const success = await login(email, password);
    if (success && !hasRedirected.current) {
      hasRedirected.current = true;
      const role = useAuthStore.getState().user?.role;
      router.replace(resolvePostLoginRoute(redirect, role));
    }
  };

  return (
    <div
      className="relative min-h-screen w-full flex flex-col lg:flex-row bg-[#F4F6FF] bg-cover bg-center bg-no-repeat overflow-hidden"
      style={{ backgroundImage: "url('/branding/restaurant-login-bg.png')" }}
    >
      {/* Left Brand Presentation (Desktop & Tablet Landscape) */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center px-12 xl:px-16 py-12">
        <div className="relative z-10 w-full max-w-md text-white">
          <Food4CampusLogo theme="dark" size="lg" className="mb-10" />

          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FFD2B8] uppercase mb-3">
            Campus Food-Tech Platform
          </p>

          <h1 className="text-4xl xl:text-[42px] font-extrabold tracking-tight text-white leading-[1.12] mb-4">
            {panelTitle}
          </h1>

          <p className="text-[15px] leading-relaxed text-white/80 mb-9">
            {panelDescription}
          </p>

          <div className="space-y-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-3.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#FF8A3D] backdrop-blur-xs">
                    <Icon size={17} />
                  </span>
                  <span className="text-sm font-medium text-white/90">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Compact Header */}
      <header className="lg:hidden relative bg-gradient-to-r from-[#101B4D] via-[#1645D8] to-[#1D51E6] px-6 py-5 text-white">
        <div className="flex items-center justify-between gap-4 max-w-md mx-auto">
          <Food4CampusLogo theme="dark" size="sm" />
          <span className="text-xs font-semibold tracking-wide text-[#FFD2B8] uppercase">
            {panelTitle}
          </span>
        </div>
      </header>

      {/* Right Login Experience */}
      <div className="relative flex-1 lg:w-1/2 flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12 bg-white/45 lg:bg-gradient-to-br lg:from-white/50 lg:via-white/35 lg:to-[#FFF6F0]/45">
        <div className="relative z-10 w-full max-w-[430px] rounded-2xl bg-white/94 backdrop-blur-sm p-7 sm:p-10 shadow-[0_12px_40px_-12px_rgba(16,27,77,0.12)]">
          <div className="mb-8">
            <h2 className="text-[26px] font-bold tracking-tight text-[#101B4D]">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-[#5B6485] leading-relaxed">
              {panelSubtitle}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="portal-login-email"
                className="block text-[13px] font-semibold text-[#101B4D] mb-2"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E7899]"
                />
                <input
                  id="portal-login-email"
                  type="email"
                  placeholder={emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DCE2F7] bg-white pl-10 pr-3.5 text-sm text-[#101B4D] placeholder:text-[#8A94B2] transition-all focus:border-[#1645D8] focus:outline-none focus:ring-2 focus:ring-[#1645D8]/15"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="portal-login-password"
                className="block text-[13px] font-semibold text-[#101B4D] mb-2"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E7899]"
                />
                <input
                  id="portal-login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DCE2F7] bg-white pl-10 pr-10 text-sm text-[#101B4D] placeholder:text-[#8A94B2] transition-all focus:border-[#1645D8] focus:outline-none focus:ring-2 focus:ring-[#1645D8]/15"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7899] transition-colors hover:text-[#101B4D]"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              isLoading={isLoading}
              className="h-11 w-full rounded-xl bg-[#1645D8] hover:bg-[#1239B5] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              Login
            </Button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#EAEEF9] flex items-center gap-3">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FF] text-[#1645D8]">
              <ShieldCheck size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#101B4D]">{panelTitle}</p>
              <p className="text-xs text-[#647091]">
                Use only approved Food4Campus credentials.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
