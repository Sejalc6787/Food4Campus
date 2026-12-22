import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { getTenantIdFromRequest } from '../../config/tenant.resolver.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../shared/errors/app-errors.js';
import { emitOrderEvent } from '../../shared/realtime/order-events.js';
import { autoAssignDeliveryPartner } from '../../shared/utils/delivery-assignment.js';
import {
  deliveryEarningForOrder,
  settleDeliveredOrder,
  settleDeliveredOrdersForTenant,
} from '../../shared/utils/order-settlement.js';

type DeliveryRequest = Request & {
  user?: {
    id: string;
    role: string;
    tenantId?: string;
  };
};

const activeStatuses = ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] as const;
const REQUIRED_COMPLIANCE_DOCUMENTS = [
  'AADHAAR',
  'PAN',
  'DRIVING_LICENSE',
  'VEHICLE_RC',
  'VEHICLE_INSURANCE',
  'PUC',
  'BANK_UPI',
  'PROFILE_PHOTO',
  'ADDRESS_PROOF',
  'EMERGENCY_CONTACT',
  'FOOD_HANDLING',
  'APP_CONSENT',
] as const;

function requireDeliveryPartner(req: DeliveryRequest): { id: string; tenantId: string } {
  if (!req.user) throw new UnauthorizedError('Authentication required');
  if (req.user.role !== 'DELIVERY_PARTNER') {
    throw new UnauthorizedError('Delivery partner access required');
  }
  return { id: req.user.id, tenantId: req.user.tenantId || getTenantIdFromRequest(req) };
}

async function ensureWallet(tenantId: string, ownerId: string) {
  return (prisma as any).wallet.upsert({
    where: { tenantId_ownerType_ownerId: { tenantId, ownerType: 'DELIVERYMAN', ownerId } },
    update: {},
    create: { tenantId, ownerType: 'DELIVERYMAN', ownerId, balance: 0, holdAmount: 0, currency: 'INR' },
  });
}

async function ensureApprovedDeliveryPartner(tenantId: string, deliverymanId: string) {
  const partner = await prisma.user.findFirst({
    where: { id: deliverymanId, tenantId, role: 'DELIVERY_PARTNER' },
    select: { id: true, isActive: true, isVerified: true },
  });
  if (!partner) throw new NotFoundError('Delivery partner not found');
  if (!partner.isActive || !partner.isVerified) {
    throw new BadRequestError('Compliance verification is pending. Admin approval is required before accepting orders.');
  }
}

async function getActiveDeliveryAssignment(
  tenantId: string,
  deliverymanId: string,
  excludeOrderId?: string
) {
  return prisma.order.findFirst({
    where: {
      tenantId,
      deliveryPartnerId: deliverymanId,
      status: { in: activeStatuses as any },
      ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
    } as any,
    select: { id: true, orderNumber: true, status: true },
    orderBy: { createdAt: 'desc' },
  });
}

function complianceStatus(documents: any[], vehicle?: any | null) {
  const verifiedTypes = new Set(
    documents
      .filter((document) => document.status === 'VERIFIED')
      .map((document) => String(document.documentType)),
  );
  const pendingTypes = REQUIRED_COMPLIANCE_DOCUMENTS.filter((type) => !verifiedTypes.has(type));
  return {
    required: REQUIRED_COMPLIANCE_DOCUMENTS,
    verifiedCount: REQUIRED_COMPLIANCE_DOCUMENTS.length - pendingTypes.length,
    totalRequired: REQUIRED_COMPLIANCE_DOCUMENTS.length,
    pendingTypes,
    isComplete: pendingTypes.length === 0 && Boolean(vehicle?.vehicleType),
  };
}

function readCoordinate(value: unknown, label: string, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new BadRequestError(`${label} must be between ${min} and ${max}`);
  }
  return parsed;
}

