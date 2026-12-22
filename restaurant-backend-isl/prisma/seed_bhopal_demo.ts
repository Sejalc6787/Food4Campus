import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TENANT_ID = process.env['TENANT_ID'] || 'dharfar';
const ADMIN_PASSWORD = 'Admin@123';
const OWNER_PASSWORD = 'Owner@123';
const DELIVERY_PASSWORD = 'Delivery@123';
const CUSTOMER_PHONE = '+917552001001';
const DELIVERY_PHONE = '+917552009999';

type DemoItem = {
  name: string;
  description: string;
  price: number;
  discountedPrice: number;
  imageUrl: string;
  isVeg: boolean;
  spiceLevel?: number;
  isBestSeller?: boolean;
};

type DemoRestaurant = {
  id: string;
  slug: string;
  name: string;
  ownerEmail: string;
  ownerPhone: string;
  addressLine1: string;
  area: string;
  latitude: number;
  longitude: number;
  cuisineTypes: string[];
  coverImageUrl: string;
  logoUrl: string;
  categoryName: string;
  items: DemoItem[];
};

const restaurants: DemoRestaurant[] = [
  {
    id: 'bhopal-demo-biryani-house',
    slug: 'biryani-house',
    name: 'Biryani House',
    ownerEmail: 'owner.biryani@dharfar.com',
    ownerPhone: '+917552001101',
    addressLine1: 'DB City Mall Road',
    area: 'Maharana Pratap Nagar',
    latitude: 23.23222,
    longitude: 77.42918,
    cuisineTypes: ['Biryani', 'North Indian', 'Kebabs'],
    coverImageUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/bhopal-biryani-house-cover-5c465667daee3052.jpg',
    logoUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/bhopal-biryani-house-logo-de2a15230284e667.jpg',
    categoryName: 'Biryani Specials',
    items: [
      ['Chicken Dum Biryani', 'Slow-cooked chicken biryani with raita.', 299, 219, false, 2, true],
      ['Veg Hyderabadi Biryani', 'Aromatic vegetable biryani with salan.', 239, 179, true, 2, false],
      ['Mutton Seekh Kebab', 'Juicy kebabs grilled over charcoal.', 349, 279, false, 3, true],
      ['Paneer Tikka', 'Smoky paneer cubes with mint chutney.', 249, 189, true, 2, false],
      ['Shahi Tukda', 'Classic royal dessert with rabri.', 159, 119, true, 0, false],
    ].map(([name, description, price, discountedPrice, isVeg, spiceLevel, isBestSeller]) => ({
      name: String(name),
      description: String(description),
      price: Number(price),
      discountedPrice: Number(discountedPrice),
      imageUrl:
        'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/menu-items/bhopal-biryani-house-chicken-dum-biryani-e5b7321e4a586aef.jpg',
      isVeg: Boolean(isVeg),
      spiceLevel: Number(spiceLevel),
      isBestSeller: Boolean(isBestSeller),
    })),
  },
  {
    id: 'bhopal-demo-tandoor-talk',
    slug: 'tandoor-talk',
    name: 'Tandoor Talk',
    ownerEmail: 'owner.tandoor@dharfar.com',
    ownerPhone: '+917552001102',
    addressLine1: '10 No. Market',
    area: 'Arera Colony',
    latitude: 23.2148,
    longitude: 77.4355,
    cuisineTypes: ['Tandoor', 'Punjabi', 'Rolls'],
    coverImageUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/tandoor-talk-bhopal-cover-9803bc3ec4fff804.jpg',
    logoUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/tandoor-talk-bhopal-logo-777252ed9d067332.jpg',
    categoryName: 'Tandoor & Rolls',
    items: [
      ['Butter Chicken', 'Creamy tomato gravy with tandoori chicken.', 329, 249, false, 1, true],
      ['Dal Makhani', 'Slow-simmered black dal with butter.', 229, 169, true, 1, false],
      ['Chicken Tikka Roll', 'Roomali roll with tikka and onion.', 199, 149, false, 2, true],
      ['Malai Chaap', 'Creamy soya chaap from the tandoor.', 219, 169, true, 1, false],
      ['Garlic Naan', 'Tandoor naan brushed with garlic butter.', 79, 59, true, 0, false],
    ].map(([name, description, price, discountedPrice, isVeg, spiceLevel, isBestSeller]) => ({
      name: String(name),
      description: String(description),
      price: Number(price),
      discountedPrice: Number(discountedPrice),
      imageUrl:
        'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/menu-items/tandoor-talk-bhopal-butter-chicken-57bc7ee48ef66cce.jpg',
      isVeg: Boolean(isVeg),
      spiceLevel: Number(spiceLevel),
      isBestSeller: Boolean(isBestSeller),
    })),
  },
  {
    id: 'bhopal-demo-lakeview-cafe',
    slug: 'lakeview-cafe',
    name: 'Lakeview Cafe',
    ownerEmail: 'owner.lakeview@dharfar.com',
    ownerPhone: '+917552001103',
    addressLine1: 'Boat Club Road',
    area: 'Upper Lake',
    latitude: 23.24455,
    longitude: 77.38972,
    cuisineTypes: ['Cafe', 'Pizza', 'Burgers'],
    coverImageUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/lakeview-cafe-bhopal-cover-a3c14e8e76a97362.jpg',
    logoUrl:
      'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/restaurants/lakeview-cafe-bhopal-logo-ecb0e7ddfacb793f.jpg',
    categoryName: 'Cafe Picks',
    items: [
      ['Margherita Pizza', 'Classic cheese pizza with basil.', 279, 199, true, 0, true],
      ['Peri Peri Burger', 'Crispy patty with peri peri mayo.', 219, 159, false, 2, false],
      ['Alfredo Pasta', 'Creamy pasta with herbs and vegetables.', 259, 189, true, 0, false],
      ['Loaded Fries', 'Fries topped with cheese and sauces.', 179, 129, true, 1, true],
      ['Cold Coffee', 'Chilled coffee with ice cream.', 149, 99, true, 0, false],
    ].map(([name, description, price, discountedPrice, isVeg, spiceLevel, isBestSeller]) => ({
      name: String(name),
      description: String(description),
      price: Number(price),
      discountedPrice: Number(discountedPrice),
      imageUrl:
        'https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev/db-images/menu-items/lakeview-cafe-bhopal-cold-coffee-ab7c30d528c9a36f.jpg',
      isVeg: Boolean(isVeg),
      spiceLevel: Number(spiceLevel),
      isBestSeller: Boolean(isBestSeller),
    })),
  },
];

