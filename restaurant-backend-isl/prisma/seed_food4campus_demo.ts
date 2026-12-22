import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, type OrderStatus, type PaymentStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TENANT_ID = process.env['TENANT_ID'] || 'dharfar';
const ADMIN_EMAIL = 'admin.demo@food4campus.in';
const ADMIN_PASSWORD = process.env['F4C_DEMO_ADMIN_PASSWORD'] || 'F4C@Admin2026!';
const OWNER_EMAIL = 'restaurant.demo@food4campus.in';
const OWNER_PASSWORD = process.env['F4C_DEMO_OWNER_PASSWORD'] || 'F4C@CampusBites2026!';

const RESTAURANT_ID = 'f4c-demo-campus-bites';

const campusZones = [
  {
    id: 'f4c-zone-manit-bhopal',
    name: 'MANIT Bhopal Campus (Demo)',
    city: 'Bhopal',
    centerLat: 23.2156,
    centerLng: 77.4085,
    radiusKm: 4,
    deliveryFee: 15,
    minOrderAmt: 49,
    estimatedMin: 22,
  },
  {
    id: 'f4c-zone-iit-delhi',
    name: 'IIT Delhi Campus (Demo)',
    city: 'New Delhi',
    centerLat: 28.545,
    centerLng: 77.1926,
    radiusKm: 4,
    deliveryFee: 20,
    minOrderAmt: 79,
    estimatedMin: 25,
  },
  {
    id: 'f4c-zone-nit-trichy',
    name: 'NIT Trichy Campus (Demo)',
    city: 'Tiruchirappalli',
    centerLat: 10.7589,
    centerLng: 78.8132,
    radiusKm: 4,
    deliveryFee: 15,
    minOrderAmt: 49,
    estimatedMin: 20,
  },
  {
    id: 'f4c-zone-bits-pilani',
    name: 'BITS Pilani Campus (Demo)',
    city: 'Pilani',
    centerLat: 28.3639,
    centerLng: 75.587,
    radiusKm: 4,
    deliveryFee: 15,
    minOrderAmt: 49,
    estimatedMin: 20,
  },
];

const categories = [
  { id: 'f4c-cat-breakfast', name: 'Breakfast', sortOrder: 1 },
  { id: 'f4c-cat-burgers', name: 'Burgers & Sandwiches', sortOrder: 2 },
  { id: 'f4c-cat-north', name: 'North Indian', sortOrder: 3 },
  { id: 'f4c-cat-south', name: 'South Indian', sortOrder: 4 },
  { id: 'f4c-cat-snacks', name: 'Snacks', sortOrder: 5 },
  { id: 'f4c-cat-beverages', name: 'Beverages', sortOrder: 6 },
  { id: 'f4c-cat-desserts', name: 'Desserts', sortOrder: 7 },
];

const menuItems = [
  {
    id: 'f4c-item-veg-burger',
    categoryId: 'f4c-cat-burgers',
    name: 'Veg Burger',
    description: 'Crispy herb-potato patty, lettuce, cheese slice & house sauce.',
    price: 79,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
  },
  {
    id: 'f4c-item-paneer-sandwich',
    categoryId: 'f4c-cat-burgers',
    name: 'Paneer Sandwich',
    description: 'Grilled tikka paneer, peppers & mint mayo on toasted multigrain.',
    price: 99,
    isVeg: true,
    isBestSeller: false,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600',
  },
  {
    id: 'f4c-item-masala-dosa',
    categoryId: 'f4c-cat-south',
    name: 'Masala Dosa',
    description: 'Golden crisp dosa stuffed with spiced potato masala, sambar & chutney.',
    price: 89,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600',
  },
  {
    id: 'f4c-item-veg-fried-rice',
    categoryId: 'f4c-cat-north',
    name: 'Veg Fried Rice',
    description: 'Wok-tossed basmati rice with seasonal veggies & schezwan dip.',
    price: 119,
    isVeg: true,
    isBestSeller: false,
    isPopular: false,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600',
  },
  {
    id: 'f4c-item-paneer-roll',
    categoryId: 'f4c-cat-snacks',
    name: 'Paneer Roll',
    description: 'Flaky paratha wrap loaded with smoky paneer & crunchy onions.',
    price: 109,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600',
  },
  {
    id: 'f4c-item-cold-coffee',
    categoryId: 'f4c-cat-beverages',
    name: 'Cold Coffee',
    description: 'Thick blended campus-favorite iced coffee with cocoa dust.',
    price: 69,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600',
  },
  {
    id: 'f4c-item-masala-chai',
    categoryId: 'f4c-cat-beverages',
    name: 'Masala Chai',
    description: 'Freshly brewed ginger-cardamom cutting chai.',
    price: 25,
    isVeg: true,
    isBestSeller: false,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600',
  },
  {
    id: 'f4c-item-french-fries',
    categoryId: 'f4c-cat-snacks',
    name: 'French Fries',
    description: 'Salted & peri-peri dusted crispy golden fries.',
    price: 59,
    isVeg: true,
    isBestSeller: false,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=600',
  },
  {
    id: 'f4c-item-chole-rice-bowl',
    categoryId: 'f4c-cat-north',
    name: 'Chole Rice Bowl',
    description: 'Punjabi masala chole served over steamed jeera rice.',
    price: 99,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600',
  },
  {
    id: 'f4c-item-chocolate-brownie',
    categoryId: 'f4c-cat-desserts',
    name: 'Chocolate Brownie',
    description: 'Warm fudgy dark-chocolate brownie square.',
    price: 79,
    isVeg: true,
    isBestSeller: false,
    isPopular: false,
    imageUrl: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=600',
  },
  {
    id: 'f4c-item-poha-combo',
    categoryId: 'f4c-cat-breakfast',
    name: 'Bhopal Poha & Jalebi',
    description: 'Steamed indori poha with sev, lemon & 2 crisp jalebis.',
    price: 49,
    isVeg: true,
    isBestSeller: true,
    isPopular: true,
    imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600',
  },
];

