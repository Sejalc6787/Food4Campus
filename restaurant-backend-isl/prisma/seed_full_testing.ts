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
const PREFIX = 'full-test';
const STAFF_PASSWORD = 'Test@123';
const DEV_OTP = '123456';

type CategoryTemplate = {
  name: string;
  image: string;
  items: string[];
  vegBias?: boolean;
};

type RestaurantSpec = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cuisineTypes: string[];
  city: string;
  area: string;
  pincode: string;
  pureVeg: boolean;
  avgCostForTwo: number;
  deliveryFee: number;
  image: string;
};

const imagePool = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200',
  'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200',
  'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=1200',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200',
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200',
  'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=1200',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200',
  'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200',
  'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1200',
];

const restaurants: RestaurantSpec[] = [
  {
    id: `${PREFIX}-restaurant-tandoor`,
    slug: `${PREFIX}-tandoor-house`,
    name: 'Full Test Tandoor House',
    description: 'North Indian curries, tandoor, rolls, biryani, and breads.',
    cuisineTypes: ['North Indian', 'Biryani', 'Kebabs'],
    city: 'Bangalore',
    area: 'HSR Layout',
    pincode: '560102',
    pureVeg: false,
    avgCostForTwo: 650,
    deliveryFee: 35,
    image: imagePool[2],
  },
  {
    id: `${PREFIX}-restaurant-wok`,
    slug: `${PREFIX}-wok-street`,
    name: 'Full Test Wok Street',
    description: 'Indo-Chinese, Thai bowls, momos, noodles, and wok specials.',
    cuisineTypes: ['Chinese', 'Thai', 'Momos'],
    city: 'Bangalore',
    area: 'JP Nagar',
    pincode: '560078',
    pureVeg: false,
    avgCostForTwo: 550,
    deliveryFee: 30,
    image: imagePool[6],
  },
  {
    id: `${PREFIX}-restaurant-green`,
    slug: `${PREFIX}-green-bowl`,
    name: 'Full Test Green Bowl',
    description: 'Vegetarian bowls, smoothies, millet meals, and clean desserts.',
    cuisineTypes: ['Healthy', 'Vegetarian', 'Millets'],
    city: 'Bangalore',
    area: 'Jayanagar',
    pincode: '560011',
    pureVeg: true,
    avgCostForTwo: 500,
    deliveryFee: 25,
    image: imagePool[4],
  },
  {
    id: `${PREFIX}-restaurant-pizza`,
    slug: `${PREFIX}-pizza-lab`,
    name: 'Full Test Pizza Lab',
    description: 'Pizzas, pastas, garlic breads, desserts, and party combos.',
    cuisineTypes: ['Pizza', 'Italian', 'Desserts'],
    city: 'Bangalore',
    area: 'Bellandur',
    pincode: '560103',
    pureVeg: false,
    avgCostForTwo: 800,
    deliveryFee: 40,
    image: imagePool[1],
  },
  {
    id: `${PREFIX}-restaurant-burger`,
    slug: `${PREFIX}-burger-yard`,
    name: 'Full Test Burger Yard',
    description: 'Burgers, wraps, fries, fried chicken, and shakes.',
    cuisineTypes: ['Burgers', 'Fast Food', 'American'],
    city: 'Bangalore',
    area: 'Indiranagar',
    pincode: '560038',
    pureVeg: false,
    avgCostForTwo: 600,
    deliveryFee: 32,
    image: imagePool[7],
  },
  {
    id: `${PREFIX}-restaurant-south`,
    slug: `${PREFIX}-south-kitchen`,
    name: 'Full Test South Kitchen',
    description: 'South Indian breakfast, meals, dosas, idlis, and filter coffee.',
    cuisineTypes: ['South Indian', 'Breakfast', 'Coffee'],
    city: 'Bangalore',
    area: 'Koramangala',
    pincode: '560034',
    pureVeg: true,
    avgCostForTwo: 350,
    deliveryFee: 20,
    image: imagePool[5],
  },
  {
    id: `${PREFIX}-restaurant-dessert`,
    slug: `${PREFIX}-dessert-studio`,
    name: 'Full Test Dessert Studio',
    description: 'Cakes, waffles, ice creams, shakes, and bakery specials.',
    cuisineTypes: ['Desserts', 'Bakery', 'Beverages'],
    city: 'Bangalore',
    area: 'Whitefield',
    pincode: '560066',
    pureVeg: true,
    avgCostForTwo: 450,
    deliveryFee: 28,
    image: imagePool[9],
  },
  {
    id: `${PREFIX}-restaurant-global`,
    slug: `${PREFIX}-global-bistro`,
    name: 'Full Test Global Bistro',
    description: 'Global comfort food: pasta, bowls, grills, salads, and mocktails.',
    cuisineTypes: ['Continental', 'Salads', 'Pasta'],
    city: 'Bangalore',
    area: 'MG Road',
    pincode: '560001',
    pureVeg: false,
    avgCostForTwo: 950,
    deliveryFee: 45,
    image: imagePool[0],
  },
];