async function resetTenantDemoData() {
  await prisma.orderStatusHistory.deleteMany({ where: { order: { tenantId: TENANT_ID } } });
  await prisma.orderItem.deleteMany({ where: { order: { tenantId: TENANT_ID } } });
  await prisma.order.deleteMany({ where: { tenantId: TENANT_ID } });
  await prisma.cartItem.deleteMany({ where: { cart: { user: { tenantId: TENANT_ID } } } });
  await prisma.cart.deleteMany({ where: { user: { tenantId: TENANT_ID } } });
  await prisma.review.deleteMany({ where: { restaurant: { tenantId: TENANT_ID } } });
  await prisma.favorite.deleteMany({ where: { restaurant: { tenantId: TENANT_ID } } });
  await prisma.promotion.deleteMany({ where: { tenantId: TENANT_ID } });
  await prisma.coupon.deleteMany({ where: { tenantId: TENANT_ID } });
  await prisma.menuCustomizationOption.deleteMany({
    where: { customization: { menuItem: { restaurant: { tenantId: TENANT_ID } } } },
  });
  await prisma.menuCustomization.deleteMany({
    where: { menuItem: { restaurant: { tenantId: TENANT_ID } } },
  });
  await prisma.menuItem.deleteMany({ where: { restaurant: { tenantId: TENANT_ID } } });
  await prisma.menuCategory.deleteMany({ where: { restaurant: { tenantId: TENANT_ID } } });
  await prisma.operatingHours.deleteMany({ where: { restaurant: { tenantId: TENANT_ID } } });
  await prisma.restaurant.deleteMany({ where: { tenantId: TENANT_ID } });
  await prisma.serviceZone.deleteMany({ where: { tenantId: TENANT_ID } });
  await (prisma as any).deliveryShift.deleteMany({ where: { tenantId: TENANT_ID } });
  await (prisma as any).deliveryVehicle.deleteMany({ where: { tenantId: TENANT_ID } });
  await (prisma as any).kycDocument.deleteMany({ where: { tenantId: TENANT_ID } });
  await (prisma as any).walletTransaction.deleteMany({ where: { tenantId: TENANT_ID } });
  await (prisma as any).wallet.deleteMany({ where: { tenantId: TENANT_ID } });
}

