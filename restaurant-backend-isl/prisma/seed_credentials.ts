import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TENANT_ID = process.env['TENANT_ID'] || 'dharfar';
const TENANT_NAME = 'Dharfar';
const PASSWORDS = {
  admin: 'Admin@123',
  owner: 'Owner@123',
};
const DELIVERY_PHONE = '+919666666666';
const DELIVERY_EMAIL = 'delivery@dharfar.com';

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {},
    create: {
      id: TENANT_ID,
      slug: TENANT_ID,
      name: TENANT_NAME,
      appName: TENANT_NAME,
      tagline: 'Launch branded restaurant ordering platforms faster.',
      currency: 'INR',
      currencySymbol: 'Rs',
    },
  });

  let restaurant = await prisma.restaurant.findFirst({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: 'asc' },
  });

  if (!restaurant) {
    restaurant = await prisma.restaurant.create({
      data: {
        tenantId: tenant.id,
        name: 'Dharfar Kitchen',
        slug: 'dharfar-kitchen',
        description: 'Default Dharfar restaurant for local testing.',
        phone: '+919777777777',
        email: 'owner@dharfar.com',
        addressLine1: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        cuisineTypes: ['North Indian', 'Fast Food'],
        deliveryRadius: 12,
        minOrderAmount: 100,
        deliveryFee: 30,
      },
    });
  }

  const [adminHash, ownerHash] = await Promise.all([
    bcrypt.hash(PASSWORDS.admin, 12),
    bcrypt.hash(PASSWORDS.owner, 12),
  ]);

  await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+919999999999' } },
    update: {
      tenantId: tenant.id,
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      phone: '+919999999999',
      role: 'SUPER_ADMIN',
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'credential-admin',
      tenantId: tenant.id,
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      phone: '+919999999999',
      role: 'SUPER_ADMIN',
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
  });

  await prisma.user.updateMany({
    where: { tenantId: tenant.id, phone: '+919888888888', role: 'KITCHEN_STAFF' },
    data: { isActive: false, passwordHash: null },
  });

  await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+919777777777' } },
    update: {
      tenantId: tenant.id,
      email: 'owner@dharfar.com',
      name: 'Dharfar Owner',
      phone: '+919777777777',
      role: 'RESTAURANT_OWNER',
      restaurantId: restaurant.id,
      passwordHash: ownerHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'credential-owner',
      tenantId: tenant.id,
      email: 'owner@dharfar.com',
      name: 'Dharfar Owner',
      phone: '+919777777777',
      role: 'RESTAURANT_OWNER',
      restaurantId: restaurant.id,
      passwordHash: ownerHash,
      isActive: true,
      isVerified: true,
    },
  });

  await seedDeliveryPartnerDemoData(tenant.id, restaurant?.id);

  console.log('Login credentials ready:');
  console.log(`Super Admin: admin@dharfar.com / ${PASSWORDS.admin}`);
  console.log(`Owner + Kitchen: owner@dharfar.com / ${PASSWORDS.owner}`);
  console.log(`Delivery Partner: ${DELIVERY_PHONE} / OTP 123456`);
}