const categoryTemplates: CategoryTemplate[] = [
  {
    name: 'Signature Starters',
    image: imagePool[0],
    items: [
      'Smoky Paneer Tikka',
      'Crispy Chicken Bites',
      'Tandoori Mushroom',
      'Loaded Nachos',
      'Masala Fries',
      'Peri Peri Corn',
      'Cheese Garlic Poppers',
      'Chilli Basil Tofu',
      'Kebab Platter',
      'Crispy Veg Sticks',
    ],
  },
  {
    name: 'Main Course',
    image: imagePool[3],
    items: [
      'Butter Masala Bowl',
      'Kadhai Paneer Meal',
      'Chicken Curry Rice',
      'Thai Green Curry',
      'Dal Makhani Combo',
      'Grilled Veg Meal',
      'Mushroom Pepper Rice',
      'Mutton Rogan Bowl',
      'Tofu Stir Fry Meal',
      'Chef Special Thali',
    ],
  },
  {
    name: 'Biryanis & Rice',
    image: imagePool[2],
    items: [
      'Hyderabadi Chicken Biryani',
      'Paneer Tikka Biryani',
      'Mutton Dum Biryani',
      'Veg Handi Biryani',
      'Egg Biryani',
      'Schezwan Fried Rice',
      'Burnt Garlic Rice',
      'Thai Basil Rice',
      'Jeera Rice Bowl',
      'Curd Rice Bowl',
    ],
  },
  {
    name: 'Pizzas & Pasta',
    image: imagePool[1],
    items: [
      'Margherita Pizza',
      'Farmhouse Pizza',
      'Pepperoni Pizza',
      'Paneer Tikka Pizza',
      'Alfredo Pasta',
      'Arrabbiata Pasta',
      'Pesto Pasta',
      'Mac And Cheese',
      'Garlic Bread Supreme',
      'Lasagna Slice',
    ],
  },
  {
    name: 'Burgers & Wraps',
    image: imagePool[7],
    items: [
      'Classic Veg Burger',
      'Crispy Chicken Burger',
      'Double Cheese Burger',
      'Peri Peri Paneer Wrap',
      'Chicken Kathi Roll',
      'Falafel Wrap',
      'BBQ Burger',
      'Mushroom Swiss Burger',
      'Tandoori Aloo Wrap',
      'Grilled Cottage Cheese Sub',
    ],
  },
  {
    name: 'Healthy Bowls',
    image: imagePool[4],
    items: [
      'Quinoa Power Bowl',
      'Avocado Chickpea Salad',
      'Millet Khichdi Bowl',
      'Greek Salad Bowl',
      'Protein Paneer Bowl',
      'Tofu Teriyaki Bowl',
      'Sprout Chaat Bowl',
      'Brown Rice Buddha Bowl',
      'Keto Veg Bowl',
      'Fruit And Nut Bowl',
    ],
    vegBias: true,
  },
  {
    name: 'South Indian',
    image: imagePool[5],
    items: [
      'Masala Dosa',
      'Ghee Podi Idli',
      'Medu Vada',
      'Onion Uttapam',
      'Rava Dosa',
      'Bisi Bele Bath',
      'Mini Tiffin',
      'Curd Vada',
      'Lemon Rice',
      'Filter Coffee',
    ],
    vegBias: true,
  },
  {
    name: 'Desserts',
    image: imagePool[9],
    items: [
      'Chocolate Lava Cake',
      'Biscoff Cheesecake',
      'Gulab Jamun',
      'Brownie Sundae',
      'Mango Chia Pudding',
      'Red Velvet Jar',
      'Tiramisu Cup',
      'Waffle Bites',
      'Rasmalai Tub',
      'Ice Cream Sandwich',
    ],
    vegBias: true,
  },
  {
    name: 'Beverages',
    image: imagePool[8],
    items: [
      'Cold Coffee',
      'Mango Lassi',
      'Berry Smoothie',
      'Masala Chai',
      'Mint Mojito',
      'Watermelon Cooler',
      'Iced Tea',
      'Chocolate Shake',
      'Fresh Lime Soda',
      'Filter Coffee Flask',
    ],
    vegBias: true,
  },
  {
    name: 'Family Combos',
    image: imagePool[0],
    items: [
      'Family Biryani Combo',
      'Pizza Party Box',
      'Burger Meal For Two',
      'South Breakfast Box',
      'Healthy Lunch Combo',
      'Chinese Combo Meal',
      'Tandoor Feast',
      'Dessert Party Pack',
      'Office Lunch Box',
      'Weekend Sampler',
    ],
  },
];

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function priceFor(restaurantIndex: number, categoryIndex: number, itemIndex: number) {
  return 99 + restaurantIndex * 12 + categoryIndex * 18 + itemIndex * 14;
}

function phoneFor(seed: number) {
  return `+9198${String(seed).padStart(8, '0')}`;
}

