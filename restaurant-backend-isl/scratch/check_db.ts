import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const restaurants = await prisma.restaurant.findMany({
    select: { id: true, name: true, status: true, tenantId: true }
  });
  console.log('Restaurants in DB:', JSON.stringify(restaurants, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
