import { afterEach, describe, it, expect, vi } from 'vitest';

vi.mock('../../config/database.js', () => ({ prisma: { platformSetting: { findUnique: vi.fn() } } }));
import { prisma } from '../../config/database.js';
import { getDeliveryPolicySettings, quoteRestaurantDelivery } from './delivery-policy.js';

describe('delivery service boundary', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('limits production review bypass to configured authenticated phone and tenant', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('REVIEW_SERVICE_BYPASS_PHONE', '7987836541');
    vi.stubEnv('REVIEW_SERVICE_BYPASS_TENANT', 'dharfar');
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue(null);
    const restaurant = { latitude: 0, longitude: 0 };
    const far = { latitude: 1, longitude: 0 };
    expect(await quoteRestaurantDelivery('dharfar', restaurant, far, '+917987836541'))
      .toMatchObject({ isDeliverable: true, deliveryFee: 30 });
    expect((await quoteRestaurantDelivery('other', restaurant, far, '+917987836541')).isDeliverable).toBe(false);
    expect((await quoteRestaurantDelivery('dharfar', restaurant, far, '+919999999999')).isDeliverable).toBe(false);
    expect((await quoteRestaurantDelivery('dharfar', restaurant, far)).isDeliverable).toBe(false);
    vi.stubEnv('REVIEW_SERVICE_BYPASS_PHONE', '');
    expect((await quoteRestaurantDelivery('dharfar', restaurant, far, '+917987836541')).isDeliverable).toBe(false);
  });
  it('only review account can test restaurants missing coordinates', async () => {
    vi.stubEnv('REVIEW_SERVICE_BYPASS_PHONE', '7987836541');
    vi.stubEnv('REVIEW_SERVICE_BYPASS_TENANT', 'dharfar');
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue(null);
    const restaurant = { latitude: null, longitude: null };
    const customer = { latitude: 23.26, longitude: 77.46 };
    expect(await quoteRestaurantDelivery('dharfar', restaurant, customer, '+917987836541'))
      .toMatchObject({ isDeliverable: true, deliveryFee: 30, distanceKm: null });
    expect((await quoteRestaurantDelivery('dharfar', restaurant, customer, '+919999999999')).isDeliverable).toBe(false);
  });
  it('bypasses only the configured authenticated development account', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DEV_SERVICE_BYPASS_PHONE', '8770942446');
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue(null);
    const restaurant = { latitude: 0, longitude: 0 };
    const farAway = { latitude: 1, longitude: 0 };
    expect((await quoteRestaurantDelivery('test', restaurant, farAway, '+918770942446')).isDeliverable).toBe(true);
    expect((await quoteRestaurantDelivery('test', restaurant, farAway, '+919999999999')).isDeliverable).toBe(false);
    expect((await quoteRestaurantDelivery('test', restaurant, farAway)).isDeliverable).toBe(false);
    vi.stubEnv('NODE_ENV', 'production');
    expect((await quoteRestaurantDelivery('test', restaurant, farAway, '+918770942446')).isDeliverable).toBe(false);
  });
  it('enforces radius with no stored setting and caps saved radius at 12 km', async () => {
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue(null);
    expect(await getDeliveryPolicySettings('test')).toMatchObject({ maxDistanceKm: 12, enforceServiceRadius: true });
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue({ data: { maxDistanceKm: 50, enforceServiceRadius: false } } as never);
    expect(await getDeliveryPolicySettings('test')).toMatchObject({ maxDistanceKm: 12, enforceServiceRadius: true });
  });
  it('allows nearby deliveries and rejects deliveries beyond 12 km even with enforcement disabled in settings', async () => {
    vi.mocked(prisma.platformSetting.findUnique).mockResolvedValue({ data: { maxDistanceKm: 50, enforceServiceRadius: false } } as never);
    expect((await quoteRestaurantDelivery('test', { latitude: 0, longitude: 0 }, { latitude: 0.10, longitude: 0 })).isDeliverable).toBe(true);
    expect((await quoteRestaurantDelivery('test', { latitude: 0, longitude: 0 }, { latitude: 0.11, longitude: 0 })).isDeliverable).toBe(false);
  });
});
