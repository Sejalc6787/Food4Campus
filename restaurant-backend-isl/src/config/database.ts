import './load-env.js';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const { Pool } = pg;

const DATABASE_URL = process.env['DATABASE_URL'];

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set in .env — database features will not work.');
  console.error('   Copy .env.example to .env and configure DATABASE_URL.');
}

const usesNeonSsl =
  Boolean(DATABASE_URL?.includes('neon.tech')) ||
  Boolean(DATABASE_URL?.includes('sslmode=require'));

// Create PostgreSQL connection pool (uses Neon pooled DATABASE_URL in cloud environments)
const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ...(usesNeonSsl ? { ssl: { rejectUnauthorized: true } } : {}),
});

// Create Prisma adapter
const adapter = new PrismaPg(pool);

// Create a single PrismaClient instance
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const isDev = process.env['NODE_ENV'] === 'development';

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: isDev ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
  await pool.end();
});

export default prisma;
