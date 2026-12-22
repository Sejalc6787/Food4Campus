import { prisma } from './src/config/database.js';

async function fix() {
  try {
    const id = 'cmmjonaco0002xaxgvn9gn8xw';

    // Check if it exists
    const existing = await prisma.restaurant.findUnique({ where: { id } });
    if (existing) {
      console.log('Restaurant already exists');
      return;
    }

    // Create a dummy restaurant with that exact ID
    const r = await prisma.restaurant.create({
      data: {
        id,
        tenantId: 'elato',
        name: 'Elato Recovered Restaurant',
        slug: 'elato-recovered-' + Date.now(),
        description: 'Recovered for testing',
        imageUrl: 'https://via.placeholder.com/150',
        coverUrl: 'https://via.placeholder.com/500x200',
        address: 'Test Address',
        addressLine1: 'Test Line 1',
        city: 'Test City',
        state: 'Test State',
        pincode: '000000',
        latitude: 0,
        longitude: 0,
        isOpen: true,
        prepTimeMinutes: 20,
        minOrderAmount: 0,
        taxPercent: 5,
        rating: 4.5,
        ratingCount: 1,
        deliveryFee: 0,
        freeDeliveryAbove: 500,
        menuCategories: {
          create: [{
            name: 'Test Category',
            description: 'Test Category',
            sortOrder: 0,
            menuItems: {
              create: [{
                name: 'Test Item',
                description: 'Test Item',
                price: 1,
                isAvailable: true,
                isVegetarian: true,
              }]
            }
          }]
        }
      }
    });
    console.log('Successfully created missing restaurant:', r.id);
  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}
fix();
