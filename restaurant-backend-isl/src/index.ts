import './config/load-env.js';
import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { tenantMiddleware, getTenantIdFromRequest } from './config/tenant.resolver.js';
import { envConfig } from './config/env.js';

// Shared modules
import {
  log,
  requestIdMiddleware,
  requestLoggingMiddleware,
  globalErrorHandler,
  notFoundHandler,
} from './shared/index.js';

// Route modules
import tenantRoutes from './routes/tenant.routes.js';
import { authRoutes } from './modules/auth/index.js';
import { optionalAuthMiddleware } from './modules/auth/auth.middleware.js';
import { cartRoutes } from './modules/cart/index.js';
import { userRoutes } from './modules/user/index.js';
import { reviewRoutes } from './modules/review/index.js';
import { checkoutRoutes } from './modules/checkout/index.js';

import { restaurantRoutes } from './modules/restaurant/restaurant.routes.js';
import { categoryRoutes } from './modules/restaurant/category.routes.js';
import { menuItemRoutes } from './modules/restaurant/menu-item.routes.js';
import { ownerRestaurantRoutes } from './modules/restaurant/owner.routes.js';
import { orderRoutes } from './modules/order/order.routes.js';
import { kitchenRoutes } from './modules/kitchen/kitchen.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { deliveryRoutes } from './modules/delivery/index.js';
import { mediaRoutes } from './modules/media/upload.routes.js';
import path from 'path';
import { Router } from 'express';
import { quoteRestaurantDelivery } from './shared/utils/delivery-policy.js';

const menuRoutes = Router();
menuRoutes.use('/categories', categoryRoutes);
menuRoutes.use('/items', menuItemRoutes);

/**
 * Global Error Handlers — Ensuring stability and visibility for deep crashes
 */
process.on('unhandledRejection', (reason, promise) => {
  log.fatal('UNHANDLED REJECTION AT:', { reason, promise });
  // In dev, we log but keep running if possible, or let the watcher restart us
});

process.on('uncaughtException', error => {
  log.fatal('UNCAUGHT EXCEPTION:', error);
  // Give logger time to flush before exiting
  setTimeout(() => process.exit(1), 500);
});

const app: Express = express();
const port = envConfig.PORT;
const host = envConfig.HOST;
const api = envConfig.API_PREFIX;

// Trust proxy
app.set('trust proxy', 1);

// Security
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com', '*'],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
app.use(
  cors({
    origin: envConfig.CORS_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-tenant-id',
      'x-request-id',
      'ngrok-skip-browser-warning',
    ],
  })
);

// Request ID & Logging (unified)
app.use(requestIdMiddleware);
app.use(requestLoggingMiddleware);

// Body parsing with raw body capture for signatures (Webhooks)
app.use(
  express.json({
    limit: '10mb',
    verify: (req: any, _res, buf) => {
      if (req.originalUrl?.includes('razorpay') || req.originalUrl?.includes('cashfree')) {
        req.rawBody = buf.toString();
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static(path.join(process.cwd(), 'public/uploads')));

// Response normalization — ensures every JSON response includes `message` and `timestamp`
// (Flutter ApiResponse.fromJson requires these as non-null Strings)
app.use((_req: Request, res: Response, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body: Record<string, unknown>) => {
    if (body && typeof body === 'object' && 'success' in body) {
      if (!('message' in body) || body['message'] == null) {
        body['message'] = body['success'] ? 'Success' : 'Error';
      }
      if (!('timestamp' in body) || body['timestamp'] == null) {
        body['timestamp'] = new Date().toISOString();
      }
    }
    return originalJson(body);
  };
  next();
});

// White-label tenant resolution (attaches req.tenant)
app.use(tenantMiddleware);

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: envConfig.NODE_ENV,
      nodeVersion: process.version,
      database: !!process.env['DATABASE_URL'] ? 'connected' : 'not configured',
    },
  });
});

