import { prisma } from '../../config/database.js';
import { haversineDistanceKm } from './delivery-zone.js';

export interface CoordinatePoint {
  latitude: number;
  longitude: number;
}

export interface DeliveryPolicySettings {
  maxDistanceKm: number;
  baseDistanceKm: number;
  baseFee: number;
  feePerKmAfterBase: number;
  enforceServiceRadius: boolean;
  demoSimulationEnabled: boolean;
}

export interface DeliveryQuote {
  isDeliverable: boolean;
  distanceKm: number | null;
  deliveryFee: number;
  reason: string | null;
  settings: DeliveryPolicySettings;
}

const DEFAULT_SETTINGS: DeliveryPolicySettings = {
  maxDistanceKm: 12,
  baseDistanceKm: 3,
  baseFee: 30,
  feePerKmAfterBase: 10,
  enforceServiceRadius: true,
  demoSimulationEnabled: false,
};

function readPositiveNumber(value: unknown, fallback: number): number {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue) || numberValue < 0) return fallback;
  return numberValue;
}

export async function getDeliveryPolicySettings(tenantId: string): Promise<DeliveryPolicySettings> {
  const setting = await prisma.platformSetting.findUnique({
    where: { tenantId_section: { tenantId, section: 'delivery' } },
  });
  const data = (setting?.data ?? {}) as Record<string, unknown>;

  return {
    maxDistanceKm: Math.min(12, readPositiveNumber(
      data['maxDistanceKm'] ?? data['deliveryRadius'],
      DEFAULT_SETTINGS.maxDistanceKm
    )),
    baseDistanceKm: readPositiveNumber(
      data['baseDistanceKm'] ?? data['freeDeliveryDistanceKm'] ?? data['freeDistanceKm'],
      DEFAULT_SETTINGS.baseDistanceKm
    ),
    baseFee: readPositiveNumber(data['baseFee'] ?? data['deliveryFee'], DEFAULT_SETTINGS.baseFee),
    feePerKmAfterBase: readPositiveNumber(
      data['feePerKmAfterBase'] ?? data['feePerKm'],
      DEFAULT_SETTINGS.feePerKmAfterBase
    ),
    enforceServiceRadius: true,
    demoSimulationEnabled: data['demoSimulationEnabled'] === true,
  };
}

export function calculateDeliveryFeeForDistance(
  distanceKm: number,
  settings: DeliveryPolicySettings
): number {
  if (distanceKm <= settings.baseDistanceKm) return settings.baseFee;

  const extraKm = Math.ceil(distanceKm - settings.baseDistanceKm);
  return Math.round((settings.baseFee + extraKm * settings.feePerKmAfterBase) * 100) / 100;
}

export async function quoteRestaurantDelivery(
  tenantId: string,
  restaurant: { latitude: number | null; longitude: number | null },
  customer: CoordinatePoint | null,
  customerPhone?: string
): Promise<DeliveryQuote> {
  const settings = await getDeliveryPolicySettings(tenantId);

  const normalizePhone = (phone?: string) => phone?.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const reviewPhone = normalizePhone(process.env['REVIEW_SERVICE_BYPASS_PHONE']);
  const reviewBypass = !!reviewPhone && /^\d{10}$/.test(reviewPhone) &&
    normalizePhone(customerPhone) === reviewPhone &&
    process.env['REVIEW_SERVICE_BYPASS_TENANT'] === tenantId;

  // Review access changes serviceability only, never authentication or payment verification.
  if (reviewBypass) {
    return {
      isDeliverable: true,
      distanceKm: customer && restaurant.latitude != null && restaurant.longitude != null
        ? haversineDistanceKm(customer, { latitude: restaurant.latitude, longitude: restaurant.longitude })
        : null,
      deliveryFee: settings.baseFee,
      reason: null,
      settings,
    };
  }

  if (!customer) {
    return {
      isDeliverable: true,
      distanceKm: null,
      deliveryFee: settings.baseFee,
      reason: null,
      settings,
    };
  }

  if (restaurant.latitude == null || restaurant.longitude == null) {
    return {
      isDeliverable: false,
      distanceKm: null,
      deliveryFee: settings.baseFee,
      reason: 'Restaurant delivery location is not configured',
      settings,
    };
  }

  const distanceKm = haversineDistanceKm(customer, {
    latitude: restaurant.latitude,
    longitude: restaurant.longitude,
  });

  const configuredPhone = process.env['DEV_SERVICE_BYPASS_PHONE']?.replace(/\D/g, '');
  const normalizedPhone = customerPhone?.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const bypassRadius = process.env['NODE_ENV'] === 'development' &&
    !!configuredPhone && normalizedPhone === configuredPhone.replace(/^91(?=\d{10}$)/, '');

  if (!bypassRadius && settings.enforceServiceRadius && distanceKm > settings.maxDistanceKm) {
    return {
      isDeliverable: false,
      distanceKm,
      deliveryFee: 0,
      reason: `Delivery is available within ${settings.maxDistanceKm} km only`,
      settings,
    };
  }

  return {
    isDeliverable: true,
    distanceKm,
    deliveryFee: calculateDeliveryFeeForDistance(distanceKm, settings),
    reason: null,
    settings,
  };
}
