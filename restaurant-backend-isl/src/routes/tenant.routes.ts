import { Router, type Request, type Response } from 'express';
import type { TenantRequest } from '../config/tenant.resolver.js';

const router = Router();

/**
 * GET /api/v1/tenant/config
 * Returns the resolved tenant configuration for the current request.
 * This is consumed by web and mobile clients to hydrate theme & features.
 */
router.get('/config', (req: Request, res: Response) => {
  const tenantReq = req as TenantRequest;
  const { tenant } = tenantReq;

  res.json({
    status: 'success',
    data: {
      tenantId: tenant.tenantId,
      slug: tenant.slug,
      branding: tenant.branding,
      colors: tenant.colors,
      typography: tenant.typography,
      features: tenant.features,
      locale: tenant.locale,
    },
  });
});

export default router;