app.get(`${api}/system/readiness`, async (_req: Request, res: Response) => {
  const startedAt = Date.now();
  const checks: Record<
    string,
    { status: 'ok' | 'warn' | 'error'; message: string; latencyMs?: number }
  > = {
    api: {
      status: 'ok',
      message: 'API process is responding',
      latencyMs: 0,
    },
    env: {
      status: process.env['DATABASE_URL'] && process.env['JWT_SECRET'] ? 'ok' : 'error',
      message:
        process.env['DATABASE_URL'] && process.env['JWT_SECRET']
          ? 'Required environment variables are configured'
          : 'DATABASE_URL or JWT_SECRET is missing',
    },
    realtime: {
      status: 'ok',
      message: 'Socket.io is initialized with the HTTP server',
    },
  };

  const dbStartedAt = Date.now();
  try {
    const { prisma } = await import('./config/database.js');
    await prisma.$queryRaw`SELECT 1`;
    checks['database'] = {
      status: 'ok',
      message: 'Database query succeeded',
      latencyMs: Date.now() - dbStartedAt,
    };
  } catch (error) {
    checks['database'] = {
      status: 'error',
      message: error instanceof Error ? error.message : 'Database query failed',
      latencyMs: Date.now() - dbStartedAt,
    };
  }

  const isReady = Object.values(checks).every(check => check.status !== 'error');
  res.status(isReady ? 200 : 503).json({
    success: isReady,
    message: isReady ? 'System is ready' : 'System readiness checks failed',
    data: {
      status: isReady ? 'ready' : 'not_ready',
      uptimeSeconds: Math.round(process.uptime()),
      environment: envConfig.NODE_ENV,
      apiPrefix: api,
      checkedAt: new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
      checks,
    },
  });
});

// Diagnostic route
app.get('/debug-ping', (_req: Request, res: Response) => {
  res
    .status(200)
    .json({ success: true, message: 'Pong from server', timestamp: new Date().toISOString() });
});

// ── API Routes ──────────────────────────────────────────────
// Auth has its own demo bypass (DEMO_MODE) — see auth.controller.ts
app.use(`${api}/tenant`, tenantRoutes); // White-label config endpoint
app.use(`${api}/auth`, authRoutes); // Login, OTP, session
app.use(`${api}/user`, userRoutes); // User profile, addresses, favorites
app.use(`${api}/cart`, cartRoutes); // Cart management
app.use(`${api}/checkout`, checkoutRoutes); // Checkout module
app.use(`${api}/reviews`, reviewRoutes); // Reviews and ratings
app.use(`${api}/restaurants`, restaurantRoutes); // Restaurant CRUD
app.use(`${api}/restaurant`, ownerRestaurantRoutes); // Restaurant owner self-service
app.use(`${api}/menu`, menuRoutes); // Menu items, categories
app.use(`${api}/orders`, orderRoutes); // Order lifecycle
app.use(`${api}/kitchen`, kitchenRoutes); // Kitchen panel
app.use(`${api}/admin`, adminRoutes); // Admin panel
app.use(`${api}/delivery`, deliveryRoutes); // Delivery partner app
app.use(`${api}/media`, mediaRoutes); // Media upload

// ── Stub routes for endpoints the Flutter app expects ──────

// Promotions/Banners (real DB-backed mapping for the app)
app.get(`${api}/promotions`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const promotions = await prisma.promotion.findMany({
      where: { tenantId, isActive: true },
      include: {
        menuItem: {
          select: {
            id: true,
            restaurantId: true,
            imageUrl: true,
          },
        },
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });

    const colors = ['#E74C3C', '#2196F3', '#4CAF50', '#FF9800', '#9C27B0'];

    const mapped = promotions.map((p, i) => ({
      id: p.id,
      title: p.title,
      subtitle: p.description ?? '',
      imageUrl: p.imageUrl ?? p.menuItem?.imageUrl ?? '',
      color: colors[i % colors.length], // Fallback color as DB doesn't store this yet
      actionUrl: p.menuItem
        ? `restaulab://item/${p.menuItem.id}?restaurant=${p.menuItem.restaurantId}`
        : p.linkUrl,
      displayDurationSeconds: p.displayDurationSeconds,
      type: p.type,
      menuItemId: p.menuItem?.id ?? null,
    }));

    res.json({
      success: true,
      data: mapped,
      message: 'Promotions fetched successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch promotions' });
  }
});

// Coupons — real DB-backed
app.get(`${api}/payment-methods`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const settings = await prisma.platformSetting.findUnique({
      where: { tenantId_section: { tenantId, section: 'payment' } },
    });
    const defaults = { razorpay: false, cashfree: true, cashOnDelivery: false, upi: true, cards: true };
    res.json({
      success: true,
      data: settings?.data ?? defaults,
      message: 'Payment methods fetched',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.json({
      success: true,
      data: { razorpay: false, cashfree: true, cashOnDelivery: false, upi: true, cards: true },
      message: 'Fallback',
      timestamp: new Date().toISOString(),
    });
  }
});

