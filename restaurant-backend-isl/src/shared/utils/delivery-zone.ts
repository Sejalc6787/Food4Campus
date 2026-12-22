import { prisma } from '../../config/database.js';

interface CoordinatePoint {
  latitude: number;
  longitude: number;
}

export function haversineDistanceKm(from: CoordinatePoint, to: CoordinatePoint): number {
  const earthRadiusKm = 6371;
  const dLat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const dLng = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((from.latitude * Math.PI) / 180) *
      Math.cos((to.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function findNearestActiveServiceZone(
  tenantId: string,
  coordinate: CoordinatePoint,
) {
  const zones = await prisma.serviceZone.findMany({
    where: {
      tenantId,
      isActive: true,
    },
  });

  let nearestMatch: (typeof zones)[number] | null = null;
  let nearestDistanceKm = Number.POSITIVE_INFINITY;

  for (const zone of zones) {
    const distanceKm = haversineDistanceKm(coordinate, {
      latitude: zone.centerLat,
      longitude: zone.centerLng,
    });

    if (distanceKm <= zone.radiusKm && distanceKm < nearestDistanceKm) {
      nearestMatch = zone;
      nearestDistanceKm = distanceKm;
    }
  }

  if (!nearestMatch) {
    return null;
  }

  return {
    zone: nearestMatch,
    distanceKm: nearestDistanceKm,
  };
}
