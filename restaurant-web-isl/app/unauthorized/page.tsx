"use client";

import { Button } from "@/components/ui";
import { ShieldOff } from "lucide-react";
import Link from "next/link";
import { useAuthStore } from "@/lib/stores/auth-store";
import { getDefaultRouteForRole } from "@/lib/auth/role-routes";

export default function UnauthorizedPage() {
  const user = useAuthStore((state) => state.user);
  const fallbackHref = getDefaultRouteForRole(user?.role);

  return (
    <div className="min-h-screen bg-bg-light flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-6">
          <ShieldOff size={40} className="text-danger" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
        <p className="text-text-secondary mb-8">
          You don&apos;t have permission to access this page. Please contact your administrator if you believe this is an error.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/login">
            <Button variant="outline">Sign In</Button>
          </Link>
          {user && fallbackHref !== "/unauthorized" && (
            <Link href={fallbackHref}>
              <Button variant="outline">Open My Panel</Button>
            </Link>
          )}
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
