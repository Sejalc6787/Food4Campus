import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { TenantProvider } from "@/lib/whitelabel";
import { getTenantConfig, tenantToCSSVars } from "@/lib/whitelabel";
import { Toaster } from "sonner";
import { DomainTitle } from "@/components/layout/domain-title";

const tenant = getTenantConfig();

function getPanelTitle(host: string | null) {
  const normalizedHost = host?.split(":")[0]?.toLowerCase();
  if (normalizedHost === "adminpanel.dharfar.com") {
    return `${tenant.branding.appName} - Admin Panel`;
  }
  if (normalizedHost === "restaurant.dharfar.com") {
    return `${tenant.branding.appName} - Restaurant Panel`;
  }
  return `${tenant.branding.appName} - Restaurant Panel`;
}

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const title = getPanelTitle(headerStore.get("host"));

  return {
    title,
    description: `${tenant.branding.appName} restaurant management platform`,
    manifest: "/manifest.json",
    icons: {
      icon: [
        { url: tenant.branding.logo.favicon, sizes: "any" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cssVars = tenantToCSSVars(tenant);

  return (
    <html lang={tenant.locale.defaultLanguage}>
      <body
        className="font-display antialiased bg-bg-light text-text-primary"
        style={cssVars as React.CSSProperties}
      >
        <TenantProvider tenant={tenant}>
          <DomainTitle />
          {children}
          <Toaster position="top-right" richColors closeButton />
        </TenantProvider>
      </body>
    </html>
  );
}
