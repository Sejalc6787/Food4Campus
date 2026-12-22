/**
 * Demo Routes
 * 
 * When DEMO_MODE is enabled, this router is mounted BEFORE the real routes.
 * It intercepts requests from demo users (JWT sub starting with "demo-")
 * and returns mock data, so no database is needed.
 *
 * Auth routes are NOT handled here — they live in auth.controller.ts.
 */

import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.js';
import { getTenantIdFromRequest } from '../config/tenant.resolver.js';
import {
  demoRestaurants,
  demoCategories,
  demoMenuItems,
  buildDemoUser,
  demoAddresses,
  demoOrders,
  emptyCart,
  demoReviews,
  demoFavorites,
  demoNotifications,
  demoCoupons,
} from '../config/demo-data.js';

const router = Router();

// ── Helpers ─────────────────────────────────────────────────────────────────
const ok = (res: Response, data: any, message = 'Success') =>
  res.json({ success: true, message, data, timestamp: new Date().toISOString() });

const paginated = (res: Response, items: any[], message = 'Success') =>
  res.json({
    success: true,
    message,
    data: items,
    meta: { total: items.length, page: 1, limit: 20, totalPages: 1 },
    timestamp: new Date().toISOString(),
  });

function getDemoUserId(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  try {
    const payload: any = jwt.verify(auth.substring(7), envConfig.JWT_SECRET);
    if (payload.sub?.startsWith('demo-')) return payload.sub;
  } catch { /* ignore */ }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
//  RESTAURANTS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/restaurants', (_req, res) =>
  paginated(res, demoRestaurants, 'Restaurants fetched'));

router.get('/restaurants/nearby', (_req, res) =>
  paginated(res, demoRestaurants, 'Nearby restaurants'));

router.get('/restaurants/search', (req, res) => {
  const q = ((req.query['q'] || req.query['query']) as string || '').toLowerCase();
  const results = demoRestaurants.filter(
    r => r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q),
  );
  return paginated(res, results, 'Search results');
});

router.get('/restaurants/:id', (req, res) => {
  const r = demoRestaurants.find(r => r.id === req.params.id);
  if (!r) return res.status(404).json({ success: false, message: 'Restaurant not found' });
  return ok(res, r, 'Restaurant details');
});

router.get('/restaurants/:id/menu', (req, res) => {
  const id = req.params.id;
  const categories = (demoCategories[id] || []).map(cat => ({
    ...cat,
    items: (demoMenuItems[id] || []).filter(i => i.categoryId === cat.id),
  }));
  return ok(res, { restaurantId: id, categories }, 'Menu fetched');
});

router.get('/restaurants/:id/reviews', (_req, res) =>
  paginated(res, [], 'Reviews fetched'));

// ═══════════════════════════════════════════════════════════════════════════
//  MENU
// ═══════════════════════════════════════════════════════════════════════════
router.get('/menu/categories', (_req, res) => {
  const all = Object.values(demoCategories).flat();
  return paginated(res, all, 'Categories fetched');
});

router.get('/menu/items', (req, res) => {
  const restaurantId = req.query['restaurantId'] as string;
  const items = restaurantId ? (demoMenuItems[restaurantId] || []) : Object.values(demoMenuItems).flat();
  return paginated(res, items, 'Items fetched');
});

// ═══════════════════════════════════════════════════════════════════════════
//  USER / ADDRESSES / FAVORITES
// ═══════════════════════════════════════════════════════════════════════════
router.get('/user/profile', (req, res) => {
  const uid = getDemoUserId(req);
  if (!uid) return res.status(401).json({ success: false, message: 'Not authenticated' });
  return ok(res, buildDemoUser(uid, '+910000000000'));
});

router.put('/user/profile', (req, res) => {
  const uid = getDemoUserId(req);
  if (!uid) return res.status(401).json({ success: false, message: 'Not authenticated' });
  return ok(res, { ...buildDemoUser(uid, '+910000000000'), ...req.body }, 'Profile updated');
});

router.get('/user/addresses', (_req, res) =>
  ok(res, demoAddresses, 'Addresses fetched'));

router.post('/user/addresses', (req, res) =>
  ok(res, { id: `addr-${Date.now()}`, ...req.body, createdAt: new Date().toISOString() }, 'Address added'));

router.put('/user/addresses/:id', (req, res) =>
  ok(res, { id: req.params.id, ...req.body, updatedAt: new Date().toISOString() }, 'Address updated'));

router.delete('/user/addresses/:id', (_req, res) =>
  ok(res, null, 'Address deleted'));