async function seedRestaurant(spec: DemoRestaurant, ownerHash: string) {
  const restaurant = await prisma.restaurant.create({
    data: {
      id: spec.id,
      tenantId: TENANT_ID,
      name: spec.name,
      slug: spec.slug,
      description: `${spec.name} demo outlet for Dharfar testing.`,
      phone: spec.ownerPhone,
      email: spec.ownerEmail,
      addressLine1: spec.addressLine1,
      addressLine2: spec.area,
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462016',
      latitude: spec.latitude,
      longitude: spec.longitude,
      logoUrl: spec.logoUrl,
      coverImageUrl: spec.coverImageUrl,
      images: [spec.coverImageUrl],
      cuisineTypes: spec.cuisineTypes,
      avgCostForTwo: 500,
      rating: 4.6,
      totalRatings: 120,
      status: 'ACTIVE',
      isOpen: true,
      openingTime: '10:00',
      closingTime: '23:30',
      prepTimeMinutes: 18,
      deliveryRadius: 15,
      minOrderAmount: 99,
      deliveryFee: 35,
      freeDeliveryAbove: 499,
      isPureVeg: spec.items.every(item => item.isVeg),
    },
  });

  for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek += 1) {
    await prisma.operatingHours.create({
      data: {
        restaurantId: restaurant.id,
        dayOfWeek,
        openTime: '10:00',
        closeTime: '23:30',
      },
    });
  }

  const category = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: spec.categoryName,
      description: `${spec.name} top picks`,
      imageUrl: spec.coverImageUrl,
      sortOrder: 1,
      isActive: true,
    },
  });

  await prisma.menuItem.createMany({
    data: spec.items.map((item, index) => ({
      restaurantId: restaurant.id,
      categoryId: category.id,
      name: item.name,
      description: `${item.description} 30-40% lower than Swiggy & Zomato.`,
      imageUrl: item.imageUrl,
      price: item.price,
      discountedPrice: item.discountedPrice,
      isVeg: item.isVeg,
      spiceLevel: item.spiceLevel ?? 0,
      isAvailable: true,
      isPopular: true,
      isBestSeller: item.isBestSeller ?? false,
      preparedStock: 80,
      remainingStock: 80,
      prepTimeMinutes: 12,
      servingSize: 'Serves 1',
      sortOrder: index + 1,
    })),
  });

  await prisma.user.create({
    data: {
      tenantId: TENANT_ID,
      phone: spec.ownerPhone,
      email: spec.ownerEmail,
      name: `${spec.name} Owner`,
      role: 'RESTAURANT_OWNER',
      restaurantId: restaurant.id,
      passwordHash: ownerHash,
      isActive: true,
      isVerified: true,
    },
  });
}