async function cleanFullTestData() {
  const restaurantIds = restaurants.map((restaurant) => restaurant.id);
  const customerIds = Array.from({ length: 25 }, (_, index) => `${PREFIX}-customer-${index + 1}`);
  const deliveryIds = Array.from({ length: 10 }, (_, index) => `${PREFIX}-delivery-${index + 1}`);
  const staffIds = restaurants.flatMap((restaurant, index) => [
    `${PREFIX}-owner-${index + 1}`,
    `${PREFIX}-manager-${index + 1}`,
    `${PREFIX}-kitchen-${index + 1}`,
  ]);
  const userIds = [...customerIds, ...deliveryIds, ...staffIds];
  const orderIds = Array.from({ length: 80 }, (_, index) => `${PREFIX}-order-${index + 1}`);

  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.favorite.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { restaurantId: { in: restaurantIds } }] },
  });
  await prisma.review.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { restaurantId: { in: restaurantIds } }, { orderId: { in: orderIds } }] },
  });
  await prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: orderIds } } });

  const carts = await prisma.cart.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
  await prisma.cartItem.deleteMany({ where: { cartId: { in: carts.map((cart) => cart.id) } } });
  await prisma.cart.deleteMany({ where: { userId: { in: userIds } } });

  await (prisma as any).walletTransaction.deleteMany({ where: { tenantId: TENANT_ID, ownerId: { in: deliveryIds } } });
  await (prisma as any).withdrawRequest.deleteMany({ where: { tenantId: TENANT_ID, ownerId: { in: deliveryIds } } });
  await (prisma as any).cashCollection.deleteMany({ where: { tenantId: TENANT_ID, collectorId: { in: deliveryIds } } });
  await (prisma as any).payoutAttempt.deleteMany({ where: { tenantId: TENANT_ID, ownerId: { in: deliveryIds } } });
  await (prisma as any).wallet.deleteMany({ where: { tenantId: TENANT_ID, ownerId: { in: deliveryIds } } });
  await (prisma as any).deliveryShift.deleteMany({ where: { tenantId: TENANT_ID, deliverymanId: { in: deliveryIds } } });
  await (prisma as any).deliveryVehicle.deleteMany({ where: { tenantId: TENANT_ID, deliverymanId: { in: deliveryIds } } });
  await (prisma as any).kycDocument.deleteMany({ where: { tenantId: TENANT_ID, ownerId: { in: deliveryIds } } });

  await prisma.address.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });

  await prisma.coupon.deleteMany({ where: { tenantId: TENANT_ID, code: { startsWith: 'FULLTEST' } } });
  await prisma.promotion.deleteMany({ where: { tenantId: TENANT_ID, title: { startsWith: 'Full Test' } } });
  await (prisma as any).serviceZone.deleteMany({ where: { tenantId: TENANT_ID, name: { startsWith: 'Full Test' } } });
  await (prisma as any).partnerApplication.deleteMany({ where: { tenantId: TENANT_ID, phone: { startsWith: '+9197009' } } });
  await (prisma as any).platformSetting.deleteMany({ where: { tenantId: TENANT_ID, section: { startsWith: 'full-test-' } } });
  await (prisma as any).cancellationReason.deleteMany({ where: { tenantId: TENANT_ID, reason: { startsWith: 'Full test' } } });
  await (prisma as any).notificationTemplate.deleteMany({ where: { tenantId: TENANT_ID, event: { startsWith: 'full_test_' } } });
  await (prisma as any).rolePermission.deleteMany({ where: { tenantId: TENANT_ID, permission: { startsWith: 'full-test:' } } });
}

async function seedTenant() {
  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {
      slug: TENANT_ID,
      name: TENANT_NAME,
      appName: TENANT_NAME,
      tagline: 'Launch branded restaurant ordering platforms faster.',
      currency: 'INR',
      currencySymbol: 'Rs',
    },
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
}

async function seedSettingsAndZones() {
  const zones = [
    ['Full Test Central Bangalore', 'Bangalore', 12.9716, 77.5946, 8, 35],
    ['Full Test HSR Zone', 'Bangalore', 12.9116, 77.6474, 7, 30],
    ['Full Test Whitefield Zone', 'Bangalore', 12.9698, 77.7499, 10, 45],
    ['Full Test Indiranagar Zone', 'Bangalore', 12.9784, 77.6408, 6, 30],
    ['Full Test JP Nagar Zone', 'Bangalore', 12.9077, 77.5850, 7, 30],
    ['Full Test Airport Express Zone', 'Bangalore', 13.1986, 77.7066, 15, 75],
  ];

  for (const [index, zone] of zones.entries()) {
    await (prisma as any).serviceZone.create({
      data: {
        tenantId: TENANT_ID,
        name: zone[0],
        city: zone[1],
        centerLat: zone[2],
        centerLng: zone[3],
        radiusKm: zone[4],
        deliveryFee: zone[5],
        minOrderAmt: index % 2 === 0 ? 149 : 99,
        estimatedMin: 25 + index * 4,
        isActive: true,
      },
    });
  }

  const settings = [
    ['full-test-general', { supportEmail: 'support@dharfar.com', supportPhone: '+919999000000', timezone: 'Asia/Kolkata' }],
    ['full-test-delivery', { assignmentMode: 'manual-and-auto', maxRadiusKm: 15, freeDeliveryAbove: 699, surgeEnabled: true }],
    ['full-test-commission', { restaurantCommissionPct: 18, deliveryPartnerBase: 25, distanceBonusPerKm: 8 }],
    ['full-test-payment', { codEnabled: true, onlineEnabled: true, payoutMode: 'mock', refundWindowHours: 48 }],
    ['full-test-feature-flags', { coupons: true, banners: true, loyalty: true, wallet: true, deliveryPartnerApp: true }],
  ];
  for (const [section, data] of settings) {
    await (prisma as any).platformSetting.create({ data: { tenantId: TENANT_ID, section, data } });
  }

  const cancellationReasons = [
    ['CUSTOMER', 'Full test customer changed mind'],
    ['CUSTOMER', 'Full test address entered incorrectly'],
    ['RESTAURANT', 'Full test item unavailable'],
    ['RESTAURANT', 'Full test kitchen overloaded'],
    ['DELIVERYMAN', 'Full test vehicle issue'],
    ['ADMIN', 'Full test payment dispute'],
  ];
  for (const [index, row] of cancellationReasons.entries()) {
    await (prisma as any).cancellationReason.create({
      data: { tenantId: TENANT_ID, role: row[0], reason: row[1], sortOrder: index, isActive: true },
    });
  }

  const templates = [
    ['push', 'full_test_order_confirmed', 'Order confirmed', 'Your order {{orderNumber}} is confirmed.'],
    ['push', 'full_test_order_ready', 'Order ready', 'Your order {{orderNumber}} is ready for pickup.'],
    ['push', 'full_test_out_for_delivery', 'Out for delivery', '{{partnerName}} is bringing your order.'],
    ['email', 'full_test_refund_processed', 'Refund processed', 'Refund for {{orderNumber}} has been processed.'],
  ];
  for (const template of templates) {
    await (prisma as any).notificationTemplate.create({
      data: {
        tenantId: TENANT_ID,
        channel: template[0],
        event: template[1],
        title: template[2],
        body: template[3],
        variables: ['orderNumber', 'partnerName'],
        isActive: true,
      },
    });
  }

  const permissions = [
    ['SUPER_ADMIN', 'full-test:*'],
    ['ADMIN', 'full-test:restaurants'],
    ['ADMIN', 'full-test:orders'],
    ['RESTAURANT_OWNER', 'full-test:own-restaurant'],
    ['RESTAURANT_MANAGER', 'full-test:menu'],
    ['KITCHEN_STAFF', 'full-test:kitchen-orders'],
    ['DELIVERY_PARTNER', 'full-test:delivery-orders'],
  ];
  for (const permission of permissions) {
    await (prisma as any).rolePermission.create({
      data: { tenantId: TENANT_ID, role: permission[0], permission: permission[1], isAllowed: true },
    });
  }
}

