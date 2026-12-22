import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const categories = await prisma.menuCategory.findMany({
    where: {
      name: { in: ['All-Day Breakfast', 'Fresh Pastas', 'Wok Specialties', 'Global Starters', 'Desserts', 'Beverages', 'Sides & Raitas'] }
    },
    select: { name: true, imageUrl: true }
  });

  const items = await prisma.menuItem.findMany({
    where: {
      name: { in: ['Pancakes with berries', 'Lasagna (Veg)', 'Prawn Tempura', 'Chocolate Lava Cake', 'Pina Colada Mocktail', 'Gulab Jamun (2pcs)', 'Cold Coffee with Icecream'] }
    },
    select: { name: true, imageUrl: true }
  });

  console.log('--- Categories ---');
  console.log(JSON.stringify(categories, null, 2));
  console.log('--- Items ---');
  console.log(JSON.stringify(items, null, 2));
}

main().finally(() => prisma.$disconnect());