function mapOrder(order: any) {
  const itemCount = (order?.items || []).reduce((sum: number, item: any) => sum + Number(item.quantity || 0), 0);
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    restaurantName: order.restaurant?.name ?? 'Restaurant',
    restaurantPhone: order.restaurant?.phone ?? null,
    restaurantAddress: [order.restaurant?.addressLine1, order.restaurant?.city].filter(Boolean).join(', '),
    restaurantLatitude: order.restaurant?.latitude ?? null,
    restaurantLongitude: order.restaurant?.longitude ?? null,
    customerName: order.user?.name ?? 'Customer',
    customerPhone: order.user?.phone ?? null,
    deliveryAddress: order.address
      ? [order.address.addressLine1, order.address.city, order.address.pincode].filter(Boolean).join(', ')
      : null,
    customerLatitude: order.address?.latitude ?? null,
    customerLongitude: order.address?.longitude ?? null,
    itemCount,
    paymentMethod: order.paymentMethod ?? 'ONLINE',
    codAmount: order.paymentMethod === 'CASH' ? order.total : 0,
    estimatedEarning: deliveryEarningForOrder(order),
    pickupDistanceKm: 0,
    deliveryDistanceKm: 0,
    createdAt: order.createdAt,
    items: (order.items || []).map((item: any) => `${item.name} x${item.quantity}`),
  };
}

async function getOrderForDelivery(tenantId: string, orderId: string) {
  return prisma.order.findFirst({
    where: { id: orderId, tenantId },
    include: {
    restaurant: { select: { name: true, phone: true, addressLine1: true, city: true, latitude: true, longitude: true } },
    user: { select: { name: true, phone: true } },
    address: { select: { addressLine1: true, city: true, pincode: true, latitude: true, longitude: true } },
      items: { select: { name: true, quantity: true } },
    },
  });
}

