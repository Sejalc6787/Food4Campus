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

type DemoItem = {
  name: string;
  description: string;
  price: number;
  discountedPrice?: number;
  imageUrl: string;
  isVeg: boolean;
  isBestSeller?: boolean;
  isPopular?: boolean;
  spiceLevel?: number;
};

type DemoRestaurant = {
  id: string;
  slug: string;
  name: string;
  description: string;
  phone: string;
  email: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerName: string;
  addressLine1: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  cuisineTypes: string[];
  avgCostForTwo: number;
  deliveryFee: number;
  rating: number;
  totalRatings: number;
  coverImageUrl: string;
  logoUrl: string;
  categoryName: string;
  categoryImageUrl: string;
  items: DemoItem[];
};

const restaurants: DemoRestaurant[] = [
  {
    id: 'dharfar-demo-tandoor-house',
    slug: 'dharfar-tandoor-house',
    name: 'Dharfar Tandoor House',
    description: 'North Indian, kebabs, biryani, curries, and fresh breads.',
    phone: '+919700000001',
    email: 'tandoor@dharfar.com',
    ownerEmail: 'owner.tandoor@dharfar.com',
    ownerPhone: '+919700000101',
    ownerName: 'Tandoor House Owner',
    addressLine1: '80 Feet Road, Koramangala 4th Block',
    area: 'Koramangala',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    latitude: 12.934533,
    longitude: 77.626579,
    cuisineTypes: ['North Indian', 'Biryani', 'Kebabs'],
    avgCostForTwo: 650,
    deliveryFee: 35,
    rating: 4.6,
    totalRatings: 428,
    coverImageUrl: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
    categoryName: 'Tandoor Specials',
    categoryImageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600',
    items: [
      {
        name: 'Chicken Dum Biryani',
        description: 'Fragrant basmati rice layered with slow-cooked chicken and spices.',
        price: 320,
        discountedPrice: 255,
        imageUrl: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800',
        isVeg: false,
        isBestSeller: true,
        spiceLevel: 2,
      },
      {
        name: 'Paneer Tikka Masala',
        description: 'Charred paneer simmered in a rich onion-tomato gravy.',
        price: 260,
        discountedPrice: 210,
        imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=800',
        isVeg: true,
        isPopular: true,
        spiceLevel: 2,
      },
      {
        name: 'Butter Chicken',
        description: 'Creamy tomato curry with tender tandoori chicken pieces.',
        price: 340,
        discountedPrice: 275,
        imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800',
        isVeg: false,
        isBestSeller: true,
        spiceLevel: 1,
      },
      {
        name: 'Tandoori Mushroom',
        description: 'Smoky mushrooms marinated with hung curd and tandoori masala.',
        price: 220,
        discountedPrice: 175,
        imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800',
        isVeg: true,
        spiceLevel: 2,
      },
      {
        name: 'Garlic Butter Naan',
        description: 'Soft naan finished with garlic, coriander, and butter.',
        price: 75,
        discountedPrice: 55,
        imageUrl: 'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=800',
        isVeg: true,
      },
    ],
  },
  {
    id: 'dharfar-demo-pizza-bowl',
    slug: 'dharfar-pizza-bowl',
    name: 'Dharfar Pizza & Bowl Co.',
    description: 'Pizzas, pasta bowls, burgers, wraps, and fresh salads.',
    phone: '+919700000002',
    email: 'pizzabowl@dharfar.com',
    ownerEmail: 'owner.pizzabowl@dharfar.com',
    ownerPhone: '+919700000102',
    ownerName: 'Pizza Bowl Owner',
    addressLine1: '100 Feet Road, Indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    latitude: 12.978369,
    longitude: 77.640835,
    cuisineTypes: ['Pizza', 'Burgers', 'Healthy'],
    avgCostForTwo: 700,
    deliveryFee: 32,
    rating: 4.5,
    totalRatings: 376,
    coverImageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
    categoryName: 'Pizza & Bowls',
    categoryImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600',
    items: [
      {
        name: 'Margherita Pizza',
        description: 'Classic cheese pizza with basil, mozzarella, and tomato sauce.',
        price: 280,
        discountedPrice: 220,
        imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800',
        isVeg: true,
        isBestSeller: true,
      },
      {
        name: 'Peri Peri Chicken Burger',
        description: 'Crispy chicken patty, peri peri mayo, lettuce, and cheese.',
        price: 240,
        discountedPrice: 190,
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800',
        isVeg: false,
        isPopular: true,
        spiceLevel: 2,
      },
      {
        name: 'Avocado Protein Bowl',
        description: 'Avocado, grains, roasted vegetables, sprouts, and house dressing.',
        price: 310,
        discountedPrice: 245,
        imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
        isVeg: true,
        isPopular: true,
      },
      {
        name: 'Creamy Alfredo Pasta',
        description: 'Penne tossed in parmesan cream sauce with herbs and vegetables.',
        price: 300,
        discountedPrice: 240,
        imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=800',
        isVeg: true,
      },
      {
        name: 'Loaded Cheese Fries',
        description: 'Crispy fries topped with cheese sauce and peri peri seasoning.',
        price: 180,
        discountedPrice: 140,
        imageUrl: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=800',
        isVeg: true,
        spiceLevel: 1,
      },
    ],
  },
];

