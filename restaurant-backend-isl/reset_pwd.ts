import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const hash = await bcrypt.hash("Admin@123", 12);
  await prisma.user.updateMany({
    where: { email: "admin@dharfar.com" },
    data: { passwordHash: hash }
  });
  console.log("Password reset for admin@dharfar.com to Admin@123");
}
main().finally(() => prisma.$disconnect());
