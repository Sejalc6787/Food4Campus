import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const restaurants = await prisma.restaurant.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });

  console.log(`Syncing real ratings for ${restaurants.length} restaurants...`);

  for (const restaurant of restaurants) {
    const stats = await prisma.review.aggregate({
      where: {
        restaurantId: restaurant.id,
        isVisible: true,
      },
      _avg: { rating: true },
      _count: { id: true },
    });

    const rating = stats._avg.rating ?? 0;
    const totalRatings = stats._count.id;

    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: { rating, totalRatings },
    });

    console.log(`${restaurant.name}: ${rating.toFixed(1)} (${totalRatings} reviews)`);
  }

  console.log('Rating sync complete.');
}

main()
  .catch((error) => {
    console.error('Rating sync failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
