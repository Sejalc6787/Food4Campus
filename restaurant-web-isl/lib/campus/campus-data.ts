export interface CampusHub {
  id: string;
  name: string;
  city: string;
  shortName: string;
  pickupPoints: string[];
  activeOutletsNote: string;
}

export interface CampusMenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  isVeg: boolean;
  isBudgetPick: boolean;
  isGroupFriendly: boolean;
  prepTimeMins: number;
  tags: string[];
}

export interface CampusRestaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTimeMins: number;
  distanceLabel: string;
  minOrder: number;
  avgForOne: number;
  campusTag: string;
  isOpen: boolean;
  isPrototypeDemo: boolean;
  menu: CampusMenuItem[];
}

export const CAMPUS_HUBS: CampusHub[] = [
  {
    id: "manit-bhopal",
    name: "MANIT Bhopal Campus",
    city: "Bhopal",
    shortName: "MANIT Bhopal",
    pickupPoints: [
      "Hostel 4 Main Gate",
      "Central Library Porch",
      "New Teaching Block (NTB) Plaza",
      "SAC / Sports Complex",
    ],
    activeOutletsNote: "Pilot campus configuration with hostel-gate drop zones",
  },
  {
    id: "iit-delhi",
    name: "IIT Delhi Campus",
    city: "New Delhi",
    shortName: "IIT Delhi",
    pickupPoints: [
      "Nilgiri Hostel Gate",
      "LHC Academic Foyer",
      "SAC Lawn Pickup Point",
      "Main Gate Parcel Desk",
    ],
    activeOutletsNote: "High-density hostel & academic block delivery hubs",
  },
  {
    id: "nit-trichy",
    name: "NIT Tiruchirappalli",
    city: "Tiruchirappalli",
    shortName: "NIT Trichy",
    pickupPoints: [
      "Garnet Hostel Circle",
      "Orion Lecture Hall",
      "Octagon Computer Center",
      "Main Canteen Junction",
    ],
    activeOutletsNote: "Late-night & group combo campus fulfilment mode",
  },
  {
    id: "bits-pilani",
    name: "BITS Pilani Campus",
    city: "Pilani",
    shortName: "BITS Pilani",
    pickupPoints: [
      "Ram Bhawan Quad",
      "FD-II Academic Block",
      "Rotunda Steps",
      "Gym Grounds Gate",
    ],
    activeOutletsNote: "Shared hostel batching & budget-meal discovery",
  },
];