async function seedDeliveryPartner(deliveryHash: string) {
  const partner = await prisma.user.create({
    data: {
      id: 'bhopal-demo-delivery-partner',
      tenantId: TENANT_ID,
      phone: DELIVERY_PHONE,
      email: 'delivery.bhopal@dharfar.com',
      name: 'Demo Rider',
      role: 'DELIVERY_PARTNER',
      passwordHash: deliveryHash,
      isActive: true,
      isVerified: true,
    },
  });

  await (prisma as any).deliveryVehicle.create({
    data: {
      tenantId: TENANT_ID,
      deliverymanId: partner.id,
      vehicleType: 'Bike',
      vehicleNumber: 'MP04-DEMO-101',
      licenseNumber: 'MP04DEMO2026',
      insuranceNumber: 'INS-BHOPAL-DEMO',
      isActive: true,
    },
  });

  const docs = ['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'RC', 'INSURANCE', 'PUC', 'SELFIE'];
  for (const documentType of docs) {
    await (prisma as any).kycDocument.create({
      data: {
        tenantId: TENANT_ID,
        ownerType: 'DELIVERYMAN',
        ownerId: partner.id,
        documentType,
        documentNumber: `BHOPAL-${documentType}`,
        fileUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800',
        status: 'VERIFIED',
        note: 'Seeded Dharfar demo verification',
        reviewedAt: new Date(),
      },
    });
  }

  await (prisma as any).wallet.upsert({
    where: {
      tenantId_ownerType_ownerId: {
        tenantId: TENANT_ID,
        ownerType: 'DELIVERYMAN',
        ownerId: partner.id,
      },
    },
    update: {
      balance: 0,
      currency: 'INR',
      isActive: true,
    },
    create: {
      tenantId: TENANT_ID,
      ownerType: 'DELIVERYMAN',
      ownerId: partner.id,
      balance: 0,
      currency: 'INR',
      isActive: true,
    },
  });

  await (prisma as any).deliveryShift.create({
    data: {
      tenantId: TENANT_ID,
      deliverymanId: partner.id,
      startsAt: new Date(),
      isOnline: true,
      lastLat: 23.229,
      lastLng: 77.423,
      lastSeenAt: new Date(),
    },
  });
}

async function main() {
  console.log('Resetting Dharfar tenant and seeding demo data...');

  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {
      slug: TENANT_ID,
      name: 'Dharfar',
      appName: 'Dharfar',
      tagline: 'Food ordering and restaurant operations, built for speed.',
      currency: 'INR',
      currencySymbol: '₹',
      isActive: true,
    },
    create: {
      id: TENANT_ID,
      slug: TENANT_ID,
      name: 'Dharfar',
      appName: 'Dharfar',
      tagline: 'Food ordering and restaurant operations, built for speed.',
      currency: 'INR',
      currencySymbol: '₹',
      isActive: true,
    },
  });

  await resetTenantDemoData();

  const [adminHash, ownerHash, deliveryHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, 12),
    bcrypt.hash(OWNER_PASSWORD, 12),
    bcrypt.hash(DELIVERY_PASSWORD, 12),
  ]);

  await prisma.user.deleteMany({
    where: {
      tenantId: TENANT_ID,
      OR: [
        { role: { in: ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF', 'DELIVERY_PARTNER'] } },
        { phone: { in: [CUSTOMER_PHONE, DELIVERY_PHONE] } },
      ],
    },
  });

  await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: TENANT_ID, phone: '+919999999999' } },
    update: {
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      role: 'SUPER_ADMIN',
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      tenantId: TENANT_ID,
      phone: '+919999999999',
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      role: 'SUPER_ADMIN',
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
  });

  const customer = await prisma.user.create({
    data: {
      tenantId: TENANT_ID,
      phone: CUSTOMER_PHONE,
      email: 'customer.bhopal@dharfar.com',
      name: 'Demo Customer',
      role: 'CUSTOMER',
      isActive: true,
      isVerified: true,
    },
  });

  await prisma.address.create({
    data: {
      id: 'bhopal-demo-customer-address',
      userId: customer.id,
      type: 'HOME',
      label: 'Demo Home',
      addressLine1: 'Near DB City Mall',
      addressLine2: 'Maharana Pratap Nagar',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462011',
      latitude: 23.2311,
      longitude: 77.4324,
      isDefault: true,
    },
  });

  for (const restaurant of restaurants) {
    await seedRestaurant(restaurant, ownerHash);
  }

  await prisma.serviceZone.create({
    data: {
      tenantId: TENANT_ID,
      name: 'Demo Delivery Zone',
      city: 'Bhopal',
      isActive: true,
      centerLat: 23.2322,
      centerLng: 77.4292,
      radiusKm: 18,
      deliveryFee: 35,
      minOrderAmt: 99,
      estimatedMin: 22,
    },
  });

  await prisma.coupon.create({
    data: {
      tenantId: TENANT_ID,
      code: 'BHOPAL30',
      title: 'Demo 30% Off',
      description: 'Demo coupon for client testing',
      type: 'PERCENTAGE',
      value: 30,
      minOrderAmount: 149,
      maxDiscount: 120,
      validFrom: new Date(),
      validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90),
      isActive: true,
    },
  });

  await seedDeliveryPartner(deliveryHash);

  const activeRestaurants = await prisma.restaurant.findMany({
    where: { tenantId: TENANT_ID, status: 'ACTIVE' },
    include: { menuItems: true },
    orderBy: { name: 'asc' },
  });

  console.log('Dharfar demo seed complete:');
  for (const restaurant of activeRestaurants) {
    console.log(`- ${restaurant.name}: ${restaurant.menuItems.length} items`);
  }
  console.log(`Admin: admin@dharfar.com / ${ADMIN_PASSWORD}`);
  console.log(`Owner password: ${OWNER_PASSWORD}`);
  console.log(`Delivery partner: ${DELIVERY_PHONE} / OTP 123456 / ${DELIVERY_PASSWORD}`);
  console.log(`Customer phone: ${CUSTOMER_PHONE} / OTP 123456`);
}

main()
  .catch(error => {
    console.error('Dharfar demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
