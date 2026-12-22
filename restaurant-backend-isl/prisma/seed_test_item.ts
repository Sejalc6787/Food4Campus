import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const restaurant = await prisma.restaurant.findFirst();
  if (!restaurant) {
    console.log("No restaurant found!");
    return;
  }
  
  let category = await prisma.menuCategory.findFirst({
    where: { restaurantId: restaurant.id, name: 'Testing' }
  });

  if (!category) {
    category = await prisma.menuCategory.create({
      data: {
        restaurantId: restaurant.id,
        name: 'Testing',
        sortOrder: 99,
        imageUrl: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?w=400',
      }
    });
  }

  const existing = await prisma.menuItem.findFirst({
    where: { restaurantId: restaurant.id, name: 'Test Razorpay Payment Item' }
  });

  if (!existing) {
    await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: category.id,
        name: 'Test Razorpay Payment Item',
        description: 'Testing item for Razorpay payment exactly worth INR 1.',
        price: 1.0,
        isVeg: true,
        isAvailable: true,
        isPopular: true,
        imageUrl: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?w=600'
      }
    });
    console.log("✅ Test food item seeded successfully!");
  } else {
    console.log("⚠️ Test item already exists!");
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); await pool.end(); });
