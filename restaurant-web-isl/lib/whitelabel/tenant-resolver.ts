// ============================================================
// Tenant Resolver — resolves config from env or API
// ============================================================

import type { TenantConfig } from "./types";
import { defaultTenant } from "./default-tenant";

const tenantRegistry: Record<string, TenantConfig> = {
  "dharfar": defaultTenant,
};

/**
 * Get the current tenant config.
 * Priority: NEXT_PUBLIC_TENANT_ID env -> fallback to default template tenant.
 */
export function getTenantConfig(slug?: string): TenantConfig {
  const tenantSlug = slug ?? defaultTenant.slug;
  return tenantRegistry[tenantSlug] ?? defaultTenant;
}

/**
 * Generate CSS custom properties from tenant colors & typography.
 * Uses `--tenant-*` namespace so they don't clash with the
 * `@theme inline` Tailwind tokens in globals.css.
 */
export function tenantToCSSVars(tenant: TenantConfig): Record<string, string> {
  return {
    "--tenant-primary": tenant.colors.primary,
    "--tenant-primary-dark": tenant.colors.primaryDark,
    "--tenant-primary-light": tenant.colors.primaryLight,
    "--tenant-secondary": tenant.colors.secondary,
    "--tenant-accent": tenant.colors.accent,
    "--tenant-success": tenant.colors.success,
    "--tenant-danger": tenant.colors.danger,
    "--tenant-warning": tenant.colors.warning,
    "--tenant-info": tenant.colors.info,
    "--tenant-bg-light": tenant.colors.backgroundLight,
    "--tenant-bg-dark": tenant.colors.backgroundDark,
    "--tenant-surface-light": tenant.colors.surfaceLight,
    "--tenant-surface-dark": tenant.colors.surfaceDark,
    "--tenant-text-primary": tenant.colors.textPrimary,
    "--tenant-text-secondary": tenant.colors.textSecondary,
    "--tenant-border-light": tenant.colors.borderLight,
    "--tenant-border-dark": tenant.colors.borderDark,
    "--tenant-font-display": `"${tenant.typography.fontFamily}", sans-serif`,
    "--tenant-font-body": `"${tenant.typography.fontFamilySecondary}", sans-serif`,
    "--tenant-radius-sm": tenant.typography.borderRadius.sm,
    "--tenant-radius-md": tenant.typography.borderRadius.md,
    "--tenant-radius-lg": tenant.typography.borderRadius.lg,
    "--tenant-radius-xl": tenant.typography.borderRadius.xl,
    "--tenant-radius-full": tenant.typography.borderRadius.full,
  };
}