async function seedRestaurant(spec: DemoRestaurant, passwordHash: string) {
  await prisma.restaurant.upsert({
    where: { id: spec.id },
    update: {
      tenantId: TENANT_ID,
      name: spec.name,
      slug: spec.slug,
      description: spec.description,
      phone: spec.phone,
      email: spec.email,
      addressLine1: spec.addressLine1,
      addressLine2: spec.area,
      city: spec.city,
      state: spec.state,
      pincode: spec.pincode,
      latitude: spec.latitude,
      longitude: spec.longitude,
      logoUrl: spec.logoUrl,
      coverImageUrl: spec.coverImageUrl,
      images: [spec.coverImageUrl],
      cuisineTypes: spec.cuisineTypes,
      avgCostForTwo: spec.avgCostForTwo,
      rating: spec.rating,
      totalRatings: spec.totalRatings,
      status: 'ACTIVE',
      isOpen: true,
      openingTime: '10:00',
      closingTime: '23:30',
      prepTimeMinutes: 25,
      deliveryRadius: 25,
      minOrderAmount: 99,
      deliveryFee: spec.deliveryFee,
      freeDeliveryAbove: 499,
      isPureVeg: spec.items.every(item => item.isVeg),
    },
    create: {
      id: spec.id,
      tenantId: TENANT_ID,
      name: spec.name,
      slug: spec.slug,
      description: spec.description,
      phone: spec.phone,
      email: spec.email,
      addressLine1: spec.addressLine1,
      addressLine2: spec.area,
      city: spec.city,
      state: spec.state,
      pincode: spec.pincode,
      latitude: spec.latitude,
      longitude: spec.longitude,
      logoUrl: spec.logoUrl,
      coverImageUrl: spec.coverImageUrl,
      images: [spec.coverImageUrl],
      cuisineTypes: spec.cuisineTypes,
      avgCostForTwo: spec.avgCostForTwo,
      rating: spec.rating,
      totalRatings: spec.totalRatings,
      status: 'ACTIVE',
      isOpen: true,
      openingTime: '10:00',
      closingTime: '23:30',
      prepTimeMinutes: 25,
      deliveryRadius: 25,
      minOrderAmount: 99,
      deliveryFee: spec.deliveryFee,
      freeDeliveryAbove: 499,
      isPureVeg: spec.items.every(item => item.isVeg),
    },
  });

  await prisma.cartItem.deleteMany({
    where: { menuItem: { restaurantId: spec.id } },
  });
  await prisma.menuItem.deleteMany({ where: { restaurantId: spec.id } });
  await prisma.menuCategory.deleteMany({ where: { restaurantId: spec.id } });

  const category = await prisma.menuCategory.create({
    data: {
      restaurantId: spec.id,
      name: spec.categoryName,
      description: `${spec.name} demo menu`,
      imageUrl: spec.categoryImageUrl,
      sortOrder: 1,
      isActive: true,
    },
  });

  await prisma.menuItem.createMany({
    data: spec.items.map((item, index) => ({
      restaurantId: spec.id,
      categoryId: category.id,
      name: item.name,
      description: item.description,
      imageUrl: item.imageUrl,
      price: item.price,
      discountedPrice: item.discountedPrice,
      isVeg: item.isVeg,
      isVegan: false,
      isGlutenFree: false,
      spiceLevel: item.spiceLevel ?? 0,
      isAvailable: true,
      isPopular: item.isPopular ?? false,
      isBestSeller: item.isBestSeller ?? false,
      preparedStock: 100,
      remainingStock: 100,
      prepTimeMinutes: 15,
      servingSize: 'Serves 1',
      keyIngredients: [],
      sortOrder: index + 1,
    })),
  });

  await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: TENANT_ID, phone: spec.ownerPhone } },
    update: {
      tenantId: TENANT_ID,
      email: spec.ownerEmail,
      name: spec.ownerName,
      phone: spec.ownerPhone,
      role: 'RESTAURANT_OWNER',
      restaurantId: spec.id,
      passwordHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      tenantId: TENANT_ID,
      email: spec.ownerEmail,
      name: spec.ownerName,
      phone: spec.ownerPhone,
      role: 'RESTAURANT_OWNER',
      restaurantId: spec.id,
      passwordHash,
      isActive: true,
      isVerified: true,
    },
  });
}

