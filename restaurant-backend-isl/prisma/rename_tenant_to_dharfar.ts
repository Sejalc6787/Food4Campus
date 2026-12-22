import { prisma } from '../src/config/database.js';

const OLD_TENANT_ID = process.env['OLD_TENANT_ID'] || 'isoftwarelab-template';
const NEW_TENANT_ID = process.env['TENANT_ID'] || 'dharfar';

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

async function main() {
  if (!NEW_TENANT_ID || OLD_TENANT_ID === NEW_TENANT_ID) {
    console.log(`Tenant already set to ${NEW_TENANT_ID}`);
    return;
  }

  const oldTenant = await prisma.tenant.findUnique({ where: { id: OLD_TENANT_ID } });
  const newTenant = await prisma.tenant.findUnique({ where: { id: NEW_TENANT_ID } });

  if (oldTenant && newTenant) {
    throw new Error(
      `Both tenants exist (${OLD_TENANT_ID}, ${NEW_TENANT_ID}). Merge manually before running this script.`,
    );
  }

  if (oldTenant) {
    await prisma.tenant.update({
      where: { id: OLD_TENANT_ID },
      data: {
        id: NEW_TENANT_ID,
        slug: NEW_TENANT_ID,
        name: 'Dharfar',
        appName: 'Dharfar',
      },
    });
  } else if (!newTenant) {
    await prisma.tenant.create({
      data: {
        id: NEW_TENANT_ID,
        slug: NEW_TENANT_ID,
        name: 'Dharfar',
        appName: 'Dharfar',
        tagline: 'Food ordering and restaurant operations, built for speed.',
        currency: 'INR',
      },
    });
  }

  const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name = 'tenantId'
    ORDER BY table_name
  `;

  for (const row of tables) {
    const table = quoteIdentifier(row.table_name);
    await prisma.$executeRawUnsafe(
      `UPDATE ${table} SET "tenantId" = $1 WHERE "tenantId" = $2`,
      NEW_TENANT_ID,
      OLD_TENANT_ID,
    );
  }

  await prisma.tenant.update({
    where: { id: NEW_TENANT_ID },
    data: { slug: NEW_TENANT_ID, name: 'Dharfar', appName: 'Dharfar' },
  });

  console.log(`Tenant migrated: ${OLD_TENANT_ID} -> ${NEW_TENANT_ID}`);
}

main()
  .catch((error) => {
    console.error('Tenant rename failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