async function seedRestaurantsAndMenus() {
  const created: Array<{ restaurantId: string; itemIds: string[] }> = [];

  for (const [restaurantIndex, restaurant] of restaurants.entries()) {
    await prisma.restaurant.create({
      data: {
        id: restaurant.id,
        tenantId: TENANT_ID,
        name: restaurant.name,
        slug: restaurant.slug,
        description: restaurant.description,
        phone: `+9180${String(50000000 + restaurantIndex).padStart(8, '0')}`,
        email: `${restaurant.slug}@isoftwarelab.com`,
        addressLine1: `${restaurantIndex + 10}, ${restaurant.area} Main Road`,
        city: restaurant.city,
        state: 'Karnataka',
        pincode: restaurant.pincode,
        latitude: 12.90 + restaurantIndex * 0.02,
        longitude: 77.55 + restaurantIndex * 0.02,
        logoUrl: restaurant.image,
        coverImageUrl: restaurant.image,
        images: imagePool,
        cuisineTypes: restaurant.cuisineTypes,
        avgCostForTwo: restaurant.avgCostForTwo,
        rating: 4.1 + (restaurantIndex % 7) / 10,
        totalRatings: 120 + restaurantIndex * 37,
        status: restaurantIndex === 7 ? 'TEMPORARILY_CLOSED' : 'ACTIVE',
        isOpen: restaurantIndex !== 7,
        openingTime: restaurantIndex % 2 === 0 ? '09:00' : '11:00',
        closingTime: restaurantIndex % 2 === 0 ? '23:00' : '01:00',
        prepTimeMinutes: 20 + restaurantIndex,
        deliveryRadius: 6 + restaurantIndex,
        minOrderAmount: 99 + restaurantIndex * 20,
        deliveryFee: restaurant.deliveryFee,
        freeDeliveryAbove: 499 + restaurantIndex * 50,
        isPureVeg: restaurant.pureVeg,
        hasTableBooking: restaurantIndex % 3 === 0,
      },
    });

    for (let day = 0; day < 7; day += 1) {
      await prisma.operatingHours.create({
        data: {
          restaurantId: restaurant.id,
          dayOfWeek: day,
          openTime: day === 0 ? '10:00' : '09:00',
          closeTime: day === 5 || day === 6 ? '01:00' : '23:00',
          isClosed: false,
        },
      });
    }

    const itemIds: string[] = [];
    const selectedCategories = Array.from({ length: 8 }, (_, index) => categoryTemplates[(restaurantIndex + index) % categoryTemplates.length]);
    for (const [categoryIndex, category] of selectedCategories.entries()) {
      const menuCategory = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: category.name,
          description: `${category.name} for ${restaurant.name}`,
          imageUrl: category.image,
          sortOrder: categoryIndex,
          isActive: true,
        },
      });

      for (const [itemIndex, baseName] of category.items.entries()) {
        const price = priceFor(restaurantIndex, categoryIndex, itemIndex);
        const isVeg = restaurant.pureVeg || category.vegBias === true || itemIndex % 4 !== 1;
        const menuItem = await prisma.menuItem.create({
          data: {
            restaurantId: restaurant.id,
            categoryId: menuCategory.id,
            name: `${restaurant.name.replace('Full Test ', '')} ${baseName}`,
            description: `${baseName} prepared for broad QA coverage: menu listing, customization, stock, pricing, search, and checkout.`,
            imageUrl: imagePool[(restaurantIndex + categoryIndex + itemIndex) % imagePool.length],
            price,
            discountedPrice: itemIndex % 5 === 0 ? Math.max(49, price - 25) : null,
            isVeg,
            isVegan: isVeg && itemIndex % 7 === 0,
            isGlutenFree: itemIndex % 6 === 0,
            spiceLevel: itemIndex % 4,
            isAvailable: itemIndex % 13 !== 0,
            isPopular: itemIndex % 3 === 0,
            isBestSeller: itemIndex % 7 === 0,
            preparedStock: 80 + itemIndex * 3,
            remainingStock: itemIndex % 11 === 0 ? 0 : 35 + itemIndex,
            calories: 220 + itemIndex * 18,
            protein: 8 + itemIndex,
            carbs: 20 + itemIndex * 2,
            fat: 7 + itemIndex,
            prepTimeMinutes: 8 + (itemIndex % 8),
            servingSize: itemIndex % 2 === 0 ? 'Serves 1' : 'Serves 2',
            weight: `${250 + itemIndex * 25}g`,
            keyIngredients: isVeg ? ['paneer', 'vegetables', 'spices'] : ['chicken', 'spices', 'herbs'],
            sortOrder: itemIndex,
          },
        });
        itemIds.push(menuItem.id);

        if (itemIndex < 3) {
          const size = await prisma.menuCustomization.create({
            data: { menuItemId: menuItem.id, name: 'Size', isRequired: true, minSelect: 1, maxSelect: 1, sortOrder: 1 },
          });
          await prisma.menuCustomizationOption.createMany({
            data: [
              { customizationId: size.id, name: 'Regular', price: 0, isDefault: true, sortOrder: 1 },
              { customizationId: size.id, name: 'Large', price: 60, sortOrder: 2 },
              { customizationId: size.id, name: 'Family Pack', price: 140, sortOrder: 3 },
            ],
          });

          const addons = await prisma.menuCustomization.create({
            data: { menuItemId: menuItem.id, name: 'Add-ons', isRequired: false, minSelect: 0, maxSelect: 3, sortOrder: 2 },
          });
          await prisma.menuCustomizationOption.createMany({
            data: [
              { customizationId: addons.id, name: 'Extra Cheese', price: 35, sortOrder: 1 },
              { customizationId: addons.id, name: 'Extra Protein', price: 70, sortOrder: 2 },
              { customizationId: addons.id, name: 'No Onion Garlic', price: 0, sortOrder: 3 },
            ],
          });
        }
      }
    }
    created.push({ restaurantId: restaurant.id, itemIds });
  }

  return created;
}