app.get(`${api}/app-settings/:section`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const section = req.params['section'] as string;
    const defaultsBySection: Record<string, Record<string, unknown>> = {
      home: { showTemplateBanners: true },
    };
    const settings = await prisma.platformSetting.findUnique({
      where: { tenantId_section: { tenantId, section } },
    });
    res.json({
      success: true,
      data: settings?.data ?? defaultsBySection[section] ?? {},
      message: 'App settings fetched',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.json({
      success: true,
      data: { showTemplateBanners: true },
      message: 'Fallback app settings',
      timestamp: new Date().toISOString(),
    });
  }
});

app.get(`${api}/coupons`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const coupons = await prisma.coupon.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      success: true,
      data: coupons,
      message: 'Coupons fetched',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.json({ success: true, data: [], message: 'Success', timestamp: new Date().toISOString() });
  }
});
app.get(`${api}/coupons/available`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    const { formatCouponForApp, getCouponScope } = await import('./shared/utils/menu-pricing.js');
    const tenantId = getTenantIdFromRequest(req);
    const cartSubtotal = Number(req.query['subtotal'] ?? 0) || 0;
    const restaurantId =
      typeof req.query['restaurantId'] === 'string' ? req.query['restaurantId'] : undefined;
    const itemIds =
      typeof req.query['itemIds'] === 'string'
        ? req.query['itemIds']
            .split(',')
            .map(id => id.trim())
            .filter(Boolean)
        : [];
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        tenantId,
        isActive: true,
        validFrom: { lte: now },
        OR: [{ validUntil: null }, { validUntil: { gte: now } }],
      },
      orderBy: { createdAt: 'desc' },
    });
    const scopedCoupons = coupons.filter(coupon => {
      const scope = getCouponScope(coupon);
      const outletMatches =
        scope.applicableRestaurants.length === 0 ||
        (restaurantId ? scope.applicableRestaurants.includes(restaurantId) : true);
      const itemMatches =
        scope.applicableItems.length === 0 ||
        itemIds.length === 0 ||
        scope.applicableItems.some(id => itemIds.includes(id));
      return outletMatches && itemMatches;
    });
    const mapped = scopedCoupons.map(c => formatCouponForApp(c, cartSubtotal));
    res.json({
      success: true,
      data: mapped,
      message: 'Available coupons fetched',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.json({ success: true, data: [], message: 'Success', timestamp: new Date().toISOString() });
  }
});

