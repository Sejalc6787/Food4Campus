"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { useTenant } from "@/lib/whitelabel";
import { useAuthStore, type UserRole } from "@/lib/stores/auth-store";
import { getDefaultRouteForRole } from "@/lib/auth/role-routes";
import { BrandLogo } from "@/components/brand-logo";

type PortalLoginMode = "admin" | "restaurant";

function resolvePostLoginRoute(redirect: string | null, role?: UserRole | string | null): string {
  const fallback = getDefaultRouteForRole(role);
  if (!redirect) return fallback;
  if (!redirect.startsWith("/") || redirect.startsWith("//")) return fallback;
  if (
    redirect === "/" ||
    redirect === "/login" ||
    redirect === "/admin/login" ||
    redirect === "/unauthorized"
  ) {
    return fallback;
  }
  return redirect;
}

export function PortalLogin({ mode = "restaurant" }: { mode?: PortalLoginMode }) {
  const tenant = useTenant();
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
      {/* Left Branded Section (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12 xl:p-16">
        <div className="relative z-10 max-w-md text-white">
          <div className="inline-flex items-center rounded-2xl bg-white/95 px-5 py-3 shadow-[0_18px_45px_-12px_rgba(16,27,77,0.45)] ring-1 ring-white/70 mb-8">
            <BrandLogo
              src="/branding/food4campus-admin-logo.png"
              alt={`${tenant.branding.appName} logo`}
              size={58}
              variant="horizontal"
              className="!px-0 !py-0 !bg-transparent"
              priority
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-sm border border-white/20 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#FFD2B8] uppercase mb-4">
            <span className="h-2 w-2 rounded-full bg-[#FF8A3D]" />
            Campus Food-Tech Platform
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-3">
            {panelTitle}
          </h1>
          <p className="text-base leading-relaxed text-white/85 mb-8">
            {panelDescription}
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs font-medium text-white/90">
            <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3.5 py-2.5">
              Live Order Sync
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3.5 py-2.5">
              Campus Dispatch Ready
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Branded Header */}
      <div className="lg:hidden relative bg-gradient-to-r from-[#101B4D] via-[#1645D8] to-[#1E52E8] px-6 py-5 text-white shadow-md">
        <div className="flex items-center justify-between gap-4 max-w-md mx-auto">
          <div className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5 shadow-sm">
            <BrandLogo
              src="/branding/food4campus-admin-logo.png"
              alt={`${tenant.branding.appName} logo`}
              size={38}
              variant="horizontal"
              className="!px-0 !py-0 !bg-transparent"
              priority
            />
          </div>
          <span className="rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold text-[#FFD2B8]">
            {panelTitle}
          </span>
        </div>
      </div>

      {/* Right Login Form Section */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md rounded-2xl bg-white/88 backdrop-blur-md border border-white/90 shadow-[0_24px_60px_-15px_rgba(16,27,77,0.18)] p-6 sm:p-9">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#101B4D] mb-1.5">
              Welcome back
            </h2>
            <p className="text-sm text-[#5B6485]">{panelSubtitle}</p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl border border-danger/25 bg-danger/10 text-danger text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder={emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail size={18} />}
              className="border-[#DCE2F7] bg-white/95 text-[#101B4D] focus:border-[#1645D8] focus:ring-[#1645D8]/25"
              required
            />
            <div className="w-full">
              <label className="block text-sm font-semibold text-[#101B4D] mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6485]">
                  <KeyRound size={18} />
                </div>
                <input
                  className="w-full rounded-xl border border-[#DCE2F7] bg-white/95 px-3 py-2.5 pl-10 pr-10 text-sm text-[#101B4D] placeholder:text-[#5B6485]/60 transition-all focus:border-[#1645D8] focus:outline-none focus:ring-3 focus:ring-[#1645D8]/20"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B6485] transition-colors hover:text-[#101B4D]"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              isLoading={isLoading}
              className="w-full h-11 rounded-xl bg-[#1645D8] hover:bg-[#101B4D] text-white font-semibold shadow-md shadow-[#1645D8]/25 transition-all"
            >
              Login
            </Button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-6 rounded-xl border border-[#DCE2F7] bg-[#F4F6FF]/85 px-4 py-3.5 text-left transition-colors hover:bg-[#F4F6FF] w-full flex items-start gap-3"
          >
            <div className="mt-0.5 rounded-lg bg-[#1645D8]/10 p-2 text-[#1645D8]">
              <ShieldCheck size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#101B4D]">{panelTitle}</p>
              <p className="text-xs text-[#5B6485] mt-0.5">
                Use only approved Food4Campus credentials.
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
