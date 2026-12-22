import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TENANT_ID = process.env['TENANT_ID'] || 'dharfar';

type SeedItem = {
  name: string;
  description: string;
  price: number;
  portionSizes?: Array<{ name: string; price: number; isDefault?: boolean }>;
  isVeg: boolean;
  spiceLevel?: number;
  isBestSeller?: boolean;
  isPopular?: boolean;
  prepTimeMinutes?: number;
  imageUrl?: string;
};

type SeedCategory = {
  name: string;
  description: string;
  imageUrl?: string;
  items: SeedItem[];
};

type SeedOutlet = {
  name: string;
  slug: string;
  description: string;
  phone: string;
  email: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerPassword: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  cuisineTypes: string[];
  avgCostForTwo: number;
  isPureVeg: boolean;
  openingTime: string;
  closingTime: string;
  deliveryRadius: number;
  minOrderAmount: number;
  deliveryFee: number;
  freeDeliveryAbove: number;
  coverImageUrl: string;
  logoUrl: string;
  categories: SeedCategory[];
};

function defaultPortions(price: number): Array<{ name: string; price: number; isDefault: boolean }> {
  return [
    { name: 'Regular', price, isDefault: true },
    { name: 'Medium', price: price + 40, isDefault: false },
    { name: 'Large', price: price + 80, isDefault: false },
  ];
}

