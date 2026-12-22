/**
 * Demo Data — Mock responses for all API endpoints.
 * Used when DEMO_MODE is on (no database required).
 */

const NOW = () => new Date().toISOString();

// ── Restaurants ─────────────────────────────────────────────
export const demoRestaurants = [
  {
    id: 'rest-1',
    name: 'Pizza Palace',
    description: 'Authentic Italian pizzas baked in a wood-fired oven.',
    cuisine: 'Italian',
    rating: 4.5,
    reviewCount: 128,
    deliveryTime: '25-35 min',
    deliveryFee: 30,
    minOrder: 199,
    address: '12 MG Road, Bhopal',
    phone: '+919876543201',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800',
    coverImageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200',
    isOpen: true,
    openingTime: '10:00',
    closingTime: '23:00',
    status: 'ACTIVE',
    tenantId: 'default',
    latitude: 23.2599,
    longitude: 77.4126,
    createdAt: NOW(),
    updatedAt: NOW(),
  },
  {
    id: 'rest-2',
    name: 'Biryani House',
    description: 'The best Hyderabadi biryani in town.',
    cuisine: 'Indian',
    rating: 4.7,
    reviewCount: 256,
    deliveryTime: '30-40 min',
    deliveryFee: 25,
    minOrder: 249,
    address: '45 New Market, Bhopal',
    phone: '+919876543202',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800',
    coverImageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1200',
    isOpen: true,
    openingTime: '11:00',
    closingTime: '22:30',
    status: 'ACTIVE',
    tenantId: 'default',
    latitude: 23.2650,
    longitude: 77.4200,
    createdAt: NOW(),
    updatedAt: NOW(),
  },
  {
    id: 'rest-3',
    name: 'Dragon Wok',
    description: 'Fresh Chinese cuisine with a modern twist.',
    cuisine: 'Chinese',
    rating: 4.3,
    reviewCount: 89,
    deliveryTime: '20-30 min',
    deliveryFee: 35,
    minOrder: 199,
    address: '78 Arera Colony, Bhopal',
    phone: '+919876543203',
    imageUrl: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800',
    coverImageUrl: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200',
    isOpen: true,
    openingTime: '11:30',
    closingTime: '22:00',
    status: 'ACTIVE',
    tenantId: 'default',
    latitude: 23.2400,
    longitude: 77.4350,
    createdAt: NOW(),
    updatedAt: NOW(),
  },
  {
    id: 'rest-4',
    name: 'Burger Barn',
    description: 'Juicy gourmet burgers and crispy fries.',
    cuisine: 'American',
    rating: 4.1,
    reviewCount: 64,
    deliveryTime: '15-25 min',
    deliveryFee: 20,
    minOrder: 149,
    address: '22 DB Mall, Bhopal',
    phone: '+919876543204',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800',
    coverImageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200',
    isOpen: true,
    openingTime: '09:00',
    closingTime: '23:30',
    status: 'ACTIVE',
    tenantId: 'default',
    latitude: 23.2330,
    longitude: 77.4280,
    createdAt: NOW(),
    updatedAt: NOW(),
  },
];