export const PROTOTYPE_DEMO_RESTAURANTS: CampusRestaurant[] = [
  {
    id: "demo-campus-bowl",
    name: "Campus Bowl & Biryani Co.",
    cuisine: "North Indian • Bowls • Combos",
    rating: 4.5,
    deliveryTimeMins: 22,
    distanceLabel: "0.6 km from Hostel Zone",
    minOrder: 79,
    avgForOne: 119,
    campusTag: "Pocket-Friendly Bowls",
    isOpen: true,
    isPrototypeDemo: true,
    menu: [
      {
        id: "cb-1",
        restaurantId: "demo-campus-bowl",
        restaurantName: "Campus Bowl & Biryani Co.",
        name: "Student Rajma Chawal Bowl",
        description: "Homestyle rajma, jeera rice, onion salad & mint chutney.",
        price: 89,
        originalPrice: 119,
        category: "Under ₹99",
        isVeg: true,
        isBudgetPick: true,
        isGroupFriendly: false,
        prepTimeMins: 12,
        tags: ["comfort", "lunch", "budget", "veg"],
      },
      {
        id: "cb-2",
        restaurantId: "demo-campus-bowl",
        restaurantName: "Campus Bowl & Biryani Co.",
        name: "Chicken Tikka Mini Biryani",
        description: "Aromatic dum rice with spiced chicken tikka and raita.",
        price: 139,
        originalPrice: 169,
        category: "Biryani",
        isVeg: false,
        isBudgetPick: true,
        isGroupFriendly: true,
        prepTimeMins: 15,
        tags: ["biryani", "protein", "dinner", "non-veg"],
      },
      {
        id: "cb-3",
        restaurantId: "demo-campus-bowl",
        restaurantName: "Campus Bowl & Biryani Co.",
        name: "Hostel Study Night Combo (Serves 3)",
        description: "2 Paneer/Chicken bowls + 3 butter rotis + 2 cold coffees.",
        price: 349,
        originalPrice: 420,
        category: "Group Combos",
        isVeg: false,
        isBudgetPick: false,
        isGroupFriendly: true,
        prepTimeMins: 20,
        tags: ["group", "late-night", "combo"],
      },
    ],
  },
  {
    id: "demo-chai-maggi",
    name: "Midnight Chai & Maggie Junction",
    cuisine: "Fast Food • Rolls • Beverages",
    rating: 4.4,
    deliveryTimeMins: 16,
    distanceLabel: "0.3 km from Academic Block",
    minOrder: 49,
    avgForOne: 79,
    campusTag: "Quick Break & Late Night",
    isOpen: true,
    isPrototypeDemo: true,
    menu: [
      {
        id: "cm-1",
        restaurantId: "demo-chai-maggi",
        restaurantName: "Midnight Chai & Maggie Junction",
        name: "Cheese Tadka Maggi + Adrak Chai",
        description: "Classic campus masala maggi topped with melted cheese & hot chai.",
        price: 75,
        originalPrice: 95,
        category: "Under ₹99",
        isVeg: true,
        isBudgetPick: true,
        isGroupFriendly: false,
        prepTimeMins: 8,
        tags: ["snack", "late-night", "budget", "veg"],
      },
      {
        id: "cm-2",
        restaurantId: "demo-chai-maggi",
        restaurantName: "Midnight Chai & Maggie Junction",
        name: "Double Egg Kathi Roll",
        description: "Flaky paratha stuffed with spiced egg omelette & crunchy onions.",
        price: 95,
        category: "Rolls",
        isVeg: false,
        isBudgetPick: true,
        isGroupFriendly: false,
        prepTimeMins: 10,
        tags: ["roll", "quick", "budget", "non-veg"],
      },
      {
        id: "cm-3",
        restaurantId: "demo-chai-maggi",
        restaurantName: "Midnight Chai & Maggie Junction",
        name: "Squad Snack Box (4 Rolls + 4 Fries)",
        description: "Built for group study sessions and hostel corridor hangouts.",
        price: 399,
        originalPrice: 480,
        category: "Group Combos",
        isVeg: true,
        isBudgetPick: false,
        isGroupFriendly: true,
        prepTimeMins: 16,
        tags: ["group", "snack", "veg", "combo"],
      },
    ],
  },
  {
    id: "demo-south-tiffin",
    name: "Dakshin Campus Tiffins",
    cuisine: "South Indian • Thali • Healthy",
    rating: 4.6,
    deliveryTimeMins: 18,
    distanceLabel: "0.8 km from Central Library",
    minOrder: 60,
    avgForOne: 99,
    campusTag: "Healthy & Budget Meals",
    isOpen: true,
    isPrototypeDemo: true,
    menu: [
      {
        id: "st-1",
        restaurantId: "demo-south-tiffin",
        restaurantName: "Dakshin Campus Tiffins",
        name: "Ghee Masala Dosa + Filter Coffee",
        description: "Crispy golden dosa with sambar, coconut chutney & filter coffee.",
        price: 99,
        originalPrice: 129,
        category: "Under ₹99",
        isVeg: true,
        isBudgetPick: true,
        isGroupFriendly: false,
        prepTimeMins: 10,
        tags: ["breakfast", "healthy", "budget", "veg"],
      },
      {
        id: "st-2",
        restaurantId: "demo-south-tiffin",
        restaurantName: "Dakshin Campus Tiffins",
        name: "Student Mini South Thali",
        description: "2 chapatis, rice, sambar, poriyal, curd & papad.",
        price: 129,
        category: "Thalis",
        isVeg: true,
        isBudgetPick: true,
        isGroupFriendly: false,
        prepTimeMins: 12,
        tags: ["lunch", "healthy", "veg"],
      },
      {
        id: "st-3",
        restaurantId: "demo-south-tiffin",
        restaurantName: "Dakshin Campus Tiffins",
        name: "Idli Vada Group Pack (12 Idlis + 4 Vadas)",
        description: "Shareable morning or post-lab snack box for 4 students.",
        price: 259,
        originalPrice: 310,
        category: "Group Combos",
        isVeg: true,
        isBudgetPick: false,
        isGroupFriendly: true,
        prepTimeMins: 14,
        tags: ["group", "breakfast", "healthy", "veg"],
      },
    ],
  },
];

export interface AiRecommendationInput {
  budget: number;
  diet: "all" | "veg" | "non-veg";
  occasion: "solo" | "group" | "late-night";
}

export interface AiRecommendationResult {
  item: CampusMenuItem;
  reason: string;
}

/**
 * Simulated lightweight campus meal recommender (prototype).
 * Scores available menu items by budget fit, dietary preference, and campus occasion.
 */
export function recommendCampusMeals(
  restaurants: CampusRestaurant[],
  input: AiRecommendationInput
): AiRecommendationResult[] {
  const allItems = restaurants.flatMap((r) => r.menu);

  const filtered = allItems.filter((item) => {
    if (input.diet === "veg" && !item.isVeg) return false;
    if (input.diet === "non-veg" && item.isVeg) return false;
    if (input.occasion === "group") {
      return item.price <= input.budget * 3;
    }
    return item.price <= input.budget;
  });

  const scored = filtered.map((item) => {
    let score = 0;
    const reasons: string[] = [];

    if (item.price <= input.budget) {
      score += 3;
      reasons.push(`Fits within ₹${input.budget} budget`);
    }
    if (item.isBudgetPick) {
      score += 2;
      reasons.push("Student value pick");
    }
    if (input.occasion === "group" && item.isGroupFriendly) {
      score += 4;
      reasons.push("Ideal for sharing with hostel friends");
    }
    if (input.occasion === "late-night" && item.tags.includes("late-night")) {
      score += 4;
      reasons.push("Quick prep for late-night study sessions");
    }
    if (input.occasion === "solo" && !item.isGroupFriendly) {
      score += 2;
      reasons.push("Single-portion convenience");
    }
    if (item.prepTimeMins <= 12) {
      score += 1;
      reasons.push(`${item.prepTimeMins} min quick prep`);
    }

    return {
      item,
      score,
      reason: reasons.slice(0, 2).join(" • ") || "Popular campus choice",
    };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price)
    .slice(0, 4)
    .map(({ item, reason }) => ({ item, reason }));
}
