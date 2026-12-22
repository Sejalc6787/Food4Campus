import { Suspense } from "react";
import { PortalLogin } from "@/components/auth/portal-login";

export default function RestaurantEntryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-light flex items-center justify-center">Loading...</div>}>
      <PortalLogin mode="restaurant" />
    </Suspense>
  );
}
