// ============================================================
// Tenant Resolver — resolves tenant config from request
// Supports: header, subdomain, query param, or env default
// ============================================================

import type { Request, Response, NextFunction } from 'express';
import type { TenantConfig } from './whitelabel.types.js';
import { defaultTenant } from './tenants/default.js';

// Registry of all tenants — add new white-label clients here
const tenantRegistry: Record<string, TenantConfig> = {
  'dharfar': defaultTenant,
  // Example: Add more tenants
  // 'client-a': clientATenant,
  // 'client-b': clientBTenant,
};

export const DEFAULT_TENANT_ID = defaultTenant.tenantId;

/**
 * Resolves a TenantConfig by slug.
 * Falls back to the default tenant if not found.
 */
export function resolveTenant(slug: string): TenantConfig {
  return tenantRegistry[slug] ?? defaultTenant;
}

function normalizeTenantSlug(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'localhost' || trimmed === '127' || trimmed === '0') {
    return undefined;
  }
  return trimmed;
}

/**
 * Returns all registered tenant slugs.
 */
export function getAllTenantSlugs(): string[] {
  return Object.keys(tenantRegistry);
}

export function getTenantIdFromRequest(req: Request): string {
  const tenant = (req as TenantRequest).tenant;
  return tenant?.tenantId ?? process.env['TENANT_ID'] ?? DEFAULT_TENANT_ID;
}

/**
 * Express middleware: attaches tenant config to `req.tenant`.
 *
 * Resolution order:
 * 1. `x-tenant-id` header
 * 2. Subdomain (e.g., client.example.com)
 * 3. `?tenant=` query param
 * 4. TENANT_ID env variable
 * 5. Default tenant
 */
export function tenantMiddleware(req: Request, _res: Response, next: NextFunction) {
  const fromHeader = normalizeTenantSlug(req.headers['x-tenant-id'] as string | undefined);
  const fromSubdomain = normalizeTenantSlug(req.hostname?.split('.')[0]);
  const fromQuery = normalizeTenantSlug(req.query['tenant'] as string | undefined);
  const fromEnv = normalizeTenantSlug(process.env['TENANT_ID']);

  const slug = fromHeader ?? fromQuery ?? fromEnv ?? fromSubdomain ?? defaultTenant.slug;
  const tenant = resolveTenant(slug);

  // Attach to request object
  (req as TenantRequest).tenant = tenant;

  next();
}

/**
 * Extended Request type with tenant config attached.
 */
export interface TenantRequest extends Request {
  tenant: TenantConfig;
}