router.put('/user/addresses/:id/default', (req, res) =>
  ok(res, { id: req.params.id, isDefault: true }, 'Default address set'));

router.get('/favorites/restaurants', (_req, res) =>
  ok(res, demoFavorites, 'Favorites fetched'));

router.post('/favorites/restaurants/:id', (req, res) =>
  ok(res, { restaurantId: req.params.id }, 'Added to favorites'));

router.delete('/favorites/restaurants/:id', (_req, res) =>
  ok(res, null, 'Removed from favorites'));

router.get('/favorites/items', (_req, res) =>
  ok(res, demoFavorites));

router.get('/favorites', (_req, res) =>
  ok(res, demoFavorites));

// ═══════════════════════════════════════════════════════════════════════════
//  CART
// ═══════════════════════════════════════════════════════════════════════════
router.get('/cart', (_req, res) => ok(res, emptyCart(), 'Cart fetched'));
router.post('/cart/items', (req, res) =>
  ok(res, { ...emptyCart(), items: [{ id: `ci-${Date.now()}`, ...req.body }] }, 'Item added'));
router.put('/cart/items/:id', (req, res) =>
  ok(res, { ...emptyCart(), items: [{ id: req.params.id, ...req.body }] }, 'Item updated'));
router.delete('/cart/items/:id', (_req, res) =>
  ok(res, emptyCart(), 'Item removed'));
router.post('/cart/validate', (_req, res) =>
  ok(res, { valid: true, errors: [] }, 'Cart is valid'));

// ═══════════════════════════════════════════════════════════════════════════
//  CHECKOUT
// ═══════════════════════════════════════════════════════════════════════════
router.post('/checkout/calculate', (req, res) => {
  const subtotal = (req.body?.items || []).reduce((sum: number, i: any) => sum + (i.price || 0) * (i.quantity || 1), 0);
  return ok(res, {
    subtotal,
    deliveryFee: 30,
    tax: Math.round(subtotal * 0.05),
    discount: 0,
    total: subtotal + 30 + Math.round(subtotal * 0.05),
  }, 'Checkout calculated');
});

router.post('/checkout/apply-coupon', (req, res) => {
  const coupon = demoCoupons.find(c => c.code === req.body?.code);
  if (!coupon) return res.status(400).json({ success: false, message: 'Invalid coupon code' });
  return ok(res, { coupon, discount: coupon.discountValue }, 'Coupon applied');
});

router.delete('/checkout/coupon', (_req, res) =>
  ok(res, null, 'Coupon removed'));

router.post('/checkout/create-order', (_req, res) => {
  const orderId = `order-demo-${Date.now()}`;
  return ok(res, {
    orderId,
    orderNumber: `ORD-DEMO-${Date.now().toString(36).toUpperCase()}`,
    status: 'confirmed',
    total: 0,
    createdAt: new Date().toISOString(),
  }, 'Order created');
});

router.post('/checkout/payment-intent', (_req, res) =>
  ok(res, { clientSecret: 'demo_secret', paymentMethod: 'COD' }, 'Payment intent created'));

// ═══════════════════════════════════════════════════════════════════════════
//  ORDERS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/orders', (_req, res) => paginated(res, demoOrders, 'Orders fetched'));

router.get('/orders/:id', (req, res) =>
  ok(res, {
    id: req.params.id,
    restaurantId: 'demo-restaurant-1',
    restaurantName: 'Demo Restaurant',
    restaurantImage: '',
    status: 'pending',
    total: 299,
    itemCount: 1,
    items: [],
    subtotal: 249,
    deliveryFee: 30,
    taxAmount: 20,
    discount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }, 'Order details'));

router.get('/orders/:id/track', (req, res) =>
  ok(res, {
    orderId: req.params.id,
    status: 'pending',
    estimatedMinutes: 30,
    deliveryLatitude: null,
    deliveryLongitude: null,
    steps: [
      { title: 'Order Placed', status: 'current', timestamp: new Date().toISOString() },
      { title: 'Order Confirmed', status: 'pending', timestamp: null },
      { title: 'Preparing your Order', status: 'pending', timestamp: null },
      { title: 'Ready for Pickup', status: 'pending', timestamp: null },
      { title: 'Order Picked Up', status: 'pending', timestamp: null },
      { title: 'Order Delivered', status: 'pending', timestamp: null },
    ],
  }, 'Order tracking'));

router.post('/orders/:id/cancel', (req, res) =>
  ok(res, { id: req.params.id, status: 'CANCELLED' }, 'Order cancelled'));

