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
    <div className="min-h-screen flex">
      <div
        className="hidden lg:flex lg:w-1/2 items-center justify-center p-12"
        style={{ background: `linear-gradient(135deg, ${tenant.colors.primary}, ${tenant.colors.primaryDark})` }}
      >
        <div className="text-white max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <BrandLogo
              src={tenant.branding.logo.dark}
              alt={`${tenant.branding.appName} logo`}
              size={72}
              className="ring-1 ring-white/20"
              priority
            />
            <h1 className="text-3xl font-extrabold">{tenant.branding.appName}</h1>
          </div>
          <p className="text-xl font-semibold mb-3">{panelTitle}</p>
          <p className="text-white/70">{panelSubtitle}</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <BrandLogo
              src={tenant.branding.logo.light}
              alt={`${tenant.branding.appName} logo`}
              size={44}
              priority
            />
            <span className="text-xl font-bold">{tenant.branding.appName}</span>
          </div>

          <h2 className="text-2xl font-bold mb-1">Welcome back</h2>
          <p className="text-text-secondary text-sm mb-8">{panelSubtitle}</p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-danger/10 text-danger text-sm font-medium">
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
              required
            />
            <div className="w-full">
              <label className="block text-sm font-medium text-text-primary mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary">
                  <KeyRound size={18} />
                </div>
                <input
                  className="w-full rounded-lg border border-border-light bg-surface-light px-3 py-2.5 pl-10 pr-10 text-sm text-text-primary placeholder:text-text-secondary/60 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary transition-colors hover:text-text-primary"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button type="submit" isLoading={isLoading} className="w-full">
              Login
            </Button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-8 rounded-xl border border-border-light bg-surface-light px-4 py-3 text-left transition-colors hover:bg-bg-light w-full"
          >
            <ShieldCheck size={18} className="mb-2 text-primary" />
            <p className="text-sm font-semibold">{panelTitle}</p>
            <p className="text-xs text-text-secondary">Use only approved Food4Campus credentials.</p>
          </button>
        </div>
      </div>
    </div>
  );
}
