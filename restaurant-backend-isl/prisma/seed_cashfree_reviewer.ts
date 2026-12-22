import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const tenantId = process.env['TENANT_ID'] || 'dharfar';
  const digits = process.env['REVIEW_PHONE']?.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const restaurantId = process.env['REVIEW_RESTAURANT_ID'];
  if (!digits || (digits !== '1234567890' && !/^[6-9]\d{9}$/.test(digits)) || !restaurantId) {
    throw new Error('Set REVIEW_PHONE (1234567890 for review only, or a number you control) and REVIEW_RESTAURANT_ID.');
  }
  const phone = `+91${digits}`;
  const password = process.env['REVIEW_PASSWORD'] || `Review!${randomBytes(12).toString('hex')}`;
  if (password.length < 6) throw new Error('REVIEW_PASSWORD must contain at least 6 characters.');
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { tenantId_phone: { tenantId, phone } } });
    if (existing) {
      if (process.env['REVIEW_USE_EXISTING'] !== 'true') {
        throw new Error('Phone already registered. Set REVIEW_USE_EXISTING=true with its current password to add a review address.');
      }
      if (existing.role !== 'CUSTOMER' || !existing.isActive || !existing.isVerified ||
          !existing.passwordHash || !(await bcrypt.compare(password, existing.passwordHash))) {
        throw new Error('Existing account must be an active, verified customer with the supplied password.');
      }
    }
    const restaurant = await tx.restaurant.findFirst({
      where: { id: restaurantId, tenantId, status: 'ACTIVE', isOpen: true },
    });
    if (!restaurant || restaurant.latitude == null || restaurant.longitude == null ||
        !Number.isFinite(restaurant.latitude) || Math.abs(restaurant.latitude) > 90 ||
        !Number.isFinite(restaurant.longitude) || Math.abs(restaurant.longitude) > 180 ||
        !restaurant.addressLine1 || !restaurant.city || !restaurant.state || !restaurant.pincode) {
      throw new Error('Choose an open, active restaurant with valid coordinates and a complete address.');
    }
    const availableItems = await tx.menuItem.count({
      where: { restaurantId, isAvailable: true, OR: [{ remainingStock: null }, { remainingStock: { gt: 0 } }] },
    });
    if (!availableItems) throw new Error('Restaurant has no available menu items.');
    const address = {
      type: 'OTHER' as const, label: 'Review service-area address', isDefault: true,
      addressLine1: restaurant.addressLine1, addressLine2: restaurant.addressLine2,
      city: restaurant.city, state: restaurant.state, pincode: restaurant.pincode,
      latitude: restaurant.latitude, longitude: restaurant.longitude,
    };
    if (existing) {
      const saved = await tx.address.findFirst({
        where: { userId: existing.id, label: address.label },
      });
      await tx.address.updateMany({ where: { userId: existing.id, isDefault: true }, data: { isDefault: false } });
      if (saved) {
        await tx.address.update({ where: { id: saved.id }, data: address });
      } else {
        await tx.address.create({ data: { ...address, userId: existing.id } });
      }
      return existing;
    }
    return tx.user.create({
      data: {
        tenantId, phone, passwordHash, name: 'Cashfree Review', role: 'CUSTOMER',
        isActive: true, isVerified: true,
        addresses: {
          create: address,
        },
      },
    });
  });
  console.log(`Review account ready for tenant ${tenantId}: ${user.id}`);
  console.log(`Phone: ${phone}\nPassword: ${password}`);
  console.log('Use Login, not Sign up. Select the saved review address and the chosen restaurant.');
  console.log('Payments remain real. Do not fulfill review orders; coordinate cancellation/refunds.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Review account setup failed');
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
  await pool.end();
});