async function seedUsersAndDeliveryPartners() {
  const passwordHash = await bcrypt.hash(STAFF_PASSWORD, 12);
  const customerIds = Array.from({ length: 25 }, (_, index) => `${PREFIX}-customer-${index + 1}`);
  const deliveryIds = Array.from({ length: 10 }, (_, index) => `${PREFIX}-delivery-${index + 1}`);

  for (const [index, restaurant] of restaurants.entries()) {
    await prisma.user.createMany({
      data: [
        {
          id: `${PREFIX}-owner-${index + 1}`,
          tenantId: TENANT_ID,
          phone: phoneFor(700000 + index),
          email: `owner.${restaurant.slug}@isoftwarelab.com`,
          passwordHash,
          name: `${restaurant.name} Owner`,
          role: 'RESTAURANT_OWNER',
          restaurantId: restaurant.id,
          isActive: true,
          isVerified: true,
        },
        {
          id: `${PREFIX}-manager-${index + 1}`,
          tenantId: TENANT_ID,
          phone: phoneFor(710000 + index),
          email: `manager.${restaurant.slug}@isoftwarelab.com`,
          passwordHash,
          name: `${restaurant.name} Manager`,
          role: 'RESTAURANT_MANAGER',
          restaurantId: restaurant.id,
          isActive: true,
          isVerified: true,
        },
        {
          id: `${PREFIX}-kitchen-${index + 1}`,
          tenantId: TENANT_ID,
          phone: phoneFor(720000 + index),
          email: `kitchen.${restaurant.slug}@isoftwarelab.com`,
          passwordHash,
          name: `${restaurant.name} Kitchen`,
          role: 'KITCHEN_STAFF',
          restaurantId: restaurant.id,
          isActive: true,
          isVerified: true,
        },
      ],
    });
  }

  for (const [index, id] of customerIds.entries()) {
    await prisma.user.create({
      data: {
        id,
        tenantId: TENANT_ID,
        phone: phoneFor(800000 + index),
        email: `customer${index + 1}@isoftwarelab.com`,
        name: `Full Test Customer ${index + 1}`,
        role: 'CUSTOMER',
        isActive: index % 13 !== 0,
        isVerified: true,
        isGoldMember: index % 4 === 0,
        goldMembershipSource: index % 4 === 0 ? 'full-test' : null,
        goldMembershipActivatedAt: index % 4 === 0 ? daysFromNow(-15) : null,
        goldMembershipExpiresAt: index % 4 === 0 ? daysFromNow(45) : null,
      },
    });
    await prisma.address.create({
      data: {
        id: `${PREFIX}-address-${index + 1}`,
        userId: id,
        type: index % 2 === 0 ? 'HOME' : 'WORK',
        label: index % 2 === 0 ? 'Home' : 'Office',
        addressLine1: `${100 + index}, Full Test Street ${index + 1}`,
        addressLine2: index % 3 === 0 ? 'Near template landmark' : null,
        landmark: 'Full Test Landmark',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: restaurants[index % restaurants.length].pincode,
        latitude: 12.9 + index * 0.004,
        longitude: 77.55 + index * 0.004,
        isDefault: true,
      },
    });
  }

  for (const [index, id] of deliveryIds.entries()) {
    await prisma.user.create({
      data: {
        id,
        tenantId: TENANT_ID,
        phone: phoneFor(900000 + index),
        email: `delivery${index + 1}@isoftwarelab.com`,
        name: `Full Test Delivery Partner ${index + 1}`,
        role: 'DELIVERY_PARTNER',
        isActive: index % 9 !== 0,
        isVerified: index % 8 !== 0,
      },
    });
    await (prisma as any).deliveryVehicle.create({
      data: {
        tenantId: TENANT_ID,
        deliverymanId: id,
        vehicleType: index % 3 === 0 ? 'BIKE' : index % 3 === 1 ? 'SCOOTER' : 'CYCLE',
        vehicleNumber: `KA01FT${String(1000 + index)}`,
        licenseNumber: `DLFULLTEST${String(index + 1).padStart(2, '0')}`,
        insuranceNumber: `INSFULLTEST${String(index + 1).padStart(2, '0')}`,
        isActive: true,
      },
    });
    await (prisma as any).kycDocument.createMany({
      data: [
        {
          tenantId: TENANT_ID,
          ownerType: 'DELIVERYMAN',
          ownerId: id,
          documentType: 'AADHAAR',
          documentNumber: `XXXX-XXXX-${3000 + index}`,
          status: index % 8 === 0 ? 'PENDING' : 'VERIFIED',
          reviewedAt: index % 8 === 0 ? null : new Date(),
        },
        {
          tenantId: TENANT_ID,
          ownerType: 'DELIVERYMAN',
          ownerId: id,
          documentType: 'DRIVING_LICENSE',
          documentNumber: `DL-FT-${3000 + index}`,
          status: index % 8 === 0 ? 'PENDING' : 'VERIFIED',
          reviewedAt: index % 8 === 0 ? null : new Date(),
        },
      ],
    });
    const wallet = await (prisma as any).wallet.create({
      data: { tenantId: TENANT_ID, ownerType: 'DELIVERYMAN', ownerId: id, balance: 500 + index * 175, currency: 'INR' },
    });
    await (prisma as any).walletTransaction.create({
      data: {
        tenantId: TENANT_ID,
        walletId: wallet.id,
        ownerType: 'DELIVERYMAN',
        ownerId: id,
        type: 'CREDIT',
        amount: 500 + index * 175,
        openingBalance: 0,
        closingBalance: 500 + index * 175,
        referenceType: 'FULL_TEST_OPENING_BALANCE',
        referenceId: id,
        note: 'Opening balance for full testing seed',
      },
    });
    await (prisma as any).deliveryShift.create({
      data: {
        tenantId: TENANT_ID,
        deliverymanId: id,
        startsAt: daysFromNow(-index),
        isOnline: index % 2 === 0,
        lastLat: 12.92 + index * 0.01,
        lastLng: 77.58 + index * 0.01,
        lastSeenAt: new Date(),
      },
    });
  }

  return { customerIds, deliveryIds };
}

