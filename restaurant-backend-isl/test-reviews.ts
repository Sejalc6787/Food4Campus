import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkReviews() {
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      menuItem: true,
      restaurant: true
    }
  });

  console.log("Latest Reviews:");
  for (const r of reviews) {
    console.log(`ID: ${r.id} | Order: ${r.orderId} | Menu Item: ${r.menuItem?.name || 'NULL'} (${r.menuItemId}) | Rating: ${r.rating}`);
  }
}

checkReviews().finally(() => prisma.$disconnect()).catch(console.error);