async function main() {
  console.log('Seeding compact Dharfar demo: 2 restaurants x 5 items...');

  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {
      name: 'Dharfar',
      appName: 'Dharfar',
      tagline: 'Food ordering and restaurant operations, built for speed.',
      currency: 'INR',
      currencySymbol: 'Rs',
      isActive: true,
    },
    create: {
      id: TENANT_ID,
      slug: TENANT_ID,
      name: 'Dharfar',
      appName: 'Dharfar',
      tagline: 'Food ordering and restaurant operations, built for speed.',
      currency: 'INR',
      currencySymbol: 'Rs',
      isActive: true,
    },
  });

  await prisma.restaurant.updateMany({
    where: {
      tenantId: TENANT_ID,
      id: { notIn: restaurants.map(restaurant => restaurant.id) },
    },
    data: {
      status: 'INACTIVE',
      isOpen: false,
    },
  });

  const [adminHash, ownerHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, 12),
    bcrypt.hash(OWNER_PASSWORD, 12),
  ]);

  await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: TENANT_ID, phone: '+919999999999' } },
    update: {
      tenantId: TENANT_ID,
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      phone: '+919999999999',
      role: 'SUPER_ADMIN',
      restaurantId: null,
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
    create: {
      tenantId: TENANT_ID,
      email: 'admin@dharfar.com',
      name: 'Dharfar Admin',
      phone: '+919999999999',
      role: 'SUPER_ADMIN',
      restaurantId: null,
      passwordHash: adminHash,
      isActive: true,
      isVerified: true,
    },
  });

  for (const restaurant of restaurants) {
    await seedRestaurant(restaurant, ownerHash);
  }

  const activeRestaurants = await prisma.restaurant.findMany({
    where: { tenantId: TENANT_ID, status: 'ACTIVE' },
    select: {
      name: true,
      menuItems: {
        where: { isAvailable: true },
        select: { id: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  console.log('Done. Active demo restaurants:');
  for (const restaurant of activeRestaurants) {
    console.log(`- ${restaurant.name}: ${restaurant.menuItems.length} active items`);
    if (restaurant.menuItems.length !== 5) {
      throw new Error(`${restaurant.name} expected 5 active items, found ${restaurant.menuItems.length}`);
    }
  }
  if (activeRestaurants.length !== 2) {
    throw new Error(`Expected exactly 2 active restaurants, found ${activeRestaurants.length}`);
  }
  console.log(`Admin credential: admin@dharfar.com / ${ADMIN_PASSWORD}`);
  console.log(`Owner password for both restaurants: ${OWNER_PASSWORD}`);
}

main()
  .catch(error => {
    console.error('Failed to seed compact demo restaurants:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
