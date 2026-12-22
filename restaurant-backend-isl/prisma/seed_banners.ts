import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TENANT_ID = process.env['TENANT_ID'] || 'dharfar';

async function main() {
  console.log('🌱 Seed starting: Real-looking banners for Dharfar...\n');

  // Find some real menu items to link to
  const items = await prisma.menuItem.findMany({
    take: 10,
    select: { id: true, name: true }
  });

  const biryani = items.find(i => i.name.toLowerCase().includes('biryani'));
  const pizza = items.find(i => i.name.toLowerCase().includes('pizza'));
  const avocado = items.find(i => i.name.toLowerCase().includes('avocado'));

  // Clear existing promotions for this tenant
  await prisma.promotion.deleteMany({ where: { tenantId: TENANT_ID } });

  const banners = [
    {
      tenantId: TENANT_ID,
      title: 'Welcome to Dharfar! 🎉',
      description: 'Explore sample outlets, menus, delivery zones, and admin workflows.',
      imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200',
      type: 'STANDARD',
      position: 1,
      isActive: true,
      displayDurationSeconds: 4,
    },
    {
      tenantId: TENANT_ID,
      title: 'Legendary Biryanis',
      description: 'Authentic Dum Biryani, slow-cooked to perfection. Taste the tradition.',
      imageUrl: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200',
      type: 'SPECIAL_OFFER',
      menuItemId: (await prisma.menuItem.findFirst({ where: { name: { contains: 'Biryani' } } }))?.id,
      position: 2,
      isActive: true,
      displayDurationSeconds: 5,
    },
    {
      tenantId: TENANT_ID,
      title: 'Artisanal Pizza Special 🍕',
      description: 'Buy 1 Get 1 Free on all Gourmet Pizzas every weekend!',
      imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200',
      type: 'DEAL_OF_THE_DAY',
      menuItemId: (await prisma.menuItem.findFirst({ where: { name: { contains: 'Pizza' } } }))?.id,
      position: 3,
      isActive: true,
      displayDurationSeconds: 4,
    },
    {
      tenantId: TENANT_ID,
      title: 'Healthy Living, Happy You 🥗',
      description: 'Explore our new range of Vegan & Keto-friendly bowls.',
      imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200',
      type: 'STANDARD',
      menuItemId: (await prisma.menuItem.findFirst({ where: { name: { contains: 'Avocado' } } }))?.id,
      position: 4,
      isActive: true,
      displayDurationSeconds: 4,
    },
  ];

  for (const banner of banners) {
    await prisma.promotion.create({ data: banner as any });
  }

  console.log('✅ Successfully seeded 4 banners!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding banners:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
