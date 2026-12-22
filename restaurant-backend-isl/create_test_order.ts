import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('📦 Creating test order for expanded menu...');
  
  const restaurantId = 'elato-restaurant-id';
  const tenantId = 'elato';
  const userId = 'demo-user-910000000000';
  const addressId = 'cmmvz9ahq0000vqxg2n6v4fsg';

  // We'll fetch a couple of menu item IDs from the DB to be safe
  const items = await prisma.menuItem.findMany({ take: 2 });
  if (items.length < 2) {
    console.error('❌ Not enough menu items found!');
    return;
  }

  try {
    const order = await prisma.order.create({
      data: {
        tenantId,
        restaurantId,
        userId,
        orderNumber: `ORD-${Date.now().toString().slice(-6)}`,
        status: 'PENDING',
        subtotal: items[0].price + items[1].price,
        taxAmount: 0,
        deliveryFee: 0,
        packagingFee: 0,
        discount: 0,
        total: items[0].price + items[1].price,
        paymentStatus: 'PAID',
        paymentMethod: 'UPI',
        orderType: 'DELIVERY',
        addressId: addressId,
        items: {
          create: [
            {
              menuItemId: items[0].id,
              name: items[0].name,
              quantity: 1,
              unitPrice: items[0].price,
              totalPrice: items[0].price,
            },
            {
              menuItemId: items[1].id,
              name: items[1].name,
              quantity: 1,
              unitPrice: items[1].price,
              totalPrice: items[1].price,
            }
          ]
        }
      }
    });

    console.log(`✅ Test order created: ${order.orderNumber}`);
  } catch (err: any) {
    console.error('❌ Failed to create order:');
    console.error(err.message || err);
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
