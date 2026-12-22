import type { Order } from '@prisma/client';

import { prisma } from '../../config/database.js';
import { emitOrderEvent } from '../realtime/order-events.js';

const ACTIVE_ASSIGNMENT_STATUSES = [
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
] as const;

const FINAL_STATUSES = ['DELIVERED', 'CANCELLED', 'REFUNDED'] as const;
const ASSIGNABLE_STATUSES = ['CONFIRMED', 'PREPARING', 'READY'] as const;
const ONLINE_FRESHNESS_MS = 15 * 60 * 1000;

type CandidateShift = {
  deliverymanId: string;
  lastLat: number | null;
  lastLng: number | null;
  lastSeenAt: Date | null;
};

type CandidatePartner = {
  id: string;
  name: string | null;
  phone: string | null;
};

type AutoAssignOptions = {
  excludePartnerIds?: string[];
};

function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): number {
  const earthRadiusKm = 6371;
  const dLat = ((to.latitude - from.latitude) * Math.PI) / 180;
  const dLng = ((to.longitude - from.longitude) * Math.PI) / 180;
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function autoAssignDeliveryPartner(
  orderId: string,
  options: AutoAssignOptions = {}
): Promise<Order | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: true },
  });

  if (
    !order ||
    order.deliveryPartnerId ||
    FINAL_STATUSES.includes(order.status as any) ||
    !ASSIGNABLE_STATUSES.includes(order.status as any)
  ) {
    return order;
  }

  if (order.orderType !== 'DELIVERY') return order;

  const excludedPartnerIds = new Set(options.excludePartnerIds ?? []);
  const freshAfter = new Date(Date.now() - ONLINE_FRESHNESS_MS);
  const shifts = (await (prisma as any).deliveryShift.findMany({
    where: {
      tenantId: order.tenantId,
      endsAt: null,
      isOnline: true,
      lastSeenAt: { gte: freshAfter },
    },
    orderBy: { lastSeenAt: 'desc' },
    select: {
      deliverymanId: true,
      lastLat: true,
      lastLng: true,
      lastSeenAt: true,
    },
  })) as CandidateShift[];

  const latestShiftByPartner = new Map<string, CandidateShift>();
  for (const shift of shifts) {
    if (!latestShiftByPartner.has(shift.deliverymanId)) {
      latestShiftByPartner.set(shift.deliverymanId, shift);
    }
  }

  const shiftIds = [...latestShiftByPartner.keys()];
  const eligibleShiftIds = shiftIds.filter(id => !excludedPartnerIds.has(id));
  const onlinePartners = eligibleShiftIds.length
    ? ((await prisma.user.findMany({
        where: {
          id: { in: eligibleShiftIds },
          tenantId: order.tenantId,
          role: 'DELIVERY_PARTNER',
          isActive: true,
          isVerified: true,
        },
        select: { id: true, name: true, phone: true },
      })) as CandidatePartner[])
    : [];
  const fallbackPartners = (await prisma.user.findMany({
    where: {
      tenantId: order.tenantId,
      role: 'DELIVERY_PARTNER',
      isActive: true,
      isVerified: true,
      id: { notIn: [...onlinePartners.map(partner => partner.id), ...excludedPartnerIds] },
    },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, name: true, phone: true },
    take: 50,
  })) as CandidatePartner[];
  const partners = [...onlinePartners, ...fallbackPartners];
  if (partners.length === 0) return order;

  const candidatePartnerIds = partners.map(partner => partner.id);
  const activeAssignments = await prisma.order.findMany({
    where: {
      tenantId: order.tenantId,
      deliveryPartnerId: { in: candidatePartnerIds },
      status: { in: [...ACTIVE_ASSIGNMENT_STATUSES] as any },
    },
    select: { deliveryPartnerId: true },
  });

  const busyPartnerIds = new Set(
    activeAssignments
      .map(row => row.deliveryPartnerId)
      .filter((id): id is string => Boolean(id))
  );
  const restaurantLocation =
    order.restaurant?.latitude != null && order.restaurant.longitude != null
      ? {
          latitude: order.restaurant.latitude,
          longitude: order.restaurant.longitude,
        }
      : null;

  const candidates = partners
    .map(partner => ({
      partner,
      shift:
        latestShiftByPartner.get(partner.id) ??
        ({
          deliverymanId: partner.id,
          lastLat: null,
          lastLng: null,
          lastSeenAt: null,
        } satisfies CandidateShift),
    }))
    .filter(
      (candidate): candidate is { shift: CandidateShift; partner: CandidatePartner } =>
        !busyPartnerIds.has(candidate.partner.id)
    )
    .sort((a, b) => {
      const aOnline = latestShiftByPartner.has(a.partner.id);
      const bOnline = latestShiftByPartner.has(b.partner.id);
      if (restaurantLocation) {
        const aDistance =
          a.shift.lastLat != null && a.shift.lastLng != null
            ? distanceKm(restaurantLocation, {
                latitude: a.shift.lastLat,
                longitude: a.shift.lastLng,
              })
            : Number.POSITIVE_INFINITY;
        const bDistance =
          b.shift.lastLat != null && b.shift.lastLng != null
            ? distanceKm(restaurantLocation, {
                latitude: b.shift.lastLat,
                longitude: b.shift.lastLng,
              })
            : Number.POSITIVE_INFINITY;
        if (aDistance !== bDistance) return aDistance - bDistance;
      }

      if (aOnline !== bOnline) return aOnline ? -1 : 1;
      return (b.shift.lastSeenAt?.getTime() ?? 0) - (a.shift.lastSeenAt?.getTime() ?? 0);
    });

  const selected = candidates[0];
  if (!selected) return order;

  const previousStatus = order.status;
  const assigned = await prisma.order.update({
    where: { id: order.id },
    data: {
      deliveryPartnerId: selected.partner.id,
      deliveryPartnerName: selected.partner.name,
      deliveryPartnerPhone: selected.partner.phone,
    },
  });

  const partnerLabel = selected.partner.name ?? selected.partner.phone ?? 'delivery partner';
  const note = `Auto-assigned to ${partnerLabel}`;
  await prisma.orderStatusHistory.create({
    data: {
      orderId: assigned.id,
      status: assigned.status,
      note,
      createdBy: selected.partner.id,
    },
  });

  emitOrderEvent('order.assigned', assigned, {
    actor: { id: selected.partner.id, role: 'DELIVERY_PARTNER', source: 'backend' },
    note,
    previousStatus,
  });

  return assigned;
}