// ═══════════════════════════════════════════════════════════════════════════
//  REVIEWS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/reviews', (_req, res) => paginated(res, demoReviews));
router.get('/reviews/my', (_req, res) => paginated(res, demoReviews));
router.post('/reviews', (req, res) =>
  ok(res, { id: `rev-${Date.now()}`, ...req.body, createdAt: new Date().toISOString() }, 'Review submitted'));

// ═══════════════════════════════════════════════════════════════════════════
//  NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/notifications', (_req, res) =>
  paginated(res, demoNotifications, 'Notifications fetched'));
router.put('/notifications/read-all', (_req, res) =>
  ok(res, null, 'All notifications read'));
router.put('/notifications/:id', (_req, res) =>
  ok(res, null, 'Notification updated'));

// ═══════════════════════════════════════════════════════════════════════════
//  COUPONS / PROMOTIONS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/coupons', (_req, res) => paginated(res, demoCoupons, 'Coupons fetched'));
router.get('/coupons/available', (_req, res) => paginated(res, demoCoupons, 'Available coupons'));
router.post('/coupons/validate', (req, res) => {
  const coupon = demoCoupons.find(c => c.code === req.body?.code);
  if (!coupon) return res.status(400).json({ success: false, message: 'Invalid coupon' });
  return ok(res, coupon, 'Coupon is valid');
});
router.get('/promotions', (_req, res) => paginated(res, [], 'Promotions fetched'));

// ═══════════════════════════════════════════════════════════════════════════
//  PAYMENT METHODS
// ═══════════════════════════════════════════════════════════════════════════
router.get('/payment-methods', (_req, res) =>
  ok(res, [{ id: 'pm-cod', type: 'COD', label: 'Cash on Delivery', isDefault: true }], 'Payment methods'));

// ═══════════════════════════════════════════════════════════════════════════
//  DEVICES (Push notification registration)
// ═══════════════════════════════════════════════════════════════════════════
router.post('/users/devices', (_req, res) => ok(res, null, 'Device registered'));
router.delete('/users/devices/:id', (_req, res) => ok(res, null, 'Device unregistered'));

// ═══════════════════════════════════════════════════════════════════════════
//  GEO (geocoding + real zone validation)
// ═══════════════════════════════════════════════════════════════════════════
router.get('/geo/reverse', (_req, res) =>
  ok(res, { address: '123 Demo Street, Bhopal', city: 'Bhopal', state: 'MP', postalCode: '462001' }));
router.get('/geo/autocomplete', (_req, res) => ok(res, []));

// Real delivery validation against service_zones table
router.post('/geo/validate-delivery', async (req, res) => {
  try {
    const { latitude, longitude } = req.body as { latitude?: number; longitude?: number };
    if (latitude == null || longitude == null) {
      return ok(res, { deliverable: true, fee: 30, estimatedTime: '25-35 min' });
    }
    const { prisma } = await import('../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const zones = await prisma.serviceZone.findMany({ where: { tenantId, isActive: true } });

    // Find the closest active zone that covers this coordinate
    let matched: typeof zones[0] | null = null;
    let minDist = Infinity;
    for (const zone of zones) {
      const dLat = (latitude - zone.centerLat) * Math.PI / 180;
      const dLng = (longitude - zone.centerLng) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(zone.centerLat * Math.PI / 180) * Math.cos(latitude * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
      const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      if (distKm <= zone.radiusKm && distKm < minDist) {
        minDist = distKm;
        matched = zone;
      }
    }

    if (matched) {
      return ok(res, {
        deliverable: true,
        fee: matched.deliveryFee,
        estimatedTime: `${matched.estimatedMin}-${matched.estimatedMin + 10} min`,
        zoneName: matched.name,
        minOrderAmount: matched.minOrderAmt,
      });
    }

    // No zones configured yet — allow delivery with defaults
    if (zones.length === 0) {
      return ok(res, { deliverable: true, fee: 30, estimatedTime: '25-35 min' });
    }

    return ok(res, { deliverable: false, reason: 'Outside delivery area' });
  } catch {
    return ok(res, { deliverable: true, fee: 30, estimatedTime: '25-35 min' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
//  UPLOAD (stub)
// ═══════════════════════════════════════════════════════════════════════════
router.post('/upload/image', (_req, res) =>
  ok(res, { url: 'https://via.placeholder.com/400' }, 'Image uploaded'));

// ═══════════════════════════════════════════════════════════════════════════
//  AUTH LOGOUT (safe no-op for demo)
// ═══════════════════════════════════════════════════════════════════════════
router.post('/auth/logout', (_req, res) =>
  ok(res, null, 'Logged out successfully'));

export default router;
