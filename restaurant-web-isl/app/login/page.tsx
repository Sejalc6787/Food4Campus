import { Suspense } from "react";
import { headers } from "next/headers";
import { PortalLogin } from "@/components/auth/portal-login";

function getPortalMode(host: string | null) {
  const normalizedHost = host?.split(":")[0]?.toLowerCase();
  return normalizedHost === "adminpanel.dharfar.com" ? "admin" : "restaurant";
}

export default async function LoginPage() {
  const headerStore = await headers();
  const mode = getPortalMode(headerStore.get("host"));

  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-light flex items-center justify-center">Loading...</div>}>
      <PortalLogin mode={mode} />
    </Suspense>
  );
}