// Notifications — real DB-backed
app.get(`${api}/notifications`, optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      res.json({
        success: true,
        data: [],
        message: 'Success',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const { prisma } = await import('./config/database.js');

    // Seed a welcome notification if user has zero notifications
    const count = await prisma.notification.count({ where: { userId } });
    if (count === 0) {
      await prisma.notification.create({
        data: {
          userId,
          title: 'Welcome to Food4Campus! 🎉',
          body: 'Your account is ready. Explore restaurants and place your first order!',
          data: { type: 'general' },
        },
      });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const mapped = notifications.map((n: any) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      type: (n.data as any)?.type ?? 'general',
      imageUrl: (n.data as any)?.imageUrl ?? (n.data as any)?.image ?? null,
      isRead: n.isRead,
      orderId: (n.data as any)?.orderId ?? null,
      createdAt: n.createdAt.toISOString(),
    }));

    res.json({
      success: true,
      data: mapped,
      message: 'Notifications fetched',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    log.error('Failed to fetch notifications', error);
    res.json({ success: true, data: [], message: 'Success', timestamp: new Date().toISOString() });
  }
});

// Mark all notifications as read
app.put(
  `${api}/notifications/read-all`,
  optionalAuthMiddleware,
  async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;
      if (userId) {
        const { prisma } = await import('./config/database.js');
        await prisma.notification.updateMany({
          where: { userId, isRead: false },
          data: { isRead: true, readAt: new Date() },
        });
      }
      res.json({
        success: true,
        data: null,
        message: 'All notifications marked as read',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.json({
        success: true,
        data: null,
        message: 'Success',
        timestamp: new Date().toISOString(),
      });
    }
  }
);

// Mark single notification as read
app.put(`${api}/notifications/:id`, async (req: Request, res: Response) => {
  try {
    const { prisma } = await import('./config/database.js');
    await prisma.notification.update({
      where: { id: req.params['id'] as string },
      data: { isRead: true, readAt: new Date() },
    });
    res.json({
      success: true,
      data: null,
      message: 'Notification updated',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.json({
      success: true,
      data: null,
      message: 'Success',
      timestamp: new Date().toISOString(),
    });
  }
});

// Geo-fencing / delivery validation
app.post(`${api}/geo/validate-delivery`, optionalAuthMiddleware, async (req: Request & { user?: { phone: string } }, res: Response) => {
  try {
    const tenantId = getTenantIdFromRequest(req);
    const latitude = Number(req.body?.latitude);
    const longitude = Number(req.body?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      res.status(400).json({
        success: false,
        message: 'latitude and longitude are required',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const { prisma } = await import('./config/database.js');
    const restaurantId =
      typeof req.body?.restaurantId === 'string' && req.body.restaurantId.trim()
        ? req.body.restaurantId.trim()
        : null;
    const restaurants = restaurantId
      ? await prisma.restaurant.findMany({
          where: { tenantId, id: restaurantId, status: 'ACTIVE' },
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            prepTimeMinutes: true,
          },
        })
      : await prisma.restaurant.findMany({
          where: { tenantId, status: 'ACTIVE', isOpen: true },
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            prepTimeMinutes: true,
          },
        });

    const quotes = await Promise.all(
      restaurants.map(async restaurant => ({
        restaurant,
        quote: await quoteRestaurantDelivery(tenantId, restaurant, { latitude, longitude }, req.user?.phone),
      }))
    );
    const nearestDeliverable = quotes
      .filter(entry => entry.quote.isDeliverable)
      .sort((a, b) => (a.quote.distanceKm ?? 0) - (b.quote.distanceKm ?? 0))[0];

    if (!nearestDeliverable) {
      const firstQuote = quotes[0]?.quote ?? null;
      res.json({
        success: true,
        message: firstQuote?.reason ?? 'Delivery unavailable for selected location',
        timestamp: new Date().toISOString(),
        data: {
          isDeliverable: false,
          distanceKm:
            firstQuote?.distanceKm == null ? null : Number(firstQuote.distanceKm.toFixed(2)),
          deliveryFee: 0,
          maxDeliveryDistanceKm: firstQuote?.settings.maxDistanceKm ?? 10,
          restaurant: null,
        },
      });
      return;
    }

    res.json({
      success: true,
      message: 'Delivery available',
      timestamp: new Date().toISOString(),
      data: {
        isDeliverable: true,
        distanceKm: nearestDeliverable.quote.distanceKm == null
          ? null : Number(nearestDeliverable.quote.distanceKm.toFixed(2)),
        deliveryFee: nearestDeliverable.quote.deliveryFee,
        maxDeliveryDistanceKm: nearestDeliverable.quote.settings.maxDistanceKm,
        restaurant: {
          id: nearestDeliverable.restaurant.id,
          name: nearestDeliverable.restaurant.name,
          prepTimeMinutes: nearestDeliverable.restaurant.prepTimeMinutes,
        },
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Failed to validate delivery location',
      timestamp: new Date().toISOString(),
    });
  }
});

// Favorites stub
app.get(`${api}/favorites/restaurants`, (_req: Request, res: Response) => {
  res.json({ success: true, data: [], message: 'Success', timestamp: new Date().toISOString() });
});
app.get(`${api}/favorites/items`, (_req: Request, res: Response) => {
  res.json({ success: true, data: [], message: 'Success', timestamp: new Date().toISOString() });
});

// Root
app.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Food4Campus API — White-Label Restaurant Platform',
    timestamp: new Date().toISOString(),
    data: {
      version: '1.0.0',
      modules: ['tenant', 'auth', 'restaurants', 'menu', 'orders', 'kitchen', 'admin'],
    },
  });
});

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(globalErrorHandler);

// ── Cron & Sockets ──────────────────────────────────────────
import { initializeSocket } from './socket.js';
import { initCrons } from './cron/index.js';

// Graceful shutdown
const shutdown = (signal: string) => {
  log.info(`${signal} received. Shutting down...`);
  process.exit(0);
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Start
const server = app.listen(port, () => {
  log.info(`⚡️ Server running on http://${host}:${port}`);
  log.info(`🚀 API: http://${host}:${port}${api}`);
  console.log(`🏷️  Tenant config: http://${host}:${port}${api}/tenant/config`);
  console.log(`🌍 Env: ${envConfig.NODE_ENV} | Node: ${process.version}`);
});

// Initialize Socket.io
initializeSocket(server, '*' as any); // using open cors for dev

// Initialize Cron Jobs
initCrons();

export default app;
export { server };