async function seedDeliveryPartnerDemoData(tenantId: string, restaurantId?: string) {
  const deliveryPartner = await prisma.user.upsert({
    where: { tenantId_phone: { tenantId, phone: DELIVERY_PHONE } },
    update: {
      tenantId,
      email: DELIVERY_EMAIL,
      name: 'Template Delivery Partner',
      phone: DELIVERY_PHONE,
      role: 'DELIVERY_PARTNER',
      restaurantId: null,
      passwordHash: null,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'credential-delivery-partner',
      tenantId,
      email: DELIVERY_EMAIL,
      name: 'Template Delivery Partner',
      phone: DELIVERY_PHONE,
      role: 'DELIVERY_PARTNER',
      isActive: true,
      isVerified: true,
    },
  });

  await (prisma as any).deliveryVehicle.deleteMany({
    where: { tenantId, deliverymanId: deliveryPartner.id },
  });
  await (prisma as any).deliveryVehicle.create({
    data: {
      tenantId,
      deliverymanId: deliveryPartner.id,
      vehicleType: 'BIKE',
      vehicleNumber: 'KA01TL2026',
      licenseNumber: 'DL-ISL-2026',
      insuranceNumber: 'INS-ISL-2026',
      isActive: true,
    },
  });

  await (prisma as any).kycDocument.deleteMany({
    where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: deliveryPartner.id },
  });
  await (prisma as any).kycDocument.createMany({
    data: [
      {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: deliveryPartner.id,
        documentType: 'AADHAAR',
        documentNumber: 'XXXX-XXXX-2026',
        status: 'VERIFIED',
        note: 'Template verified document',
        reviewedAt: new Date(),
      },
      {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: deliveryPartner.id,
        documentType: 'DRIVING_LICENSE',
        documentNumber: 'DL-ISL-2026',
        status: 'VERIFIED',
        note: 'Template verified document',
        reviewedAt: new Date(),
      },
    ],
  });

  await (prisma as any).walletTransaction.deleteMany({
    where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: deliveryPartner.id },
  });
  await (prisma as any).wallet.upsert({
    where: {
      tenantId_ownerType_ownerId: {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: deliveryPartner.id,
      },
    },
    update: { balance: 2450, holdAmount: 0, currency: 'INR', isActive: true },
    create: {
      tenantId,
      ownerType: 'DELIVERYMAN',
      ownerId: deliveryPartner.id,
      balance: 2450,
      holdAmount: 0,
      currency: 'INR',
      isActive: true,
    },
  });

  await (prisma as any).deliveryShift.deleteMany({
    where: { tenantId, deliverymanId: deliveryPartner.id },
  });
  await (prisma as any).deliveryShift.create({
    data: {
      tenantId,
      deliverymanId: deliveryPartner.id,
      startsAt: new Date(),
      isOnline: true,
      lastLat: 12.9352,
      lastLng: 77.6245,
      lastSeenAt: new Date(),
    },
  });

  const restaurant =
    (restaurantId
      ? await prisma.restaurant.findUnique({ where: { id: restaurantId } })
      : null) ??
    (await prisma.restaurant.findFirst({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
    }));
  const customer = await prisma.user.upsert({
    where: { tenantId_phone: { tenantId, phone: '+919555555555' } },
    update: {
      tenantId,
      name: 'Template Customer',
      role: 'CUSTOMER',
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'credential-delivery-customer',
      tenantId,
      phone: '+919555555555',
      email: 'customer@dharfar.com',
      name: 'Template Customer',
      role: 'CUSTOMER',
      isActive: true,
      isVerified: true,
    },
  });

  if (!restaurant) return;

  const menuItem = await prisma.menuItem.findFirst({
    where: { restaurantId: restaurant.id },
    orderBy: { createdAt: 'asc' },
  });
  if (!menuItem) return;

  const address = await prisma.address.upsert({
    where: { id: 'credential-delivery-address' },
    update: {
      userId: customer.id,
      type: 'HOME',
      label: 'Template Home',
      addressLine1: '221 Demo Residency Road',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      latitude: 12.9352,
      longitude: 77.6245,
      isDefault: true,
    },
    create: {
      id: 'credential-delivery-address',
      userId: customer.id,
      type: 'HOME',
      label: 'Template Home',
      addressLine1: '221 Demo Residency Road',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      latitude: 12.9352,
      longitude: 77.6245,
      isDefault: true,
    },
  });

  const demoOrderIds = [
    'delivery-demo-order-available',
    'delivery-demo-order-active',
    'delivery-demo-order-delivered',
  ];
  await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: demoOrderIds } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: demoOrderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: demoOrderIds } } });

  const now = new Date();
  const orders = [
    {
      id: 'delivery-demo-order-available',
      orderNumber: 'DLV-1001',
      status: 'CONFIRMED' as const,
      deliveryPartnerId: null,
      deliveryPartnerName: null,
      deliveryPartnerPhone: null,
      deliveredAt: null,
    },
    {
      id: 'delivery-demo-order-active',
      orderNumber: 'DLV-1002',
      status: 'OUT_FOR_DELIVERY' as const,
      deliveryPartnerId: deliveryPartner.id,
      deliveryPartnerName: deliveryPartner.name,
      deliveryPartnerPhone: deliveryPartner.phone,
      deliveredAt: null,
    },
    {
      id: 'delivery-demo-order-delivered',
      orderNumber: 'DLV-1003',
      status: 'DELIVERED' as const,
      deliveryPartnerId: deliveryPartner.id,
      deliveryPartnerName: deliveryPartner.name,
      deliveryPartnerPhone: deliveryPartner.phone,
      deliveredAt: now,
    },
  ];

  for (const [index, order] of orders.entries()) {
    await prisma.order.create({
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        userId: customer.id,
        restaurantId: restaurant.id,
        tenantId,
        addressId: address.id,
        orderType: 'DELIVERY',
        status: order.status,
        subtotal: 349 + index * 60,
        taxAmount: 18,
        deliveryFee: 45,
        packagingFee: 10,
        discount: 0,
        total: 422 + index * 60,
        paymentStatus: 'PAID',
        paymentMethod: index === 1 ? 'CASH' : 'UPI',
        specialInstructions: 'Template delivery app demo order',
        prepTimeMinutes: 25,
        estimatedDeliveryAt: new Date(now.getTime() + 30 * 60 * 1000),
        confirmedAt: now,
        readyAt: order.status === 'CONFIRMED' ? null : now,
        deliveredAt: order.deliveredAt,
        deliveryPartnerId: order.deliveryPartnerId,
        deliveryPartnerName: order.deliveryPartnerName,
        deliveryPartnerPhone: order.deliveryPartnerPhone,
        items: {
          create: [
            {
              menuItemId: menuItem.id,
              name: menuItem.name,
              quantity: 2,
              unitPrice: menuItem.price,
              totalPrice: menuItem.price * 2,
            },
          ],
        },
        statusHistory: {
          create: [
            {
              status: order.status,
              note: 'Seeded delivery app demo order',
              createdBy: deliveryPartner.id,
            },
          ],
        },
      },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