async function main() {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Refusing to run demo seed when NODE_ENV=production.');
  }

  console.log('Seeding Food4Campus competition demo environment (idempotent)...');

  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {
      name: 'Food4Campus',
      appName: 'Food4Campus',
      tagline: 'One Campus. Every Craving. Smarter Food Experiences.',
      currency: 'INR',
      currencySymbol: '₹',
      isActive: true,
    },
    create: {
      id: TENANT_ID,
      slug: TENANT_ID,
      name: 'Food4Campus',
      appName: 'Food4Campus',
      tagline: 'One Campus. Every Craving. Smarter Food Experiences.',
      currency: 'INR',
      currencySymbol: '₹',
      isActive: true,
    },
  });

  const [adminHash, ownerHash, demoHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, 12),
    bcrypt.hash(OWNER_PASSWORD, 12),
    bcrypt.hash('DemoUser@2026', 12),
  ]);

  // 1. Food4Campus Demo Admin
  await prisma.user.upsert({
    where: { id: 'f4c-demo-admin' },
    update: {
      tenantId: TENANT_ID,
      email: ADMIN_EMAIL,
      name: 'Food4Campus Administrator',
      phone: '+919800000001',
      role: 'SUPER_ADMIN',
      restaurantId: null,
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'f4c-demo-admin',
      tenantId: TENANT_ID,
      email: ADMIN_EMAIL,
      name: 'Food4Campus Administrator',
      phone: '+919800000001',
      role: 'SUPER_ADMIN',
      restaurantId: null,
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
  });

  // 2. Campus Service Zones
  for (const zone of campusZones) {
    await prisma.serviceZone.upsert({
      where: { id: zone.id },
      update: { ...zone, tenantId: TENANT_ID, isActive: true },
      create: { ...zone, tenantId: TENANT_ID, isActive: true },
    });
  }

  // 3. Campus Bites Demo Restaurant (MANIT Bhopal)
  await prisma.restaurant.upsert({
    where: { id: RESTAURANT_ID },
    update: {
      tenantId: TENANT_ID,
      name: 'Campus Bites',
      slug: 'campus-bites-manit-demo',
      description:
        'Demo campus outlet serving affordable student meals, snacks, and beverages near MANIT Bhopal.',
      phone: '+919800000010',
      email: 'campusbites.demo@food4campus.in',
      addressLine1: 'Link Road No. 3, Near MANIT Bhopal Main Gate',
      addressLine2: 'MANIT Campus Zone',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462003',
      latitude: 23.2156,
      longitude: 77.4085,
      cuisineTypes: ['Multi-Cuisine', 'North Indian', 'South Indian', 'Beverages'],
      avgCostForTwo: 180,
      deliveryFee: 15,
      minOrderAmount: 49,
      prepTimeMinutes: 18,
      rating: 4.6,
      totalRatings: 3,
      isOpen: true,
      status: 'ACTIVE',
      logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
      coverImageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200',
    },
    create: {
      id: RESTAURANT_ID,
      tenantId: TENANT_ID,
      name: 'Campus Bites',
      slug: 'campus-bites-manit-demo',
      description:
        'Demo campus outlet serving affordable student meals, snacks, and beverages near MANIT Bhopal.',
      phone: '+919800000010',
      email: 'campusbites.demo@food4campus.in',
      addressLine1: 'Link Road No. 3, Near MANIT Bhopal Main Gate',
      addressLine2: 'MANIT Campus Zone',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462003',
      latitude: 23.2156,
      longitude: 77.4085,
      cuisineTypes: ['Multi-Cuisine', 'North Indian', 'South Indian', 'Beverages'],
      avgCostForTwo: 180,
      deliveryFee: 15,
      minOrderAmount: 49,
      prepTimeMinutes: 18,
      rating: 4.6,
      totalRatings: 3,
      isOpen: true,
      status: 'ACTIVE',
      logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
      coverImageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200',
    },
  });

  // 4. Campus Bites Owner Account
  await prisma.user.upsert({
    where: { id: 'f4c-demo-owner' },
    update: {
      tenantId: TENANT_ID,
      email: OWNER_EMAIL,
      name: 'Campus Bites Owner',
      phone: '+919800000002',
      role: 'RESTAURANT_OWNER',
      restaurantId: RESTAURANT_ID,
      passwordHash: ownerHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'f4c-demo-owner',
      tenantId: TENANT_ID,
      email: OWNER_EMAIL,
      name: 'Campus Bites Owner',
      phone: '+919800000002',
      role: 'RESTAURANT_OWNER',
      restaurantId: RESTAURANT_ID,
      passwordHash: ownerHash,
      isActive: true,
      isVerified: true,
    },
  });

  // 5. Operating Hours (7 days)
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    await prisma.operatingHours.upsert({
      where: { restaurantId_dayOfWeek: { restaurantId: RESTAURANT_ID, dayOfWeek } },
      update: { openTime: '08:00', closeTime: '23:30', isClosed: false },
      create: { restaurantId: RESTAURANT_ID, dayOfWeek, openTime: '08:00', closeTime: '23:30', isClosed: false },
    });
  }

  // 6. Categories & Menu Items
  for (const cat of categories) {
    await prisma.menuCategory.upsert({
      where: { id: cat.id },
      update: { restaurantId: RESTAURANT_ID, name: cat.name, sortOrder: cat.sortOrder, isActive: true },
      create: { id: cat.id, restaurantId: RESTAURANT_ID, name: cat.name, sortOrder: cat.sortOrder, isActive: true },
    });
  }

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {
        restaurantId: RESTAURANT_ID,
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        isBestSeller: item.isBestSeller,
        isPopular: item.isPopular,
        isAvailable: true,
        prepTimeMinutes: 12,
      },
      create: {
        id: item.id,
        restaurantId: RESTAURANT_ID,
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        isBestSeller: item.isBestSeller,
        isPopular: item.isPopular,
        isAvailable: true,
        prepTimeMinutes: 12,
      },
    });
  }

  // 7. Demo Customers & Delivery Partners
  const demoCustomers = [
    { id: 'f4c-cust-1', name: 'Aarav Sharma (Demo)', email: 'aarav.demo@food4campus.in', phone: '+919800000101' },
    { id: 'f4c-cust-2', name: 'Priya Verma (Demo)', email: 'priya.demo@food4campus.in', phone: '+919800000102' },
    { id: 'f4c-cust-3', name: 'Rohan Nair (Demo)', email: 'rohan.demo@food4campus.in', phone: '+919800000103' },
  ];

  for (const c of demoCustomers) {
    await prisma.user.upsert({
      where: { id: c.id },
      update: { tenantId: TENANT_ID, ...c, role: 'CUSTOMER', passwordHash: demoHash, isActive: true, isVerified: true },
      create: { id: c.id, tenantId: TENANT_ID, ...c, role: 'CUSTOMER', passwordHash: demoHash, isActive: true, isVerified: true },
    });
  }

  const demoRiders = [
    { id: 'f4c-rider-1', name: 'Vikram Patel (Demo Rider)', email: 'rider1.demo@food4campus.in', phone: '+919800000201' },
    { id: 'f4c-rider-2', name: 'Suresh Yadav (Demo Rider)', email: 'rider2.demo@food4campus.in', phone: '+919800000202' },
  ];

  for (const r of demoRiders) {
    await prisma.user.upsert({
      where: { id: r.id },
      update: { tenantId: TENANT_ID, ...r, role: 'DELIVERY_PARTNER', passwordHash: demoHash, isActive: true, isVerified: true },
      create: { id: r.id, tenantId: TENANT_ID, ...r, role: 'DELIVERY_PARTNER', passwordHash: demoHash, isActive: true, isVerified: true },
    });
  }

  // 8. Demo Orders across all 7 lifecycle states
  const now = Date.now();
  const orderSpecs: Array<{
    id: string;
    orderNumber: string;
    userId: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    minutesAgo: number;
    items: Array<{ id: string; name: string; price: number; qty: number }>;
    deliveryInstructions: string;
  }> = [
    {
      id: 'f4c-order-1',
      orderNumber: 'F4C-DEMO-1001',
      userId: 'f4c-cust-1',
      status: 'PENDING',
      paymentStatus: 'PAID',
      minutesAgo: 6,
      items: [
        { id: 'f4c-item-veg-burger', name: 'Veg Burger', price: 79, qty: 2 },
        { id: 'f4c-item-cold-coffee', name: 'Cold Coffee', price: 69, qty: 1 },
      ],
      deliveryInstructions: 'Hostel 4 Main Gate (MANIT Demo)',
    },
    {
      id: 'f4c-order-2',
      orderNumber: 'F4C-DEMO-1002',
      userId: 'f4c-cust-2',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      minutesAgo: 15,
      items: [
        { id: 'f4c-item-paneer-sandwich', name: 'Paneer Sandwich', price: 99, qty: 1 },
        { id: 'f4c-item-masala-chai', name: 'Masala Chai', price: 25, qty: 2 },
      ],
      deliveryInstructions: 'Central Library Porch (MANIT Demo)',
    },
    {
      id: 'f4c-order-3',
      orderNumber: 'F4C-DEMO-1003',
      userId: 'f4c-cust-3',
      status: 'PREPARING',
      paymentStatus: 'PAID',
      minutesAgo: 25,
      items: [
        { id: 'f4c-item-chole-rice-bowl', name: 'Chole Rice Bowl', price: 99, qty: 2 },
        { id: 'f4c-item-french-fries', name: 'French Fries', price: 59, qty: 1 },
      ],
      deliveryInstructions: 'New Teaching Block Plaza (MANIT Demo)',
    },
    {
      id: 'f4c-order-4',
      orderNumber: 'F4C-DEMO-1004',
      userId: 'f4c-cust-1',
      status: 'READY',
      paymentStatus: 'PAID',
      minutesAgo: 35,
      items: [
        { id: 'f4c-item-masala-dosa', name: 'Masala Dosa', price: 89, qty: 2 },
      ],
      deliveryInstructions: 'SAC Ground Pickup Point (MANIT Demo)',
    },
    {
      id: 'f4c-order-5',
      orderNumber: 'F4C-DEMO-1005',
      userId: 'f4c-cust-2',
      status: 'OUT_FOR_DELIVERY',
      paymentStatus: 'PAID',
      minutesAgo: 45,
      items: [
        { id: 'f4c-item-paneer-roll', name: 'Paneer Roll', price: 109, qty: 2 },
        { id: 'f4c-item-chocolate-brownie', name: 'Chocolate Brownie', price: 79, qty: 1 },
      ],
      deliveryInstructions: 'Hostel 4 Main Gate (Group Demo)',
    },
    {
      id: 'f4c-order-6',
      orderNumber: 'F4C-DEMO-1006',
      userId: 'f4c-cust-3',
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      minutesAgo: 180,
      items: [
        { id: 'f4c-item-veg-fried-rice', name: 'Veg Fried Rice', price: 119, qty: 2 },
        { id: 'f4c-item-cold-coffee', name: 'Cold Coffee', price: 69, qty: 2 },
      ],
      deliveryInstructions: 'Hostel 2 Gate (MANIT Demo)',
    },
    {
      id: 'f4c-order-7',
      orderNumber: 'F4C-DEMO-1007',
      userId: 'f4c-cust-1',
      status: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      minutesAgo: 300,
      items: [{ id: 'f4c-item-poha-combo', name: 'Bhopal Poha & Jalebi', price: 49, qty: 2 }],
      deliveryInstructions: 'Cancelled duplicate test order (Demo)',
    },
  ];

  for (const spec of orderSpecs) {
    const subtotal = spec.items.reduce((s, i) => s + i.price * i.qty, 0);
    const deliveryFee = 15;
    const total = subtotal + deliveryFee;
    const createdAt = new Date(now - spec.minutesAgo * 60_000);

    await prisma.order.upsert({
      where: { id: spec.id },
      update: {
        status: spec.status,
        paymentStatus: spec.paymentStatus,
        subtotal,
        deliveryFee,
        total,
        specialInstructions: spec.deliveryInstructions,
      },
      create: {
        id: spec.id,
        orderNumber: spec.orderNumber,
        userId: spec.userId,
        restaurantId: RESTAURANT_ID,
        tenantId: TENANT_ID,
        orderType: 'DELIVERY',
        status: spec.status,
        subtotal,
        deliveryFee,
        total,
        paymentStatus: spec.paymentStatus,
        paymentMethod: 'UPI',
        specialInstructions: spec.deliveryInstructions,
        createdAt,
        items: {
          create: spec.items.map((i) => ({
            menuItemId: i.id,
            name: i.name,
            quantity: i.qty,
            unitPrice: i.price,
            totalPrice: i.price * i.qty,
          })),
        },
      },
    });
  }

  // 9. Demo Reviews (3 verified reviews matching Campus Bites totalRatings = 3)
  const demoReviews = [
    {
      id: 'f4c-rev-1',
      userId: 'f4c-cust-1',
      orderId: 'f4c-order-6',
      rating: 5,
      comment: 'Super fast delivery to Hostel 4 gate and great student pricing!',
    },
    {
      id: 'f4c-rev-2',
      userId: 'f4c-cust-2',
      orderId: 'f4c-order-5',
      rating: 5,
      comment: 'Cold Coffee and Paneer Sandwich combo is unbeatable for ₹99.',
    },
    {
      id: 'f4c-rev-3',
      userId: 'f4c-cust-3',
      orderId: 'f4c-order-4',
      rating: 4,
      comment: 'Masala Dosa arrived crisp and hot at the SAC pickup hub.',
    },
  ];

  for (const rev of demoReviews) {
    await prisma.review.upsert({
      where: { id: rev.id },
      update: { rating: rev.rating, comment: rev.comment, isVerified: true, isVisible: true },
      create: {
        id: rev.id,
        userId: rev.userId,
        restaurantId: RESTAURANT_ID,
        orderId: rev.orderId,
        rating: rev.rating,
        comment: rev.comment,
        isVerified: true,
        isVisible: true,
      },
    });
  }

  // 10. Demo Coupons & Promotions
  await prisma.coupon.upsert({
    where: { id: 'f4c-coupon-campus20' },
    update: {
      tenantId: TENANT_ID,
      code: 'CAMPUS20',
      title: 'Student Pocket Saver (Demo)',
      description: 'Flat ₹20 off on campus orders above ₹99 (Demo)',
      type: 'FLAT',
      value: 20,
      minOrderAmount: 99,
      isActive: true,
    },
    create: {
      id: 'f4c-coupon-campus20',
      tenantId: TENANT_ID,
      code: 'CAMPUS20',
      title: 'Student Pocket Saver (Demo)',
      description: 'Flat ₹20 off on campus orders above ₹99 (Demo)',
      type: 'FLAT',
      value: 20,
      minOrderAmount: 99,
      validFrom: new Date(),
      isActive: true,
    },
  });

  await prisma.promotion.upsert({
    where: { id: 'f4c-promo-1' },
    update: {
      tenantId: TENANT_ID,
      title: 'Food4Campus × Campus Bites Launch (Demo)',
      description: 'Pocket-friendly meals under ₹99 delivered to campus hubs.',
      type: 'SPECIAL_OFFER',
      isActive: true,
      position: 1,
    },
    create: {
      id: 'f4c-promo-1',
      tenantId: TENANT_ID,
      title: 'Food4Campus × Campus Bites Launch (Demo)',
      description: 'Pocket-friendly meals under ₹99 delivered to campus hubs.',
      type: 'SPECIAL_OFFER',
      isActive: true,
      position: 1,
    },
  });

  console.log('Food4Campus demo seed complete!');
  console.log(`Admin demo: ${ADMIN_EMAIL}`);
  console.log(`Restaurant owner demo: ${OWNER_EMAIL}`);
}

main()
  .catch((err) => {
    console.error('Food4Campus demo seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