async function seedCouponsPromotionsAndApplications(menuItems: string[]) {
  const couponData = [
    ['FULLTEST10', '10 percent off', 'PERCENTAGE', 10, 199, 75, false],
    ['FULLTEST20', '20 percent off', 'PERCENTAGE', 20, 399, 150, false],
    ['FULLTESTFLAT75', 'Flat 75 off', 'FLAT', 75, 299, null, false],
    ['FULLTESTFLAT150', 'Flat 150 off', 'FLAT', 150, 699, null, false],
    ['FULLTESTFREEDEL', 'Free delivery', 'FREE_DELIVERY', 0, 149, null, false],
    ['FULLTESTFIRST', 'First order special', 'PERCENTAGE', 35, 249, 200, true],
    ['FULLTESTBOGO', 'Buy one get one', 'BUY_ONE_GET_ONE', 1, 499, null, false],
    ['FULLTESTLUNCH', 'Lunch rush deal', 'FLAT', 90, 249, null, false],
    ['FULLTESTDINNER', 'Dinner saver', 'PERCENTAGE', 18, 599, 180, false],
    ['FULLTESTGOLD', 'Gold member test coupon', 'PERCENTAGE', 25, 349, 250, false],
    ['FULLTESTEXPIRED', 'Expired coupon test', 'FLAT', 100, 299, null, false],
    ['FULLTESTINACTIVE', 'Inactive coupon test', 'PERCENTAGE', 50, 999, 300, false],
  ];

  for (const [index, coupon] of couponData.entries()) {
    await prisma.coupon.create({
      data: {
        tenantId: TENANT_ID,
        code: coupon[0] as string,
        title: coupon[1] as string,
        description: `Full test coupon ${coupon[0]}`,
        type: coupon[2] as any,
        value: coupon[3] as number,
        minOrderAmount: coupon[4] as number,
        maxDiscount: coupon[5] as number | null,
        usageLimit: 500,
        usageCount: index === 11 ? 12 : 0,
        perUserLimit: 2,
        validFrom: index === 10 ? daysFromNow(-30) : daysFromNow(-5),
        validUntil: index === 10 ? daysFromNow(-1) : daysFromNow(60),
        isActive: index !== 11,
        isFirstOrderOnly: coupon[6] as boolean,
        applicableItems: index % 3 === 0 ? menuItems.slice(index, index + 5) : undefined,
      },
    });
  }

  for (let index = 0; index < 14; index += 1) {
    await prisma.promotion.create({
      data: {
        tenantId: TENANT_ID,
        title: `Full Test Banner ${index + 1}`,
        type: index % 3 === 0 ? 'DEAL_OF_THE_DAY' : index % 3 === 1 ? 'SPECIAL_OFFER' : 'STANDARD',
        description: `Banner coverage for carousel, item deep-link, inactive, scheduled, and sort-order testing ${index + 1}.`,
        imageUrl: imagePool[index % imagePool.length],
        linkUrl: index % 2 === 0 ? `/menu/items/${menuItems[index % menuItems.length]}` : '/admin/promotions',
        menuItemId: index % 2 === 0 ? menuItems[index % menuItems.length] : null,
        position: index + 1,
        displayDurationSeconds: 3 + (index % 5),
        isActive: index !== 13,
        startDate: index === 12 ? daysFromNow(5) : daysFromNow(-5),
        endDate: index === 13 ? daysFromNow(-1) : daysFromNow(30),
      },
    });
  }

  for (let index = 0; index < 8; index += 1) {
    await (prisma as any).partnerApplication.create({
      data: {
        tenantId: TENANT_ID,
        type: index % 2 === 0 ? 'RESTAURANT' : 'DELIVERYMAN',
        status: index % 3 === 0 ? 'PENDING' : index % 3 === 1 ? 'APPROVED' : 'REJECTED',
        applicantName: `Full Test Applicant ${index + 1}`,
        phone: `+9197009${String(index).padStart(5, '0')}`,
        email: `applicant${index + 1}@isoftwarelab.com`,
        businessName: index % 2 === 0 ? `Full Test Applicant Restaurant ${index + 1}` : null,
        vehicleType: index % 2 === 1 ? 'BIKE' : null,
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        addressLine1: `${index + 1}, Applicant Street`,
        payload: { source: 'full-test-seed', score: index + 1 },
        reviewedAt: index % 3 === 0 ? null : new Date(),
        rejectionReason: index % 3 === 2 ? 'Full test rejection path' : null,
      },
    });
  }
}