const outlets: SeedOutlet[] = [
  {
    name: 'Template Tandoor House - HSR',
    slug: 'template-tandoor-house-hsr',
    description: 'North Indian tandoor, rolls, kebabs, and rich curries for late-night comfort meals.',
    phone: '+919700000101',
    email: 'hsr.tandoor@isoftwarelab.com',
    ownerName: 'Rohan Malhotra',
    ownerEmail: 'owner.hsr@isoftwarelab.com',
    ownerPhone: '+919700000111',
    ownerPassword: 'HsrOwner@123',
    addressLine1: '27th Main Road, HSR Layout Sector 2',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560102',
    cuisineTypes: ['North Indian', 'Kebabs', 'Rolls'],
    avgCostForTwo: 650,
    isPureVeg: false,
    openingTime: '11:00',
    closingTime: '23:45',
    deliveryRadius: 8,
    minOrderAmount: 149,
    deliveryFee: 35,
    freeDeliveryAbove: 699,
    coverImageUrl: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400',
    categories: [
      {
        name: 'Tandoori Starters',
        description: 'Smoky clay-oven appetizers.',
        imageUrl: 'https://images.unsplash.com/photo-1541014741259-de529411b96a?w=500',
        items: [
          { name: 'Afghani Chicken Tikka', description: 'Creamy chicken tikka with cashew marinade.', price: 329, isVeg: false, spiceLevel: 1, isBestSeller: true, prepTimeMinutes: 18 },
          { name: 'Paneer Angara Tikka', description: 'Charred paneer cubes with spicy hung-curd masala.', price: 279, isVeg: true, spiceLevel: 2, prepTimeMinutes: 16 },
          { name: 'Mutton Seekh Kebab', description: 'Minced mutton skewers with garam masala and herbs.', price: 399, isVeg: false, spiceLevel: 2, isPopular: true, prepTimeMinutes: 20 },
          { name: 'Malai Broccoli Tikka', description: 'Broccoli florets marinated in cheese, cream, and pepper.', price: 249, isVeg: true, spiceLevel: 1, prepTimeMinutes: 15 },
          { name: 'Tandoori Fish Tikka', description: 'Boneless fish cubes with ajwain and mustard marinade.', price: 429, isVeg: false, spiceLevel: 2, prepTimeMinutes: 18 },
        ],
      },
      {
        name: 'Curries & Breads',
        description: 'Classic gravies with fresh breads.',
        imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500',
        items: [
          { name: 'Butter Chicken Bowl', description: 'Creamy tomato butter chicken served with jeera rice.', price: 349, isVeg: false, spiceLevel: 1, isBestSeller: true, prepTimeMinutes: 15 },
          { name: 'Dal Makhani Combo', description: 'Slow-cooked black dal with two butter naans.', price: 259, isVeg: true, spiceLevel: 1, prepTimeMinutes: 14 },
          { name: 'Garlic Butter Naan', description: 'Tandoor baked naan brushed with garlic butter.', price: 65, isVeg: true, prepTimeMinutes: 8 },
          { name: 'Paneer Lababdar Meal', description: 'Paneer lababdar with jeera rice, salad, and mint chutney.', price: 319, isVeg: true, spiceLevel: 2, prepTimeMinutes: 15 },
          { name: 'Chicken Kathi Roll', description: 'Roomali wrap stuffed with chicken tikka and onions.', price: 219, isVeg: false, spiceLevel: 2, isPopular: true, prepTimeMinutes: 12 },
        ],
      },
    ],
  },
  {
    name: 'Template Wok Street - JP Nagar',
    slug: 'template-wok-street-jp-nagar',
    description: 'Indo-Chinese bowls, noodles, momos, and wok-tossed comfort food.',
    phone: '+919700000201',
    email: 'jp.wok@isoftwarelab.com',
    ownerName: 'Meera Iyer',
    ownerEmail: 'owner.jp@isoftwarelab.com',
    ownerPhone: '+919700000211',
    ownerPassword: 'JpOwner@123',
    addressLine1: '24th Main Road, JP Nagar 5th Phase',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560078',
    cuisineTypes: ['Chinese', 'Thai', 'Momos'],
    avgCostForTwo: 550,
    isPureVeg: false,
    openingTime: '12:00',
    closingTime: '23:30',
    deliveryRadius: 7,
    minOrderAmount: 129,
    deliveryFee: 30,
    freeDeliveryAbove: 599,
    coverImageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400',
    categories: [
      {
        name: 'Wok Bowls',
        description: 'Rice and noodle bowls tossed to order.',
        imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500',
        items: [
          { name: 'Kung Pao Chicken Bowl', description: 'Chicken, peanuts, bell peppers, and chilli garlic sauce.', price: 319, isVeg: false, spiceLevel: 3, isBestSeller: true, prepTimeMinutes: 14 },
          { name: 'Burnt Garlic Veg Fried Rice', description: 'Wok-fried rice with garlic, veggies, and spring onions.', price: 229, isVeg: true, spiceLevel: 1, prepTimeMinutes: 12 },
          { name: 'Schezwan Paneer Noodles', description: 'Spicy noodles with paneer and crunchy vegetables.', price: 269, isVeg: true, spiceLevel: 3, isPopular: true, prepTimeMinutes: 13 },
          { name: 'Thai Basil Chicken Rice', description: 'Minced chicken with basil, chilli, and jasmine rice.', price: 339, isVeg: false, spiceLevel: 3, prepTimeMinutes: 14 },
          { name: 'Veg Manchurian Gravy Bowl', description: 'Veg dumplings in Manchurian gravy with fried rice.', price: 259, isVeg: true, spiceLevel: 2, prepTimeMinutes: 13 },
        ],
      },
      {
        name: 'Dimsums & Sides',
        description: 'Momos, baos, and crispy sides.',
        imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500',
        items: [
          { name: 'Chicken Steamed Momos', description: 'Eight juicy momos with spicy red chutney.', price: 199, isVeg: false, spiceLevel: 2, prepTimeMinutes: 12 },
          { name: 'Crispy Honey Chilli Potato', description: 'Crisp potatoes tossed with honey chilli glaze.', price: 189, isVeg: true, spiceLevel: 2, isBestSeller: true, prepTimeMinutes: 10 },
          { name: 'Veg Spring Rolls', description: 'Golden fried rolls with sweet chilli dip.', price: 169, isVeg: true, spiceLevel: 1, prepTimeMinutes: 10 },
          { name: 'Korean Chilli Paneer Bao', description: 'Soft bao filled with crispy chilli paneer.', price: 229, isVeg: true, spiceLevel: 2, prepTimeMinutes: 11 },
          { name: 'Prawn Chilli Garlic Momos', description: 'Pan-tossed prawn momos with chilli garlic sauce.', price: 279, isVeg: false, spiceLevel: 3, prepTimeMinutes: 12 },
        ],
      },
    ],
  },
  {
    name: 'Template Green Bowl - Jayanagar',
    slug: 'template-green-bowl-jayanagar',
    description: 'Pure vegetarian healthy bowls, millet meals, smoothies, and guilt-free desserts.',
    phone: '+919700000301',
    email: 'jayanagar.green@isoftwarelab.com',
    ownerName: 'Kavya Rao',
    ownerEmail: 'owner.jayanagar@isoftwarelab.com',
    ownerPhone: '+919700000311',
    ownerPassword: 'JayaOwner@123',
    addressLine1: '11th Main Road, Jayanagar 4th Block',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560011',
    cuisineTypes: ['Healthy', 'Vegetarian', 'Millets'],
    avgCostForTwo: 500,
    isPureVeg: true,
    openingTime: '08:30',
    closingTime: '22:00',
    deliveryRadius: 6,
    minOrderAmount: 119,
    deliveryFee: 25,
    freeDeliveryAbove: 499,
    coverImageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400',
    categories: [
      {
        name: 'Healthy Bowls',
        description: 'Balanced vegetarian meals.',
        imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500',
        items: [
          { name: 'Quinoa Paneer Power Bowl', description: 'Quinoa, grilled paneer, greens, hummus, and seeds.', price: 329, isVeg: true, spiceLevel: 1, isBestSeller: true, prepTimeMinutes: 12 },
          { name: 'Millet Khichdi Bowl', description: 'Foxtail millet khichdi with curd and pickle.', price: 219, isVeg: true, spiceLevel: 1, prepTimeMinutes: 14 },
          { name: 'Avocado Chickpea Salad', description: 'Avocado, chickpeas, greens, cucumber, and lemon dressing.', price: 289, isVeg: true, spiceLevel: 0, isPopular: true, prepTimeMinutes: 10 },
          { name: 'Tofu Teriyaki Protein Bowl', description: 'Brown rice, tofu, greens, edamame, and teriyaki glaze.', price: 349, isVeg: true, spiceLevel: 1, prepTimeMinutes: 12 },
          { name: 'Sprout Chaat Millet Bowl', description: 'Millets, sprouts, chutneys, pomegranate, and sev.', price: 239, isVeg: true, spiceLevel: 2, prepTimeMinutes: 10 },
        ],
      },
      {
        name: 'Smoothies & Desserts',
        description: 'Fresh drinks and lighter sweets.',
        imageUrl: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500',
        items: [
          { name: 'Berry Protein Smoothie', description: 'Mixed berries, banana, whey, and almond milk.', price: 229, isVeg: true, spiceLevel: 0, prepTimeMinutes: 8 },
          { name: 'Mango Chia Pudding', description: 'Chia pudding layered with mango puree.', price: 179, isVeg: true, spiceLevel: 0, isBestSeller: true, prepTimeMinutes: 6 },
          { name: 'Cold Pressed ABC Juice', description: 'Apple, beetroot, carrot, ginger, and lemon.', price: 159, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
          { name: 'Peanut Butter Banana Smoothie', description: 'Banana, peanut butter, oats, and almond milk.', price: 219, isVeg: true, spiceLevel: 0, prepTimeMinutes: 7 },
          { name: 'Ragi Chocolate Brownie', description: 'Ragi flour brownie with dark chocolate ganache.', price: 169, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
        ],
      },
    ],
  },
  {
    name: 'Template Fresh - Indiranagar',
    slug: 'template-indiranagar',
    description: 'Fresh vegetarian breakfast, healthy bowls, juices, sandwiches, and fast comfort meals.',
    phone: '+919700000501',
    email: 'indiranagar.fresh@isoftwarelab.com',
    ownerName: 'Zoya Khan',
    ownerEmail: 'owner.indiranagar@isoftwarelab.com',
    ownerPhone: '+919700000511',
    ownerPassword: 'IndiraOwner@123',
    addressLine1: '100 Feet Road, Indiranagar',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560038',
    cuisineTypes: ['Healthy', 'Breakfast', 'Cafe'],
    avgCostForTwo: 520,
    isPureVeg: true,
    openingTime: '08:00',
    closingTime: '22:30',
    deliveryRadius: 7,
    minOrderAmount: 119,
    deliveryFee: 25,
    freeDeliveryAbove: 499,
    coverImageUrl: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400',
    categories: [
      {
        name: 'All-Day Breakfast',
        description: 'Cafe-style breakfast plates, toast, and pancakes.',
        imageUrl: 'https://images.unsplash.com/photo-1513442542250-854d436a73f2?w=500',
        items: [
          { name: 'Avocado Toast', description: 'Sourdough topped with smashed avocado and chilli flakes.', price: 320, isVeg: true, spiceLevel: 1, isBestSeller: true, prepTimeMinutes: 10 },
          { name: 'Berry Pancake Stack', description: 'Whole wheat pancakes with berries and maple drizzle.', price: 289, isVeg: true, spiceLevel: 0, prepTimeMinutes: 12 },
          { name: 'Masala Cheese Omelette Toast', description: 'Cheese omelette served with toasted sourdough.', price: 249, isVeg: false, spiceLevel: 1, prepTimeMinutes: 10 },
        ],
      },
      {
        name: 'Fresh Bowls',
        description: 'Balanced bowls with grains, greens, and proteins.',
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
        items: [
          { name: 'Mediterranean Hummus Bowl', description: 'Hummus, falafel, tabbouleh, pickles, and pita crisps.', price: 339, isVeg: true, spiceLevel: 1, prepTimeMinutes: 12 },
          { name: 'Paneer Pesto Millet Bowl', description: 'Millets, pesto paneer, roasted vegetables, and seeds.', price: 349, isVeg: true, spiceLevel: 1, isPopular: true, prepTimeMinutes: 12 },
          { name: 'Mexican Bean Burrito Bowl', description: 'Rice, beans, corn salsa, guacamole, and sour cream.', price: 329, isVeg: true, spiceLevel: 2, prepTimeMinutes: 11 },
        ],
      },
    ],
  },
  {
    name: 'Template Pizza Lab - Bellandur',
    slug: 'template-pizza-lab-bellandur',
    description: 'Sourdough pizzas, loaded sides, pasta bakes, and indulgent desserts.',
    phone: '+919700000401',
    email: 'bellandur.pizza@isoftwarelab.com',
    ownerName: 'Arjun Kapoor',
    ownerEmail: 'owner.bellandur@isoftwarelab.com',
    ownerPhone: '+919700000411',
    ownerPassword: 'BellaOwner@123',
    addressLine1: 'Outer Ring Road, Bellandur',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560103',
    cuisineTypes: ['Pizza', 'Italian', 'Desserts'],
    avgCostForTwo: 750,
    isPureVeg: false,
    openingTime: '11:30',
    closingTime: '00:30',
    deliveryRadius: 9,
    minOrderAmount: 199,
    deliveryFee: 40,
    freeDeliveryAbove: 799,
    coverImageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200',
    logoUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400',
    categories: [
      {
        name: 'Signature Pizzas',
        description: 'Hand-stretched pizzas with house sauces.',
        imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500',
        items: [
          { name: 'Truffle Mushroom Pizza', description: 'Mushrooms, mozzarella, truffle oil, and parmesan.', price: 549, isVeg: true, spiceLevel: 0, isBestSeller: true, prepTimeMinutes: 18 },
          { name: 'Pepperoni Hot Honey Pizza', description: 'Pepperoni, mozzarella, chilli flakes, and hot honey.', price: 599, isVeg: false, spiceLevel: 2, isPopular: true, prepTimeMinutes: 18 },
          { name: 'Paneer Tikka Sourdough Pizza', description: 'Paneer tikka, onion, capsicum, mint mayo drizzle.', price: 499, isVeg: true, spiceLevel: 2, prepTimeMinutes: 17 },
          { name: 'Smoked Chicken BBQ Pizza', description: 'Smoked chicken, barbecue sauce, onion, and mozzarella.', price: 579, isVeg: false, spiceLevel: 1, prepTimeMinutes: 18 },
          { name: 'Four Cheese Margherita', description: 'Mozzarella, cheddar, parmesan, bocconcini, and basil.', price: 469, isVeg: true, spiceLevel: 0, prepTimeMinutes: 16 },
        ],
      },
      {
        name: 'Pasta & Sides',
        description: 'Comfort sides for pizza nights.',
        imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500',
        items: [
          { name: 'Baked Mac and Cheese', description: 'Creamy macaroni baked with cheddar crust.', price: 329, isVeg: true, spiceLevel: 0, prepTimeMinutes: 14 },
          { name: 'Peri Peri Chicken Wings', description: 'Six wings tossed in peri peri glaze.', price: 299, isVeg: false, spiceLevel: 3, isBestSeller: true, prepTimeMinutes: 16 },
          { name: 'Chocolate Lava Cake', description: 'Warm chocolate cake with molten center.', price: 189, isVeg: true, spiceLevel: 0, prepTimeMinutes: 8 },
          { name: 'Garlic Bread Sticks', description: 'Cheesy garlic bread sticks with marinara dip.', price: 189, isVeg: true, spiceLevel: 0, prepTimeMinutes: 9 },
          { name: 'Creamy Alfredo Pasta', description: 'Penne tossed in parmesan alfredo sauce.', price: 359, isVeg: true, spiceLevel: 0, prepTimeMinutes: 13 },
        ],
      },
    ],
  },
];

const categoryExpansions: Record<string, SeedCategory[]> = {
  'template-tandoor-house-hsr': [
    { name: 'Biryani Meals', description: 'Dum biryani bowls and family packs.', imageUrl: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500', items: [
      { name: 'Chicken Dum Biryani', description: 'Hyderabadi style chicken biryani with salan and raita.', price: 349, isVeg: false, spiceLevel: 2, isBestSeller: true, prepTimeMinutes: 18 },
      { name: 'Veg Subz Biryani', description: 'Aromatic rice layered with vegetables and saffron.', price: 279, isVeg: true, spiceLevel: 1, prepTimeMinutes: 16 },
    ] },
    { name: 'Rolls & Wraps', description: 'Roomali rolls with tandoori fillings.', imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500', items: [
      { name: 'Paneer Tikka Roll', description: 'Paneer tikka, onions, chutney, and lachha paratha.', price: 199, isVeg: true, spiceLevel: 2, prepTimeMinutes: 10 },
      { name: 'Double Egg Chicken Roll', description: 'Egg coated wrap filled with chicken tikka.', price: 249, isVeg: false, spiceLevel: 2, prepTimeMinutes: 12 },
    ] },
    { name: 'Rice Combos', description: 'Complete meal bowls with rice and gravy.', imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500', items: [
      { name: 'Rajma Rice Bowl', description: 'Punjabi rajma served with steamed rice and pickle.', price: 229, isVeg: true, spiceLevel: 1, prepTimeMinutes: 11 },
      { name: 'Chicken Curry Rice Bowl', description: 'Homestyle chicken curry with jeera rice.', price: 299, isVeg: false, spiceLevel: 2, prepTimeMinutes: 13 },
    ] },
    { name: 'Vegetarian Mains', description: 'Paneer, dal, and veg curries.', imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500', items: [
      { name: 'Kadhai Paneer', description: 'Paneer cooked with capsicum, onion, and kadhai masala.', price: 319, isVeg: true, spiceLevel: 2, prepTimeMinutes: 14 },
      { name: 'Paneer Butter Masala', description: 'Creamy tomato gravy with soft paneer cubes.', price: 329, isVeg: true, spiceLevel: 1, prepTimeMinutes: 14 },
    ] },
    { name: 'Desserts', description: 'Classic Indian sweet endings.', imageUrl: 'https://images.unsplash.com/photo-1567206563064-6f60f40a2b57?w=500', items: [
      { name: 'Gulab Jamun', description: 'Two warm gulab jamuns in cardamom syrup.', price: 99, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Saffron Phirni', description: 'Ground rice pudding finished with saffron.', price: 129, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
    ] },
    { name: 'Beverages', description: 'Cooling drinks and lassi.', imageUrl: 'https://images.unsplash.com/photo-1513558111299-67ee22799917?w=500', items: [
      { name: 'Mango Lassi', description: 'Thick yogurt drink with mango pulp.', price: 139, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Masala Chaas', description: 'Spiced buttermilk with roasted cumin.', price: 89, isVeg: true, spiceLevel: 0, prepTimeMinutes: 4 },
    ] },
    { name: 'Sides & Raita', description: 'Raita, chutney, and meal add-ons.', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500', items: [
      { name: 'Boondi Raita', description: 'Curd with boondi and roasted spices.', price: 79, isVeg: true, spiceLevel: 0, prepTimeMinutes: 4 },
      { name: 'Onion Salad', description: 'Laccha onion with lemon and green chilli.', price: 59, isVeg: true, spiceLevel: 1, prepTimeMinutes: 3 },
    ] },
  ],
  'template-wok-street-jp-nagar': [
    { name: 'Noodles', description: 'Wok tossed noodles.', imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=500', items: [
      { name: 'Hakka Veg Noodles', description: 'Classic hakka noodles with crunchy vegetables.', price: 219, isVeg: true, spiceLevel: 1, prepTimeMinutes: 11 },
      { name: 'Chicken Chilli Garlic Noodles', description: 'Spicy noodles tossed with chicken and garlic.', price: 279, isVeg: false, spiceLevel: 3, prepTimeMinutes: 12 },
    ] },
    { name: 'Soups', description: 'Hot soups for light meals.', imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500', items: [
      { name: 'Veg Manchow Soup', description: 'Spicy soup with crisp noodles.', price: 149, isVeg: true, spiceLevel: 2, prepTimeMinutes: 8 },
      { name: 'Chicken Sweet Corn Soup', description: 'Comforting sweet corn soup with chicken.', price: 169, isVeg: false, spiceLevel: 0, prepTimeMinutes: 8 },
    ] },
    { name: 'Thai Curries', description: 'Thai curry bowls with rice.', imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=500', items: [
      { name: 'Veg Thai Green Curry', description: 'Coconut green curry with jasmine rice.', price: 319, isVeg: true, spiceLevel: 2, prepTimeMinutes: 14 },
      { name: 'Chicken Thai Red Curry', description: 'Red curry with chicken, basil, and rice.', price: 359, isVeg: false, spiceLevel: 2, prepTimeMinutes: 15 },
    ] },
    { name: 'Momos Platter', description: 'Steamed and fried momo plates.', imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500', items: [
      { name: 'Veg Fried Momos', description: 'Crispy veg momos with spicy dip.', price: 179, isVeg: true, spiceLevel: 2, prepTimeMinutes: 10 },
      { name: 'Chicken Tandoori Momos', description: 'Momos tossed in tandoori masala.', price: 239, isVeg: false, spiceLevel: 2, prepTimeMinutes: 12 },
    ] },
    { name: 'Fried Rice', description: 'Wok fried rice bowls.', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=500', items: [
      { name: 'Egg Fried Rice', description: 'Egg fried rice with spring onion.', price: 229, isVeg: false, spiceLevel: 1, prepTimeMinutes: 10 },
      { name: 'Paneer Schezwan Fried Rice', description: 'Spicy rice with paneer and vegetables.', price: 269, isVeg: true, spiceLevel: 3, prepTimeMinutes: 12 },
    ] },
    { name: 'Desserts', description: 'Asian-style sweet plates.', imageUrl: 'https://images.unsplash.com/photo-1551024602-943f5f0193f7?w=500', items: [
      { name: 'Honey Noodles with Ice Cream', description: 'Crispy honey noodles with vanilla scoop.', price: 179, isVeg: true, spiceLevel: 0, prepTimeMinutes: 7 },
      { name: 'Chocolate Wonton', description: 'Fried wontons filled with chocolate.', price: 159, isVeg: true, spiceLevel: 0, prepTimeMinutes: 7 },
    ] },
    { name: 'Beverages', description: 'Coolers and iced teas.', imageUrl: 'https://images.unsplash.com/photo-1513558111299-67ee22799917?w=500', items: [
      { name: 'Peach Iced Tea', description: 'Cold brewed tea with peach.', price: 129, isVeg: true, spiceLevel: 0, prepTimeMinutes: 4 },
      { name: 'Lemongrass Cooler', description: 'Lemongrass, lime, and soda.', price: 139, isVeg: true, spiceLevel: 0, prepTimeMinutes: 4 },
    ] },
  ],
  'template-green-bowl-jayanagar': [
    { name: 'All-Day Breakfast', description: 'Light vegetarian breakfast plates.', imageUrl: 'https://images.unsplash.com/photo-1513442542250-854d436a73f2?w=500', items: [
      { name: 'Ragi Dosa Plate', description: 'Ragi dosa with chutney and sambar.', price: 179, isVeg: true, spiceLevel: 1, prepTimeMinutes: 10 },
      { name: 'Overnight Oats Jar', description: 'Oats, chia, fruits, and almond milk.', price: 199, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
    { name: 'Wraps & Sandwiches', description: 'Healthy hand-held meals.', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500', items: [
      { name: 'Hummus Veggie Wrap', description: 'Whole wheat wrap with hummus and vegetables.', price: 229, isVeg: true, spiceLevel: 1, prepTimeMinutes: 9 },
      { name: 'Paneer Bhurji Sandwich', description: 'Multigrain sandwich with paneer bhurji.', price: 219, isVeg: true, spiceLevel: 2, prepTimeMinutes: 9 },
    ] },
    { name: 'Millet Meals', description: 'Wholesome millet-based meals.', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', items: [
      { name: 'Millet Pongal Bowl', description: 'Little millet pongal with chutney.', price: 219, isVeg: true, spiceLevel: 1, prepTimeMinutes: 12 },
      { name: 'Jowar Roti Meal', description: 'Jowar roti with sabzi and dal.', price: 259, isVeg: true, spiceLevel: 1, prepTimeMinutes: 13 },
    ] },
    { name: 'Salads', description: 'Crunchy high-fibre salads.', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', items: [
      { name: 'Greek Feta Salad', description: 'Lettuce, cucumber, olives, feta, and lemon dressing.', price: 289, isVeg: true, spiceLevel: 0, prepTimeMinutes: 8 },
      { name: 'Protein Sprout Salad', description: 'Mixed sprouts, peanuts, cucumber, and chutney.', price: 229, isVeg: true, spiceLevel: 1, prepTimeMinutes: 7 },
    ] },
    { name: 'Healthy Snacks', description: 'Quick vegetarian snacks.', imageUrl: 'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=500', items: [
      { name: 'Baked Sweet Potato Fries', description: 'Baked sweet potato with peri peri.', price: 169, isVeg: true, spiceLevel: 2, prepTimeMinutes: 9 },
      { name: 'Roasted Makhana Bowl', description: 'Fox nuts roasted with herbs.', price: 149, isVeg: true, spiceLevel: 1, prepTimeMinutes: 6 },
    ] },
    { name: 'Cold Pressed Juices', description: 'Fresh juices without added sugar.', imageUrl: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500', items: [
      { name: 'Green Glow Juice', description: 'Spinach, cucumber, apple, and lemon.', price: 169, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Carrot Orange Ginger', description: 'Carrot, orange, and ginger juice.', price: 159, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
    { name: 'Guilt-Free Desserts', description: 'Light vegetarian desserts.', imageUrl: 'https://images.unsplash.com/photo-1515037893149-de7f840978e2?w=500', items: [
      { name: 'Dates Walnut Ladoo', description: 'Naturally sweet ladoos with nuts.', price: 129, isVeg: true, spiceLevel: 0, prepTimeMinutes: 4 },
      { name: 'Coconut Chia Pudding', description: 'Coconut milk chia pudding with fruits.', price: 179, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
  ],
  'template-indiranagar': [
    { name: 'Sandwiches & Wraps', description: 'Fresh cafe sandwiches and wraps.', imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500', items: [
      { name: 'Pesto Paneer Sandwich', description: 'Grilled paneer, pesto, tomato, and cheese.', price: 249, isVeg: true, spiceLevel: 1, prepTimeMinutes: 10 },
      { name: 'Falafel Hummus Wrap', description: 'Falafel, hummus, pickles, and salad in a wrap.', price: 239, isVeg: true, spiceLevel: 1, prepTimeMinutes: 9 },
    ] },
    { name: 'Cold Pressed Juices', description: 'Fresh juices for quick refreshment.', imageUrl: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=500', items: [
      { name: 'Orange Detox Juice', description: 'Orange, ginger, turmeric, and lemon.', price: 169, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Watermelon Mint Juice', description: 'Watermelon juice with mint and lime.', price: 149, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
    { name: 'Salads', description: 'Fresh greens and protein salads.', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', items: [
      { name: 'Caesar Paneer Salad', description: 'Romaine, grilled paneer, croutons, and caesar dressing.', price: 299, isVeg: true, spiceLevel: 0, prepTimeMinutes: 8 },
      { name: 'Chickpea Crunch Salad', description: 'Chickpeas, cucumber, onion, herbs, and lemon.', price: 239, isVeg: true, spiceLevel: 1, prepTimeMinutes: 7 },
    ] },
    { name: 'Fresh Pastas', description: 'Cafe pasta bowls.', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500', items: [
      { name: 'Pesto Penne Bowl', description: 'Penne pasta tossed in basil pesto.', price: 329, isVeg: true, spiceLevel: 0, prepTimeMinutes: 12 },
      { name: 'Arrabbiata Veg Pasta', description: 'Tomato chilli pasta with seasonal vegetables.', price: 309, isVeg: true, spiceLevel: 2, prepTimeMinutes: 12 },
    ] },
    { name: 'Healthy Pizzas', description: 'Light cafe-style pizzas.', imageUrl: 'https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?w=500', items: [
      { name: 'Thin Crust Farm Pizza', description: 'Capsicum, onion, mushroom, corn, and mozzarella.', price: 389, isVeg: true, spiceLevel: 1, prepTimeMinutes: 14 },
      { name: 'Paneer Makhani Pizza', description: 'Paneer makhani sauce on thin crust.', price: 429, isVeg: true, spiceLevel: 2, prepTimeMinutes: 15 },
    ] },
    { name: 'Desserts', description: 'Cafe desserts and puddings.', imageUrl: 'https://images.unsplash.com/photo-1551024602-943f5f0193f7?w=500', items: [
      { name: 'Sugar-Free Brownie', description: 'Dark chocolate brownie without refined sugar.', price: 189, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
      { name: 'Mango Yogurt Parfait', description: 'Greek yogurt layered with mango and granola.', price: 199, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
    { name: 'Smoothies', description: 'Filling fruit smoothies.', imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500', items: [
      { name: 'Biscoff Banana Smoothie', description: 'Banana, Biscoff, milk, and cinnamon.', price: 229, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
      { name: 'Strawberry Protein Smoothie', description: 'Strawberry, whey, banana, and almond milk.', price: 249, isVeg: true, spiceLevel: 0, prepTimeMinutes: 7 },
    ] },
  ],
  'template-pizza-lab-bellandur': [
    { name: 'Garlic Breads', description: 'Cheesy breads and dips.', imageUrl: 'https://images.unsplash.com/photo-1573140401552-3fab0b24306f?w=500', items: [
      { name: 'Cheese Burst Garlic Bread', description: 'Garlic bread loaded with molten cheese.', price: 219, isVeg: true, spiceLevel: 0, prepTimeMinutes: 9 },
      { name: 'Jalapeno Garlic Bread', description: 'Garlic bread with jalapenos and mozzarella.', price: 199, isVeg: true, spiceLevel: 1, prepTimeMinutes: 9 },
    ] },
    { name: 'Pasta Bakes', description: 'Oven baked pasta bowls.', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500', items: [
      { name: 'Veg Lasagna Bake', description: 'Layered pasta with vegetables and cheese.', price: 399, isVeg: true, spiceLevel: 0, prepTimeMinutes: 15 },
      { name: 'Chicken Alfredo Bake', description: 'Creamy chicken pasta baked with cheese.', price: 429, isVeg: false, spiceLevel: 0, prepTimeMinutes: 16 },
    ] },
    { name: 'Loaded Fries', description: 'Fries with toppings and sauces.', imageUrl: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500', items: [
      { name: 'Peri Peri Cheese Fries', description: 'Fries tossed in peri peri with cheese sauce.', price: 229, isVeg: true, spiceLevel: 2, prepTimeMinutes: 8 },
      { name: 'Chicken Keema Fries', description: 'Fries topped with chicken keema and cheese.', price: 279, isVeg: false, spiceLevel: 2, prepTimeMinutes: 10 },
    ] },
    { name: 'Desserts', description: 'Sweet pizza-night desserts.', imageUrl: 'https://images.unsplash.com/photo-1551024602-943f5f0193f7?w=500', items: [
      { name: 'Tiramisu Cup', description: 'Coffee-soaked dessert cup with mascarpone.', price: 249, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Brownie Sundae', description: 'Brownie, vanilla ice cream, and chocolate sauce.', price: 239, isVeg: true, spiceLevel: 0, prepTimeMinutes: 6 },
    ] },
    { name: 'Beverages', description: 'Shakes and coolers.', imageUrl: 'https://images.unsplash.com/photo-1513558111299-67ee22799917?w=500', items: [
      { name: 'Classic Cold Coffee', description: 'Cold coffee with vanilla ice cream.', price: 179, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
      { name: 'Blueberry Mojito', description: 'Blueberry, mint, lime, and soda.', price: 169, isVeg: true, spiceLevel: 0, prepTimeMinutes: 5 },
    ] },
    { name: 'Fresh Salads', description: 'Light salads for pizza sides.', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', items: [
      { name: 'Caprese Salad', description: 'Tomato, basil, mozzarella, and balsamic.', price: 289, isVeg: true, spiceLevel: 0, prepTimeMinutes: 7 },
      { name: 'Chicken Caesar Salad', description: 'Grilled chicken, romaine, parmesan, and croutons.', price: 329, isVeg: false, spiceLevel: 0, prepTimeMinutes: 9 },
    ] },
    { name: 'Party Combos', description: 'Bundles for groups.', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500', items: [
      { name: 'Veg Pizza Combo', description: 'Medium veg pizza, garlic bread, and cooler.', price: 699, isVeg: true, spiceLevel: 1, isBestSeller: true, prepTimeMinutes: 18 },
      { name: 'Chicken Pizza Combo', description: 'Medium chicken pizza, wings, and cooler.', price: 799, isVeg: false, spiceLevel: 2, prepTimeMinutes: 20 },
    ] },
  ],
};

function categoriesForOutlet(outlet: SeedOutlet): SeedCategory[] {
  const categories = [...outlet.categories, ...(categoryExpansions[outlet.slug] ?? [])];
  if (categories.length !== 9) {
    throw new Error(`${outlet.name} must have exactly 9 categories, found ${categories.length}`);
  }
  return categories;
}

async function main() {
  await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {},
    create: {
      id: TENANT_ID,
      slug: TENANT_ID,
      name: 'Dharfar',
      appName: 'Dharfar',
      tagline: 'Launch branded restaurant ordering platforms faster.',
      currency: 'INR',
      currencySymbol: 'Rs',
    },
  });

  const credentials: Array<{ outlet: string; email: string; password: string }> = [];

  for (const outlet of outlets) {
    const seedCategories = categoriesForOutlet(outlet);
    const restaurant = await prisma.restaurant.upsert({
      where: { tenantId_slug: { tenantId: TENANT_ID, slug: outlet.slug } },
      update: {
        name: outlet.name,
        description: outlet.description,
        phone: outlet.phone,
        email: outlet.email,
        addressLine1: outlet.addressLine1,
        city: outlet.city,
        state: outlet.state,
        pincode: outlet.pincode,
        cuisineTypes: outlet.cuisineTypes,
        avgCostForTwo: outlet.avgCostForTwo,
        isPureVeg: outlet.isPureVeg,
        openingTime: outlet.openingTime,
        closingTime: outlet.closingTime,
        deliveryRadius: outlet.deliveryRadius,
        minOrderAmount: outlet.minOrderAmount,
        deliveryFee: outlet.deliveryFee,
        freeDeliveryAbove: outlet.freeDeliveryAbove,
        coverImageUrl: outlet.coverImageUrl,
        logoUrl: outlet.logoUrl,
        status: 'ACTIVE',
        isOpen: true,
      },
      create: {
        tenantId: TENANT_ID,
        name: outlet.name,
        slug: outlet.slug,
        description: outlet.description,
        phone: outlet.phone,
        email: outlet.email,
        addressLine1: outlet.addressLine1,
        city: outlet.city,
        state: outlet.state,
        pincode: outlet.pincode,
        cuisineTypes: outlet.cuisineTypes,
        avgCostForTwo: outlet.avgCostForTwo,
        isPureVeg: outlet.isPureVeg,
        openingTime: outlet.openingTime,
        closingTime: outlet.closingTime,
        deliveryRadius: outlet.deliveryRadius,
        minOrderAmount: outlet.minOrderAmount,
        deliveryFee: outlet.deliveryFee,
        freeDeliveryAbove: outlet.freeDeliveryAbove,
        coverImageUrl: outlet.coverImageUrl,
        logoUrl: outlet.logoUrl,
        status: 'ACTIVE',
        isOpen: true,
        rating: 4.4,
        totalRatings: 20,
      },
    });

    await prisma.menuItem.deleteMany({ where: { restaurantId: restaurant.id } });
    await prisma.menuCategory.deleteMany({ where: { restaurantId: restaurant.id } });

    for (const [categoryIndex, category] of seedCategories.entries()) {
      const createdCategory = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: category.name,
          description: category.description,
          imageUrl: category.imageUrl ?? null,
          sortOrder: categoryIndex + 1,
          isActive: true,
        },
      });

      for (const [itemIndex, item] of category.items.entries()) {
        const createdItem = await prisma.menuItem.create({
          data: {
            restaurantId: restaurant.id,
            categoryId: createdCategory.id,
            name: item.name,
            description: item.description,
            price: item.price,
            imageUrl: item.imageUrl ?? category.imageUrl ?? outlet.logoUrl,
            isVeg: item.isVeg,
            spiceLevel: item.spiceLevel ?? 0,
            isBestSeller: item.isBestSeller ?? false,
            isPopular: item.isPopular ?? false,
            isAvailable: true,
            prepTimeMinutes: item.prepTimeMinutes ?? 15,
            sortOrder: itemIndex + 1,
          },
        });

        const portions = item.portionSizes ?? defaultPortions(item.price);
        const portionGroup = await prisma.menuCustomization.create({
          data: {
            menuItemId: createdItem.id,
            name: 'Portion Size',
            isRequired: true,
            minSelect: 1,
            maxSelect: 1,
            sortOrder: 0,
          },
        });

        await prisma.menuCustomizationOption.createMany({
          data: portions.map((portion, portionIndex) => ({
            customizationId: portionGroup.id,
            name: portion.name,
            price: portion.price,
            isDefault: portion.isDefault ?? portionIndex === 0,
            sortOrder: portionIndex,
          })),
        });
      }
    }

    const passwordHash = await bcrypt.hash(outlet.ownerPassword, 12);
    await prisma.user.upsert({
      where: { tenantId_phone: { tenantId: TENANT_ID, phone: outlet.ownerPhone } },
      update: {
        name: outlet.ownerName,
        email: outlet.ownerEmail,
        role: 'RESTAURANT_OWNER',
        restaurantId: restaurant.id,
        passwordHash,
        isActive: true,
        isVerified: true,
      },
      create: {
        tenantId: TENANT_ID,
        phone: outlet.ownerPhone,
        name: outlet.ownerName,
        email: outlet.ownerEmail,
        role: 'RESTAURANT_OWNER',
        restaurantId: restaurant.id,
        passwordHash,
        isActive: true,
        isVerified: true,
      },
    });

    credentials.push({
      outlet: outlet.name,
      email: outlet.ownerEmail,
      password: outlet.ownerPassword,
    });
  }

  const now = new Date();
  const nextMonth = new Date(now);
  nextMonth.setMonth(now.getMonth() + 1);
  const hsr = await prisma.restaurant.findUnique({ where: { tenantId_slug: { tenantId: TENANT_ID, slug: 'template-tandoor-house-hsr' } } });
  const jp = await prisma.restaurant.findUnique({ where: { tenantId_slug: { tenantId: TENANT_ID, slug: 'template-wok-street-jp-nagar' } } });
  const pizza = await prisma.menuItem.findFirst({ where: { name: 'Truffle Mushroom Pizza' } });
  const bowl = await prisma.menuItem.findFirst({ where: { name: 'Quinoa Paneer Power Bowl' } });

  await prisma.coupon.upsert({
    where: { tenantId_code: { tenantId: TENANT_ID, code: 'OUTLET100' } },
    update: {
      title: 'Outlet Special',
      description: '₹100 off on selected outlets',
      value: 100,
      minOrderAmount: 399,
      validFrom: now,
      validUntil: nextMonth,
      applicableCategories: { restaurantIds: [hsr?.id, jp?.id].filter(Boolean), categoryIds: [] },
      applicableItems: null,
      isActive: true,
    },
    create: {
      tenantId: TENANT_ID,
      code: 'OUTLET100',
      title: 'Outlet Special',
      description: '₹100 off on selected outlets',
      type: 'FLAT',
      value: 100,
      minOrderAmount: 399,
      perUserLimit: 1,
      validFrom: now,
      validUntil: nextMonth,
      applicableCategories: { restaurantIds: [hsr?.id, jp?.id].filter(Boolean), categoryIds: [] },
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { tenantId_code: { tenantId: TENANT_ID, code: 'ITEM20' } },
    update: {
      title: 'Item Special',
      description: '20% off on selected food items',
      type: 'PERCENTAGE',
      value: 20,
      maxDiscount: 120,
      minOrderAmount: 299,
      validFrom: now,
      validUntil: nextMonth,
      applicableItems: [pizza?.id, bowl?.id].filter(Boolean),
      applicableCategories: null,
      isActive: true,
    },
    create: {
      tenantId: TENANT_ID,
      code: 'ITEM20',
      title: 'Item Special',
      description: '20% off on selected food items',
      type: 'PERCENTAGE',
      value: 20,
      maxDiscount: 120,
      minOrderAmount: 299,
      perUserLimit: 1,
      validFrom: now,
      validUntil: nextMonth,
      applicableItems: [pizza?.id, bowl?.id].filter(Boolean),
      isActive: true,
    },
  });

  console.log(`Seeded ${outlets.length} outlets with ${outlets.reduce((sum, outlet) => sum + categoriesForOutlet(outlet).reduce((categorySum, category) => categorySum + category.items.length, 0), 0)} food items.`);
  console.table(credentials);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