export async function getDeliveryProfile(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    const [user, vehicle, documents, shift, wallet, totalDeliveries] = await Promise.all([
      prisma.user.findUnique({ where: { id }, select: { id: true, name: true, phone: true, email: true, isActive: true, isVerified: true, createdAt: true } }),
      (prisma as any).deliveryVehicle.findFirst({ where: { tenantId, deliverymanId: id, isActive: true }, orderBy: { updatedAt: 'desc' } }),
      (prisma as any).kycDocument.findMany({ where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id }, orderBy: { createdAt: 'desc' } }),
      (prisma as any).deliveryShift.findFirst({ where: { tenantId, deliverymanId: id, endsAt: null }, orderBy: { startsAt: 'desc' } }),
      ensureWallet(tenantId, id),
      prisma.order.count({ where: { tenantId, deliveryPartnerId: id, status: 'DELIVERED' } }),
    ]);
    if (!user) throw new NotFoundError('Delivery partner not found');
    const userPhone = typeof user.phone === 'string' ? user.phone.trim() : '';
    const savedUserName = typeof user.name === 'string' ? user.name.trim() : '';
    let partnerName = savedUserName && savedUserName !== userPhone ? savedUserName : null;
    if (!partnerName && user.phone) {
      const latestApplication = await (prisma as any).partnerApplication.findFirst({
        where: { tenantId, type: 'DELIVERYMAN', phone: user.phone },
        orderBy: { createdAt: 'desc' },
        select: { applicantName: true },
      });
      const applicationName = typeof latestApplication?.applicantName === 'string'
        ? latestApplication.applicantName.trim()
        : '';
      if (applicationName) {
        partnerName = applicationName;
        await prisma.user.update({ where: { id }, data: { name: applicationName } });
      }
    }
    res.json({
      success: true,
      data: {
        partner: { ...user, name: partnerName, isOnline: Boolean(shift?.isOnline), totalDeliveries, rating: 5 },
        vehicle,
        documents,
        compliance: complianceStatus(documents, vehicle),
        shift,
        wallet,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateDeliveryProfile(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    const body = req.body as Record<string, unknown>;
    const name = typeof body['name'] === 'string' ? body['name'].trim() : '';
    const email = typeof body['email'] === 'string' ? body['email'].trim().toLowerCase() : undefined;
    if (!name && email === undefined) {
      throw new BadRequestError('Name or email is required');
    }

    const updateData: Record<string, unknown> = {};
    if (name) updateData['name'] = name;
    if (email !== undefined) updateData['email'] = email || null;

    const partner = await prisma.user.update({
      where: { id },
      data: updateData as any,
      select: { id: true, name: true, phone: true, email: true, isActive: true, isVerified: true },
    });

    if (name && partner.phone) {
      const existingApplication = await (prisma as any).partnerApplication.findFirst({
        where: { tenantId, type: 'DELIVERYMAN', phone: partner.phone, status: { in: ['PENDING', 'REJECTED'] } },
        orderBy: { createdAt: 'desc' },
      });
      const applicationData = {
        tenantId,
        type: 'DELIVERYMAN',
        status: 'PENDING',
        applicantName: name,
        phone: partner.phone,
        email: partner.email,
        payload: { name, phone: partner.phone, email: partner.email },
        rejectionReason: null,
        reviewedBy: null,
        reviewedAt: null,
        createdUserId: id,
      };
      if (existingApplication) {
        await (prisma as any).partnerApplication.update({
          where: { id: existingApplication.id },
          data: applicationData,
        });
      } else {
        await (prisma as any).partnerApplication.create({ data: applicationData });
      }
    }

    res.json({ success: true, message: 'Delivery profile updated', data: { partner } });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryCompliance(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    const [user, vehicle, documents] = await Promise.all([
      prisma.user.findUnique({ where: { id }, select: { id: true, name: true, phone: true, email: true, isActive: true, isVerified: true } }),
      (prisma as any).deliveryVehicle.findFirst({ where: { tenantId, deliverymanId: id }, orderBy: { updatedAt: 'desc' } }),
      (prisma as any).kycDocument.findMany({ where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id }, orderBy: { createdAt: 'desc' } }),
    ]);
    if (!user) throw new NotFoundError('Delivery partner not found');
    res.json({ success: true, data: { partner: user, vehicle, documents, compliance: complianceStatus(documents, vehicle) } });
  } catch (error) {
    next(error);
  }
}

export async function submitDeliveryCompliance(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    const body = req.body as Record<string, any>;
    const documents = Array.isArray(body['documents']) ? body['documents'] : [];

    const userData: Record<string, unknown> = {
      isActive: false,
      isVerified: false,
    };
    if (typeof body['name'] === 'string' && body['name'].trim()) {
      userData['name'] = body['name'].trim();
    }
    if (typeof body['email'] === 'string') {
      const trimmedEmail = body['email'].trim().toLowerCase();
      userData['email'] = trimmedEmail || null;
    }

    const savedPartner = await prisma.user.update({
      where: { id },
      data: userData as any,
      select: { id: true, name: true, phone: true, email: true, isActive: true, isVerified: true },
    });

    const vehicle = body['vehicle'] || {};
    if (vehicle['vehicleType'] || vehicle['vehicleNumber'] || vehicle['licenseNumber']) {
      const existingVehicle = await (prisma as any).deliveryVehicle.findFirst({ where: { tenantId, deliverymanId: id } });
      const vehicleData = {
        tenantId,
        deliverymanId: id,
        vehicleType: String(vehicle['vehicleType'] || 'Bike'),
        vehicleNumber: vehicle['vehicleNumber'] ? String(vehicle['vehicleNumber']) : null,
        licenseNumber: vehicle['licenseNumber'] ? String(vehicle['licenseNumber']) : null,
        insuranceNumber: vehicle['insuranceNumber'] ? String(vehicle['insuranceNumber']) : null,
        isActive: false,
      };
      if (existingVehicle) {
        await (prisma as any).deliveryVehicle.update({ where: { id: existingVehicle.id }, data: vehicleData });
      } else {
        await (prisma as any).deliveryVehicle.create({ data: vehicleData });
      }
    }

    for (const document of documents) {
      const documentType = String(document?.documentType || '').trim().toUpperCase();
      if (!documentType || !REQUIRED_COMPLIANCE_DOCUMENTS.includes(documentType as any)) continue;
      const existingDocument = await (prisma as any).kycDocument.findFirst({
        where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id, documentType },
      });
      const data = {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: id,
        documentType,
        documentNumber: document?.documentNumber ? String(document.documentNumber) : null,
        fileUrl: document?.fileUrl ? String(document.fileUrl) : null,
        status: 'PENDING',
        note: null,
        reviewedBy: null,
        reviewedAt: null,
      };
      if (existingDocument) {
        await (prisma as any).kycDocument.update({ where: { id: existingDocument.id }, data });
      } else {
        await (prisma as any).kycDocument.create({ data });
      }
    }

    const applicationPayload = {
      name: savedPartner.name,
      applicantName: savedPartner.name,
      phone: savedPartner.phone,
      email: savedPartner.email,
      vehicle,
      documents,
    };
    const existingApplication = await (prisma as any).partnerApplication.findFirst({
      where: {
        tenantId,
        type: 'DELIVERYMAN',
        phone: savedPartner.phone,
        status: { in: ['PENDING', 'REJECTED'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    const applicationData = {
      tenantId,
      type: 'DELIVERYMAN',
      status: 'PENDING',
      applicantName: savedPartner.name || savedPartner.phone || 'Delivery partner',
      phone: savedPartner.phone || '',
      email: savedPartner.email,
      vehicleType: vehicle['vehicleType'] ? String(vehicle['vehicleType']) : null,
      payload: applicationPayload,
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdUserId: id,
    };
    if (existingApplication) {
      await (prisma as any).partnerApplication.update({
        where: { id: existingApplication.id },
        data: applicationData,
      });
    } else {
      await (prisma as any).partnerApplication.create({ data: applicationData });
    }

    const [savedVehicle, savedDocuments] = await Promise.all([
      (prisma as any).deliveryVehicle.findFirst({ where: { tenantId, deliverymanId: id }, orderBy: { updatedAt: 'desc' } }),
      (prisma as any).kycDocument.findMany({ where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id }, orderBy: { createdAt: 'desc' } }),
    ]);

    res.json({
      success: true,
      message: 'Compliance submitted for admin review',
      data: {
        partner: savedPartner,
        vehicle: savedVehicle,
        documents: savedDocuments,
        compliance: complianceStatus(savedDocuments, savedVehicle),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateDeliveryStatus(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const status = String(req.body?.status || '').toLowerCase();
    if (!['online', 'offline'].includes(status)) throw new BadRequestError('Status must be online or offline');

    if (status === 'online') {
      const activeShift = await (prisma as any).deliveryShift.findFirst({ where: { tenantId, deliverymanId: id, endsAt: null } });
      const data = {
        zoneId: req.body?.zoneId || null,
        isOnline: true,
        lastLat: req.body?.lat != null ? Number(req.body.lat) : null,
        lastLng: req.body?.lng != null ? Number(req.body.lng) : null,
        lastSeenAt: new Date(),
      };
      const shift = activeShift
        ? await (prisma as any).deliveryShift.update({ where: { id: activeShift.id }, data })
        : await (prisma as any).deliveryShift.create({ data: { tenantId, deliverymanId: id, startsAt: new Date(), ...data } });
      res.json({ success: true, message: 'Delivery partner is online', data: { shift } });
      return;
    }

    await (prisma as any).deliveryShift.updateMany({
      where: { tenantId, deliverymanId: id, endsAt: null },
      data: { isOnline: false, endsAt: new Date(), lastSeenAt: new Date() },
    });
    res.json({ success: true, message: 'Delivery partner is offline', data: { isOnline: false } });
  } catch (error) {
    next(error);
  }
}

export async function updateDeliveryLocation(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const latitude = readCoordinate(req.body?.latitude ?? req.body?.lat, 'latitude', -90, 90);
    const longitude = readCoordinate(req.body?.longitude ?? req.body?.lng, 'longitude', -180, 180);
    const zoneId = typeof req.body?.zoneId === 'string' && req.body.zoneId.trim() ? req.body.zoneId.trim() : null;

    const activeShift = await (prisma as any).deliveryShift.findFirst({
      where: { tenantId, deliverymanId: id, endsAt: null },
      orderBy: { startsAt: 'desc' },
    });
    const data = {
      ...(zoneId ? { zoneId } : {}),
      isOnline: true,
      lastLat: latitude,
      lastLng: longitude,
      lastSeenAt: new Date(),
    };
    const shift = activeShift
      ? await (prisma as any).deliveryShift.update({ where: { id: activeShift.id }, data })
      : await (prisma as any).deliveryShift.create({
          data: { tenantId, deliverymanId: id, startsAt: new Date(), ...data },
        });

    const activeOrders = await prisma.order.findMany({
      where: {
        tenantId,
        deliveryPartnerId: id,
        status: { in: activeStatuses as any },
      },
      take: 5,
    });
    for (const order of activeOrders) {
      emitOrderEvent('order.updated', order, {
        actor: { id, role: 'DELIVERY_PARTNER', source: 'delivery_app' },
        note: 'Delivery partner location updated',
        previousStatus: order.status,
      });
    }

    res.json({
      success: true,
      message: 'Delivery location updated',
      data: {
        isOnline: true,
        latitude: shift.lastLat,
        longitude: shift.lastLng,
        lastSeenAt: shift.lastSeenAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function listDeliveryOrders(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const scope = String(req.query['scope'] || 'active');
    const where: Record<string, unknown> = { tenantId };
    if (scope === 'available') {
      const activeAssignment = await getActiveDeliveryAssignment(tenantId, id);
      if (activeAssignment) {
        const activeOrder = await getOrderForDelivery(tenantId, activeAssignment.id);
        res.json({
          success: true,
          data: {
            orders: activeOrder ? [mapOrder(activeOrder)] : [],
            activeOrder: activeOrder ? mapOrder(activeOrder) : null,
            message: `Complete order #${activeAssignment.orderNumber} before accepting another delivery.`,
          },
        });
        return;
      }
      where['deliveryPartnerId'] = null;
      where['status'] = { in: ['CONFIRMED', 'PREPARING', 'READY'] };
    } else if (scope === 'history') {
      where['deliveryPartnerId'] = id;
      where['status'] = { in: ['DELIVERED', 'CANCELLED', 'REFUNDED'] };
    } else {
      where['deliveryPartnerId'] = id;
      where['status'] = { in: activeStatuses };
    }

    const orders = await prisma.order.findMany({
      where: where as any,
      include: {
        restaurant: { select: { name: true, phone: true, addressLine1: true, city: true, latitude: true, longitude: true } },
        user: { select: { name: true, phone: true } },
        address: { select: { addressLine1: true, city: true, pincode: true, latitude: true, longitude: true } },
        items: { select: { name: true, quantity: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: { orders: orders.map(mapOrder) } });
  } catch (error) {
    next(error);
  }
}

export async function acceptDeliveryOrder(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const orderId = req.params['id'] as string;
    const partner = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, phone: true, isActive: true, isVerified: true } });
    if (!partner?.isActive || !partner.isVerified) throw new BadRequestError('Delivery partner is not active and verified');

    const existing = await prisma.order.findFirst({ where: { id: orderId, tenantId } });
    if (!existing) throw new NotFoundError('Order not found');
    if (existing.deliveryPartnerId && existing.deliveryPartnerId !== id) throw new BadRequestError('Order already assigned');
    if (!['CONFIRMED', 'PREPARING', 'READY'].includes(existing.status)) throw new BadRequestError('Order is not available for acceptance');
    const activeAssignment = await getActiveDeliveryAssignment(tenantId, id, orderId);
    if (activeAssignment) {
      throw new BadRequestError(
        `Complete order #${activeAssignment.orderNumber} before accepting another delivery.`
      );
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryPartnerId: partner.id,
        deliveryPartnerName: partner.name,
        deliveryPartnerPhone: partner.phone,
        ...(existing.status === 'READY' ? { status: 'OUT_FOR_DELIVERY' as const } : {}),
      },
    });
    await prisma.orderStatusHistory.create({ data: { orderId, status: order.status, note: `Accepted by ${partner.name ?? partner.phone}`, createdBy: id } });
    emitOrderEvent('order.assigned', order, {
      actor: { id, role: 'DELIVERY_PARTNER', source: 'delivery_app' },
      note: `Accepted by ${partner.name ?? partner.phone}`,
      previousStatus: existing.status,
    });
    res.json({ success: true, message: 'Order accepted', data: { order: mapOrder(await getOrderForDelivery(tenantId, orderId)) } });
  } catch (error) {
    next(error);
  }
}

export async function rejectDeliveryOrder(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const orderId = req.params['id'] as string;
    const reason = String(req.body?.reason || 'Rejected by delivery partner');
    const order = await prisma.order.findFirst({ where: { id: orderId, tenantId } });
    if (!order) throw new NotFoundError('Order not found');
    await prisma.orderStatusHistory.create({ data: { orderId, status: order.status, note: reason, createdBy: id } });
    if (order.deliveryPartnerId === id) {
      const updated = await prisma.order.update({ where: { id: orderId }, data: { deliveryPartnerId: null, deliveryPartnerName: null, deliveryPartnerPhone: null } });
      emitOrderEvent('order.assignment_rejected', updated, {
        actor: { id, role: 'DELIVERY_PARTNER', source: 'delivery_app' },
        note: reason,
        previousStatus: order.status,
      });
      await autoAssignDeliveryPartner(orderId, { excludePartnerIds: [id] });
    } else {
      emitOrderEvent('order.assignment_rejected', order, {
        actor: { id, role: 'DELIVERY_PARTNER', source: 'delivery_app' },
        note: reason,
        previousStatus: order.status,
      });
    }
    res.json({ success: true, message: 'Order rejected' });
  } catch (error) {
    next(error);
  }
}

export async function updateDeliveryOrderStatus(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const orderId = req.params['id'] as string;
    const status = String(req.body?.status || '');
    const order = await prisma.order.findFirst({ where: { id: orderId, tenantId, deliveryPartnerId: id } });
    if (!order) throw new NotFoundError('Assigned order not found');
    const data: Record<string, unknown> = {};
    let note = status;
    if (status === 'reachedRestaurant') {
      note = 'Delivery partner is about to reach pickup';
    } else if (status === 'pickedUp') {
      data['status'] = 'OUT_FOR_DELIVERY';
      note = 'Order picked up';
    } else if (status === 'atDoorstep') {
      note = 'Delivery partner is at your doorstep';
    } else if (status === 'delivered') {
      const otp = String(req.body?.otp ?? '').trim();
      const paymentCollectionMethod = String(req.body?.paymentCollectionMethod || '').toUpperCase();
      if (!order.deliveryOtp) {
        throw new BadRequestError('Delivery OTP is not configured for this order');
      }
      if (!/^\d{6}$/.test(otp) || otp !== order.deliveryOtp) {
        throw new BadRequestError('Invalid delivery OTP');
      }
      if (paymentCollectionMethod && !['CASH', 'UPI'].includes(paymentCollectionMethod)) {
        throw new BadRequestError('Payment collection method must be CASH or UPI');
      }
      data['status'] = 'DELIVERED';
      data['deliveredAt'] = new Date();
      data['deliveryOtpVerifiedAt'] = new Date();
      data['paymentStatus'] = 'PAID';
      if (paymentCollectionMethod) data['paymentMethod'] = paymentCollectionMethod;
      note = `Order delivered after OTP verification${paymentCollectionMethod ? `; payment collected via ${paymentCollectionMethod}` : ''}`;
    } else {
      throw new BadRequestError('Unsupported delivery status');
    }
    const updated = Object.keys(data).length > 0 ? await prisma.order.update({ where: { id: orderId }, data: data as any }) : order;
    await prisma.orderStatusHistory.create({ data: { orderId, status: updated.status, note, createdBy: id } });
    if (status === 'delivered') await settleDeliveredOrder(updated.id);
    emitOrderEvent(
      status === 'pickedUp' ? 'order.picked_up' : status === 'delivered' ? 'order.delivered' : 'order.updated',
      updated,
      {
        actor: { id, role: 'DELIVERY_PARTNER', source: 'delivery_app' },
        note,
        previousStatus: order.status,
      },
    );
    res.json({ success: true, message: note, data: { order: mapOrder(await getOrderForDelivery(tenantId, orderId)) } });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryEarnings(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    await settleDeliveredOrdersForTenant(tenantId, id);
    const wallet = await ensureWallet(tenantId, id);
    const transactions = await (prisma as any).walletTransaction.findMany({
      where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deliveredToday = await prisma.order.findMany({
      where: { tenantId, deliveryPartnerId: id, status: 'DELIVERED', deliveredAt: { gte: today } },
      select: { id: true, deliveryFee: true },
    });
    const totalEarnings = deliveredToday.reduce((sum, order) => sum + deliveryEarningForOrder(order), 0);
    res.json({
      success: true,
      data: {
        summary: {
          availableBalance: wallet.balance,
          totalEarnings,
          baseEarnings: deliveredToday.length * 25,
          distanceBonus: Math.max(0, totalEarnings - deliveredToday.length * 25),
          tips: 0,
          incentive: 0,
          deliveries: deliveredToday.length,
        },
        transactions,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function requestDeliveryWithdraw(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    await ensureApprovedDeliveryPartner(tenantId, id);
    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestError('Valid amount is required');
    const wallet = await ensureWallet(tenantId, id);
    if (amount > Number(wallet.balance || 0)) throw new BadRequestError('Amount exceeds available balance');
    const request = await (prisma as any).withdrawRequest.create({
      data: {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: id,
        walletId: wallet.id,
        amount,
        fundAccountType: req.body?.fundAccountType || null,
        bankAccount: req.body?.bankAccount || null,
        upi: req.body?.upi || null,
        note: req.body?.note || null,
        requestedBy: id,
      },
    });
    res.status(201).json({ success: true, message: 'Withdraw request submitted', data: request });
  } catch (error) {
    next(error);
  }
}

export async function listDeliveryDocuments(req: DeliveryRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id, tenantId } = requireDeliveryPartner(req);
    const documents = await (prisma as any).kycDocument.findMany({
      where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { documents } });
  } catch (error) {
    next(error);
  }
}