async function seedOrdersReviewsAndUserData(
  restaurantItems: Array<{ restaurantId: string; itemIds: string[] }>,
  customerIds: string[],
  deliveryIds: string[],
) {
  const statuses = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as const;
  const paymentMethods = ['CASH', 'UPI', 'CARD', 'WALLET', 'NET_BANKING'] as const;
  const orderIds = Array.from({ length: 80 }, (_, index) => `${PREFIX}-order-${index + 1}`);

  for (const [index, customerId] of customerIds.entries()) {
    const restaurant = restaurants[index % restaurants.length];
    const items = restaurantItems[index % restaurantItems.length].itemIds;
    await prisma.favorite.create({ data: { userId: customerId, restaurantId: restaurant.id } });
    await prisma.notification.create({
      data: {
        userId: customerId,
        title: `Full Test Notification ${index + 1}`,
        body: 'Seeded notification for unread/read notification testing.',
        data: { source: 'full-test-seed', index },
        isRead: index % 3 === 0,
        readAt: index % 3 === 0 ? new Date() : null,
      },
    });
    const cart = await prisma.cart.create({ data: { userId: customerId } });
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        menuItemId: items[index % items.length],
        quantity: 1 + (index % 3),
        customizations: { size: 'Regular', addon: index % 2 === 0 ? 'Extra Cheese' : 'No Onion Garlic' },
        specialInstructions: 'Full test cart item',
      },
    });
  }

  for (let index = 0; index < orderIds.length; index += 1) {
    const restaurantBucket = restaurantItems[index % restaurantItems.length];
    const restaurant = restaurants.find((row) => row.id === restaurantBucket.restaurantId) ?? restaurants[0];
    const customerId = customerIds[index % customerIds.length];
    const deliveryId = deliveryIds[index % deliveryIds.length];
    const status = statuses[index % statuses.length];
    const paymentMethod = paymentMethods[index % paymentMethods.length];
    const itemId = restaurantBucket.itemIds[index % restaurantBucket.itemIds.length];
    const menuItem = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!menuItem) continue;

    const addressId = `${PREFIX}-address-${(index % customerIds.length) + 1}`;
    const isAssigned = status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED';
    const subtotal = menuItem.price * (1 + (index % 3));
    const deliveryFee = restaurant.deliveryFee;
    const discount = index % 5 === 0 ? 50 : 0;
    const taxAmount = Math.round(subtotal * 0.05);
    const total = subtotal + taxAmount + deliveryFee + 10 - discount;

    await prisma.order.create({
      data: {
        id: orderIds[index],
        orderNumber: `FT-${String(10000 + index)}`,
        userId: customerId,
        restaurantId: restaurant.id,
        tenantId: TENANT_ID,
        addressId,
        orderType: index % 9 === 0 ? 'TAKEAWAY' : 'DELIVERY',
        status,
        subtotal,
        taxAmount,
        deliveryFee,
        packagingFee: 10,
        discount,
        total,
        paymentStatus: status === 'PENDING' ? 'PENDING' : status === 'REFUNDED' ? 'REFUNDED' : 'PAID',
        paymentMethod,
        paymentId: paymentMethod === 'CASH' ? null : `pay_full_test_${index}`,
        couponCode: index % 5 === 0 ? 'FULLTEST10' : null,
        specialInstructions: index % 4 === 0 ? 'Full test no cutlery' : null,
        prepTimeMinutes: 20 + (index % 20),
        estimatedDeliveryAt: daysFromNow(0),
        confirmedAt: status === 'PENDING' ? null : daysFromNow(-1),
        preparingAt: ['PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status) ? daysFromNow(-1) : null,
        readyAt: ['READY', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status) ? daysFromNow(-1) : null,
        deliveredAt: status === 'DELIVERED' ? daysFromNow(index % 2 === 0 ? 0 : -1) : null,
        cancelledAt: status === 'CANCELLED' ? daysFromNow(-1) : null,
        cancellationReason: status === 'CANCELLED' ? 'Full test cancellation' : null,
        deliveryPartnerId: isAssigned ? deliveryId : null,
        deliveryPartnerName: isAssigned ? `Full Test Delivery Partner ${(index % deliveryIds.length) + 1}` : null,
        deliveryPartnerPhone: isAssigned ? phoneFor(900000 + (index % deliveryIds.length)) : null,
        items: {
          create: [
            {
              menuItemId: itemId,
              name: menuItem.name,
              quantity: 1 + (index % 3),
              unitPrice: menuItem.price,
              totalPrice: subtotal,
              customizations: { size: index % 2 === 0 ? 'Regular' : 'Large' },
              specialInstructions: 'Full test order item',
            },
          ],
        },
        statusHistory: {
          create: [
            { status: 'PENDING', note: 'Full test order placed', createdBy: customerId },
            ...(status === 'PENDING' ? [] : [{ status, note: `Full test status ${status}`, createdBy: `${PREFIX}-manager-${(index % restaurants.length) + 1}` }]),
          ],
        },
      } as any,
    });

    if (status === 'DELIVERED' && index % 2 === 0) {
      await prisma.review.create({
        data: {
          userId: customerId,
          restaurantId: restaurant.id,
          orderId: orderIds[index],
          menuItemId: itemId,
          rating: 3 + (index % 3),
          comment: `Full test review for ${restaurant.name}`,
          isVerified: true,
          isVisible: index % 10 !== 0,
          reply: index % 4 === 0 ? 'Thanks for testing this flow.' : null,
          repliedAt: index % 4 === 0 ? new Date() : null,
        },
      });
    }

    if (paymentMethod === 'CASH' && isAssigned) {
      await (prisma as any).cashCollection.create({
        data: {
          tenantId: TENANT_ID,
          collectorType: 'DELIVERYMAN',
          collectorId: deliveryId,
          orderId: orderIds[index],
          amount: total,
          status: index % 3 === 0 ? 'COLLECTED' : 'PENDING',
          collectedBy: index % 3 === 0 ? deliveryId : null,
          collectedAt: index % 3 === 0 ? new Date() : null,
          note: 'Full test COD collection',
        },
      });
    }
  }

  for (let index = 0; index < 3; index += 1) {
    await (prisma as any).withdrawRequest.create({
      data: {
        tenantId: TENANT_ID,
        ownerType: 'DELIVERYMAN',
        ownerId: deliveryIds[index],
        amount: 300 + index * 100,
        status: index === 0 ? 'PENDING' : index === 1 ? 'APPROVED' : 'PAID',
        fundAccountType: 'UPI',
        upi: `fulltest${index + 1}@upi`,
        note: 'Full test withdraw request',
        requestedBy: deliveryIds[index],
      },
    });
  }
}

async function main() {
  console.log('Full testing seed starting. This creates a large QA dataset.');
  console.log(`Tenant: ${TENANT_ID}`);

  await cleanFullTestData();
  await seedTenant();
  await seedSettingsAndZones();
  const restaurantItems = await seedRestaurantsAndMenus();
  const users = await seedUsersAndDeliveryPartners();
  const allMenuItems = restaurantItems.flatMap((restaurant) => restaurant.itemIds);
  await seedCouponsPromotionsAndApplications(allMenuItems);
  await seedOrdersReviewsAndUserData(restaurantItems, users.customerIds, users.deliveryIds);

  console.log('Full testing seed ready.');
  console.log(`Restaurants: ${restaurants.length}`);
  console.log(`Menu items: ${allMenuItems.length}`);
  console.log('Customers: 25');
  console.log('Delivery partners: 10');
  console.log('Orders: 80');
  console.log(`Staff password for generated owners/managers/kitchen: ${STAFF_PASSWORD}`);
  console.log(`Delivery partner OTP for generated phones: ${DEV_OTP}`);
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