// ── Menu Categories ─────────────────────────────────────────
export const demoCategories: Record<string, any[]> = {
  'rest-1': [
    { id: 'cat-1', restaurantId: 'rest-1', name: 'Pizzas', description: 'Wood-fired pizzas', sortOrder: 1, isActive: true, createdAt: NOW(), updatedAt: NOW() },
    { id: 'cat-2', restaurantId: 'rest-1', name: 'Sides', description: 'Garlic bread & more', sortOrder: 2, isActive: true, createdAt: NOW(), updatedAt: NOW() },
    { id: 'cat-3', restaurantId: 'rest-1', name: 'Beverages', description: 'Cold drinks & shakes', sortOrder: 3, isActive: true, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-2': [
    { id: 'cat-4', restaurantId: 'rest-2', name: 'Biryani', description: 'Dum biryani specials', sortOrder: 1, isActive: true, createdAt: NOW(), updatedAt: NOW() },
    { id: 'cat-5', restaurantId: 'rest-2', name: 'Starters', description: 'Kebabs & tikkas', sortOrder: 2, isActive: true, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-3': [
    { id: 'cat-6', restaurantId: 'rest-3', name: 'Noodles', description: 'Hakka & Schezwan', sortOrder: 1, isActive: true, createdAt: NOW(), updatedAt: NOW() },
    { id: 'cat-7', restaurantId: 'rest-3', name: 'Rice', description: 'Fried rice specials', sortOrder: 2, isActive: true, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-4': [
    { id: 'cat-8', restaurantId: 'rest-4', name: 'Burgers', description: 'Signature burgers', sortOrder: 1, isActive: true, createdAt: NOW(), updatedAt: NOW() },
    { id: 'cat-9', restaurantId: 'rest-4', name: 'Fries & Sides', description: 'Crispy fries', sortOrder: 2, isActive: true, createdAt: NOW(), updatedAt: NOW() },
  ],
};

// ── Menu Items ──────────────────────────────────────────────
export const demoMenuItems: Record<string, any[]> = {
  'rest-1': [
    { id: 'item-1', restaurantId: 'rest-1', categoryId: 'cat-1', name: 'Margherita Pizza', description: 'Classic cheese & basil', price: 299, comparePrice: 349, imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-2', restaurantId: 'rest-1', categoryId: 'cat-1', name: 'Pepperoni Pizza', description: 'Loaded with pepperoni', price: 399, comparePrice: null, imageUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400', isVeg: false, isAvailable: true, sortOrder: 2, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-3', restaurantId: 'rest-1', categoryId: 'cat-2', name: 'Garlic Bread', description: 'With cheese dip', price: 149, comparePrice: null, imageUrl: 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=400', isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-4', restaurantId: 'rest-1', categoryId: 'cat-3', name: 'Cold Coffee', description: 'Iced and creamy', price: 129, comparePrice: null, imageUrl: null, isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-2': [
    { id: 'item-5', restaurantId: 'rest-2', categoryId: 'cat-4', name: 'Chicken Biryani', description: 'Hyderabadi dum biryani', price: 349, comparePrice: 399, imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400', isVeg: false, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-6', restaurantId: 'rest-2', categoryId: 'cat-4', name: 'Veg Biryani', description: 'Mixed vegetable biryani', price: 249, comparePrice: null, imageUrl: null, isVeg: true, isAvailable: true, sortOrder: 2, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-7', restaurantId: 'rest-2', categoryId: 'cat-5', name: 'Chicken Tikka', description: '6 pieces', price: 299, comparePrice: null, imageUrl: null, isVeg: false, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-3': [
    { id: 'item-8', restaurantId: 'rest-3', categoryId: 'cat-6', name: 'Hakka Noodles', description: 'Stir-fried veg noodles', price: 199, comparePrice: null, imageUrl: null, isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-9', restaurantId: 'rest-3', categoryId: 'cat-7', name: 'Schezwan Fried Rice', description: 'Spicy fried rice', price: 219, comparePrice: null, imageUrl: null, isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
  ],
  'rest-4': [
    { id: 'item-10', restaurantId: 'rest-4', categoryId: 'cat-8', name: 'Classic Cheeseburger', description: 'Double patty with cheese', price: 249, comparePrice: 299, imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', isVeg: false, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
    { id: 'item-11', restaurantId: 'rest-4', categoryId: 'cat-9', name: 'Loaded Fries', description: 'Cheese & jalapeño', price: 179, comparePrice: null, imageUrl: null, isVeg: true, isAvailable: true, sortOrder: 1, createdAt: NOW(), updatedAt: NOW() },
  ],
};

// ── Demo User helpers ──────────────────────────────────────
export function buildDemoUser(userId: string, phone: string) {
  return {
    id: userId,
    phone,
    name: 'Demo User',
    email: 'demo@isoftwarelab.com',
    avatarUrl: null,
    role: 'CUSTOMER',
    isVerified: true,
    createdAt: NOW(),
    updatedAt: NOW(),
    addresses: [],
  };
}

export const demoAddresses = [
  {
    id: 'addr-1',
    label: 'Home',
    addressLine1: '123 Demo Street',
    addressLine2: 'Near Demo Park',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    postalCode: '462001',
    latitude: 23.2599,
    longitude: 77.4126,
    isDefault: true,
    createdAt: NOW(),
    updatedAt: NOW(),
  },
];

// ── Orders (empty for fresh demo) ───────────────────────────
export const demoOrders: any[] = [];

// ── Cart (empty for fresh demo) ─────────────────────────────
export function emptyCart() {
  return {
    id: 'demo-cart',
    items: [],
    restaurantId: null,
    subtotal: 0,
    deliveryFee: 0,
    tax: 0,
    total: 0,
    createdAt: NOW(),
    updatedAt: NOW(),
  };
}

// ── Reviews ─────────────────────────────────────────────────
export const demoReviews: any[] = [];

// ── Favorites ───────────────────────────────────────────────
export const demoFavorites: any[] = [];

// ── Notifications ───────────────────────────────────────────
export const demoNotifications = [
  {
    id: 'notif-1',
    title: 'Welcome to Food4Campus!',
    body: 'Your demo account is ready. Explore restaurants and place demo orders.',
    type: 'PROMO',
    isRead: false,
    createdAt: NOW(),
  },
];

// ── Coupons ─────────────────────────────────────────────────
export const demoCoupons = [
  {
    id: 'coupon-1',
    code: 'WELCOME50',
    description: '50% off on your first order (up to ₹100)',
    discountType: 'PERCENTAGE',
    discountValue: 50,
    maxDiscount: 100,
    minOrderAmount: 199,
    isActive: true,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: NOW(),
  },
  {
    id: 'coupon-2',
    code: 'FLAT75',
    description: 'Flat ₹75 off on orders above ₹299',
    discountType: 'FIXED',
    discountValue: 75,
    maxDiscount: 75,
    minOrderAmount: 299,
    isActive: true,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: NOW(),
  },
];
