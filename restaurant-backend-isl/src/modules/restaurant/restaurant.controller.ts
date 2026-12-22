import type { Request, Response, NextFunction } from 'express';
import { restaurantService } from './restaurant.service.js';
import {
  listRestaurantsSchema,
  createRestaurantSchema,
  updateRestaurantSchema,
  createCategorySchema,
  updateCategorySchema,
  createMenuItemSchema,
  updateMenuItemSchema,
} from './restaurant.dto.js';
import { BadRequestError, NotFoundError } from '../../shared/errors/app-errors.js';
import type { TenantConfig } from '../../config/whitelabel.types.js';
import { prisma } from '../../config/database.js';
import { ResponseBuilder } from '../../shared/utils/response.js';
import { haversineDistanceKm } from '../../shared/utils/delivery-zone.js';
import { quoteRestaurantDelivery } from '../../shared/utils/delivery-policy.js';
import { listReviewsSchema, replyToReviewSchema } from '../review/review.dto.js';
import { reviewService } from '../review/review.service.js';
import { getTenantIdFromRequest } from '../../config/tenant.resolver.js';
import { formatMenuItemForApp } from '../../shared/utils/menu-pricing.js';
import { computeRestaurantOpenStatus } from '../../shared/utils/restaurant-hours.js';

// Extend Request type
interface AppRequest extends Request {
  tenant?: TenantConfig;
  user?: {
    id: string;
    phone: string;
    role: string;
    tenantId: string;
    restaurantId?: string | null;
  };
}

async function resolveManagedRestaurantId(req: AppRequest): Promise<string> {
  if (req.user?.restaurantId) {
    return req.user.restaurantId;
  }

  const restaurantId =
    (req.body?.['restaurantId'] as string | undefined) ??
    (req.query['restaurantId'] as string | undefined);

  if (restaurantId) {
    return restaurantId;
  }

  throw new BadRequestError('Restaurant ID is required');
}

async function assertCategoryBelongsToRestaurant(
  categoryId: string,
  restaurantId: string
): Promise<void> {
  const category = await prisma.menuCategory.findUnique({
    where: { id: categoryId },
    select: { restaurantId: true },
  });

  if (!category || category.restaurantId !== restaurantId) {
    throw new BadRequestError('Category not found for this restaurant');
  }
}

async function assertMenuItemBelongsToRestaurant(
  itemId: string,
  restaurantId: string
): Promise<void> {
  const item = await prisma.menuItem.findUnique({
    where: { id: itemId },
    select: { restaurantId: true },
  });

  if (!item || item.restaurantId !== restaurantId) {
    throw new BadRequestError('Menu item not found for this restaurant');
  }
}

function getRequestCoordinates(req: Request) {
  const latitudeValue = req.query['latitude'] ?? req.query['lat'];
  const longitudeValue = req.query['longitude'] ?? req.query['lng'];
  const latitude = latitudeValue !== undefined ? Number(latitudeValue) : NaN;
  const longitude = longitudeValue !== undefined ? Number(longitudeValue) : NaN;

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return { latitude, longitude };
}

function calculateDistanceForRestaurant(
  requestCoordinates: { latitude: number; longitude: number } | null,
  restaurant: { latitude: number | null; longitude: number | null }
): number | null {
  if (!requestCoordinates || restaurant.latitude == null || restaurant.longitude == null) {
    return null;
  }

  return haversineDistanceKm(requestCoordinates, {
    latitude: restaurant.latitude,
    longitude: restaurant.longitude,
  });
}

function formatDistanceKm(distanceKm: number | null) {
  if (distanceKm == null) return 'Distance unavailable';

  return `${distanceKm.toFixed(1)} km`;
}

async function mapRestaurantForApp(
  req: AppRequest,
  tenantId: string,
  r: {
    id: string;
    name: string;
    cuisineTypes: string[];
    rating: number;
    totalRatings: number;
    prepTimeMinutes: number;
    deliveryFee: number;
    minOrderAmount: number;
    latitude: number | null;
    longitude: number | null;
    coverImageUrl: string | null;
    logoUrl: string | null;
    isOpen: boolean;
    isPureVeg: boolean;
    openingTime: string | null;
    closingTime: string | null;
  }
) {
  const requestCoordinates = getRequestCoordinates(req);
  const quote = await quoteRestaurantDelivery(tenantId, r, requestCoordinates, req.user?.phone);
  const distanceKm = quote.distanceKm ?? calculateDistanceForRestaurant(requestCoordinates, r);
  const openStatus = computeRestaurantOpenStatus(r);

  return {
    id: r.id,
    name: r.name,
    cuisine: r.cuisineTypes.length > 0 ? r.cuisineTypes.join(', ') : 'Various',
    rating: r.rating || 0.0,
    reviewCount: r.totalRatings || 0,
    deliveryTime: `${r.prepTimeMinutes} mins`,
    deliveryFee: quote.isDeliverable ? quote.deliveryFee : Number(r.deliveryFee) || 0.0,
    minOrder: Number(r.minOrderAmount) || 0.0,
    distance: formatDistanceKm(distanceKm),
    distanceKm: distanceKm == null ? null : Number(distanceKm.toFixed(2)),
    latitude: r.latitude,
    longitude: r.longitude,
    imageUrl:
      r.coverImageUrl ||
      r.logoUrl ||
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
    isOpen: openStatus.isOpenNow,
    openingTime: r.openingTime,
    closingTime: r.closingTime,
    isFavorite: false,
    isPureVeg: r.isPureVeg,
    isServiceable: quote.isDeliverable,
    serviceabilityReason: quote.reason,
    maxDeliveryDistanceKm: quote.settings.maxDistanceKm,
    tags: r.cuisineTypes,
  };
}

async function buildOwnerReviewCards(
  restaurantId: string,
  query: {
    page: number;
    limit: number;
    rating?: number | undefined;
    sortBy: 'recent' | 'rating_high' | 'rating_low' | 'helpful';
  }
) {
  const { page, limit, rating, sortBy } = query;
  const skip = (page - 1) * limit;

  const where: import('@prisma/client').Prisma.ReviewWhereInput = {
    restaurantId,
    isVisible: true,
  };

  if (rating) {
    where.rating = rating;
  }

  const orderBy =
    sortBy === 'rating_high'
      ? [{ rating: 'desc' as const }, { createdAt: 'desc' as const }]
      : sortBy === 'rating_low'
        ? [{ rating: 'asc' as const }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }];

  const statsWhere: import('@prisma/client').Prisma.ReviewWhereInput = {
    restaurantId,
    isVisible: true,
  };

  const [reviews, total, ratingStats, ratingDistribution, verifiedReviews] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true },
        },
        menuItem: {
          select: { id: true, name: true, imageUrl: true },
        },
      },
      orderBy,
      skip,
      take: limit,
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({
      where: statsWhere,
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.review.groupBy({
      by: ['rating'],
      where: statsWhere,
      _count: { id: true },
    }),
    prisma.review.count({
      where: { ...statsWhere, isVerified: true },
    }),
  ]);

  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of ratingDistribution) {
    distribution[row.rating] = row._count.id;
  }

  const orderIds = reviews
    .map(review => review.orderId)
    .filter((value): value is string => Boolean(value));

  const orderMap = new Map<string, { orderNumber: string; orderType: string; items: string[] }>();

  if (orderIds.length > 0) {
    const orders = await prisma.order.findMany({
      where: { id: { in: orderIds } },
      select: {
        id: true,
        orderNumber: true,
        orderType: true,
        items: {
          select: {
            name: true,
          },
        },
      },
    });

    for (const order of orders) {
      orderMap.set(order.id, {
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        items: order.items.map(item => item.name),
      });
    }
  }

  return {
    reviews: reviews.map(review => {
      const order = review.orderId ? orderMap.get(review.orderId) : undefined;
      return {
        id: review.id,
        customerName: review.user?.name ?? 'Anonymous',
        customerAvatar: review.user?.avatarUrl ?? null,
        rating: review.rating,
        comment: review.comment ?? '',
        reply: review.reply ?? null,
        repliedAt: review.repliedAt ?? null,
        createdAt: review.createdAt,
        orderNumber: order?.orderNumber ?? null,
        orderType: order?.orderType ?? null,
        items: order?.items ?? [],
        menuItemName: review.menuItem?.name ?? null,
        menuItemImage: review.menuItem?.imageUrl ?? null,
        isVerified: review.isVerified,
      };
    }),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    stats: {
      averageRating: ratingStats._avg.rating ?? 0,
      totalReviews: ratingStats._count.id,
      ratingDistribution: distribution,
      verifiedReviews,
    },
  };
}

// ============================================================================
// RESTAURANT CONTROLLERS
// ============================================================================

/**
 * List restaurants with filters and pagination
 * GET /api/restaurants
 */
export async function listRestaurants(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = getTenantIdFromRequest(req);
    const query = listRestaurantsSchema.parse(req.query);
    const requestCoordinates = getRequestCoordinates(req);
    const result = await restaurantService.listRestaurants(
      tenantId,
      requestCoordinates ? { ...query, limit: 50 } : query
    );

    // Map to Flutter app's expected model
    const mappedRestaurants = await Promise.all(
      result.restaurants.map(r => mapRestaurantForApp(req, tenantId, r))
    );
    const responseRestaurants = requestCoordinates
      ? mappedRestaurants.filter(restaurant => restaurant.isServiceable)
      : mappedRestaurants;

    ResponseBuilder.success(res, responseRestaurants, 'Restaurants fetched successfully', 200, {
      ...result.meta,
      total: responseRestaurants.length,
      serviceRadiusKm: mappedRestaurants[0]?.maxDeliveryDistanceKm ?? 12,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get categories for the home screen filter (Maps real MenuCategories)
 * GET /api/restaurants/categories
 * Returns: [{id, name, icon, color}]
 */
export async function getCuisineCategories(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = getTenantIdFromRequest(req);
    const restaurantIdQuery = req.query['restaurantId'] as string | undefined;

    // 1. Get the restaurant. Use restaurantId from query if provided, otherwise pick the first one.
    let restaurant;
    if (restaurantIdQuery) {
      restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantIdQuery },
      });
    } else {
      restaurant = await prisma.restaurant.findFirst({
        where: { tenantId, status: 'ACTIVE' },
      });
    }

    if (!restaurant) {
      ResponseBuilder.success(res, [], 'No active restaurant found');
      return;
    }

    // 2. Fetch actual menu categories from the database assigned to this restaurant
    const menuCategories = await prisma.menuCategory.findMany({
      where: {
        restaurantId: restaurant.id,
        isActive: true,
      },
      orderBy: { sortOrder: 'asc' },
    });

    // 3. Map dynamic names to icons/colors for the mobile app UI
    const defaultIcons: Record<string, string> = {
      Pizzas: 'local_pizza',
      Burgers: 'lunch_dining',
      Biryani: 'rice_bowl',
      Desserts: 'icecream',
      Beverages: 'local_drink',
      Starters: 'tapas',
      Pastas: 'restaurant',
      Wok: 'outdoor_grill',
      Breakfast: 'breakfast_dining',
      'Main Course': 'restaurant_menu',
      Breads: 'bakery_dining',
      Combos: 'fastfood',
      Healthy: 'spa',
      Salads: 'grass',
      Sides: 'layers',
    };

    const defaultColors: Record<string, string> = {
      Pizzas: 'FFF1E6', // Light Orange
      Burgers: 'FCE4EC', // Light Pink
      Biryani: 'FFF8E1', // Light Yellow
      Desserts: 'E1F5FE', // Light Blue
      Beverages: 'E8F5E9', // Light Green
      Starters: 'F3E5F5', // Light Purple
      'Main Course': 'E0F7FA', // Light Cyan
      Healthy: 'E8F5E9', // Light Green
      Breakfast: 'FFF8E1', // Light Yellow
      Pastas: 'FFF1E6', // Light Orange
    };

    const colorsKeyArray = Object.keys(defaultColors);

    const categories = menuCategories.map((cat, index) => {
      // Find matching icon (e.g. "Woodfired Pizzas" -> matches "Pizzas")
      const matchedKey = Object.keys(defaultIcons).find(k =>
        cat.name.toLowerCase().includes(k.toLowerCase())
      );
      const icon = matchedKey ? defaultIcons[matchedKey] : 'restaurant';

      // Pick a color based on matched key, or fallback to cycling
      let color = 'F3F4F6'; // Default gray
      if (matchedKey && defaultColors[matchedKey]) {
        color = defaultColors[matchedKey] as string;
      } else {
        const cycleKey = colorsKeyArray[index % colorsKeyArray.length];
        const fallbackColor = cycleKey ? defaultColors[cycleKey] : undefined;
        color = fallbackColor || color;
      }

      // App relies on ID being the slug
      const slugId = cat.name.toLowerCase().replace(/\s+/g, '-');

      return {
        id: slugId,
        name: cat.name,
        icon: icon,
        color: color,
        imageUrl: cat.imageUrl,
      };
    });

    ResponseBuilder.success(res, categories, 'Categories fetched successfully');
  } catch (error) {
    next(error);
  }
}

/**
 * Get restaurant by ID or slug
 * GET /api/restaurants/:identifier
 */
export async function getRestaurant(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const identifier = req.params['identifier'] as string;
    const tenantId = getTenantIdFromRequest(req);

    let r;
    try {
      // Prefer direct ID lookup first so custom string IDs like
      // Legacy restaurant IDs still resolve correctly.
      r = await restaurantService.getRestaurantById(identifier);
    } catch (error) {
      if (!(error instanceof NotFoundError)) {
        throw error;
      }

      r = await restaurantService.getRestaurantBySlug(tenantId, identifier);
    }

    const mappedRestaurant = await mapRestaurantForApp(req, tenantId, r);

    res.json({
      success: true,
      data: mappedRestaurant,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create restaurant (admin only)
 * POST /api/restaurants
 */
export async function createRestaurant(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = getTenantIdFromRequest(req);
    const data = createRestaurantSchema.parse(req.body);
    const restaurant = await restaurantService.createRestaurant(tenantId, data);

    res.status(201).json({
      success: true,
      message: 'Restaurant created successfully',
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update restaurant (admin only)
 * PATCH /api/restaurants/:id
 */
export async function updateRestaurant(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const data = updateRestaurantSchema.parse(req.body);
    const restaurant = await restaurantService.updateRestaurant(id, data);

    res.json({
      success: true,
      message: 'Restaurant updated successfully',
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggle restaurant open/close status (admin only)
 * PATCH /api/restaurants/:id/toggle-status
 */
export async function toggleRestaurantStatus(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const { isOpen } = req.body;

    if (typeof isOpen !== 'boolean') {
      throw new BadRequestError('isOpen must be a boolean');
    }

    const restaurant = await restaurantService.toggleRestaurantStatus(id, isOpen);

    res.json({
      success: true,
      message: `Restaurant ${isOpen ? 'opened' : 'closed'} successfully`,
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete restaurant (admin only)
 * DELETE /api/restaurants/:id
 */
export async function deleteRestaurant(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    await restaurantService.deleteRestaurant(id);

    res.json({
      success: true,
      message: 'Restaurant deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================================
// MENU CATEGORY CONTROLLERS
// ============================================================================

/**
 * List categories for a restaurant
 * GET /api/restaurants/:restaurantId/categories
 */
export async function listCategories(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const includeInactive = req.query['includeInactive'] === 'true';
    const categories = await restaurantService.listCategories(restaurantId, includeInactive);

    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create category (admin only)
 * POST /api/restaurants/:restaurantId/categories
 */
export async function createCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const data = createCategorySchema.parse(req.body);
    const category = await restaurantService.createCategory(restaurantId, data);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update category (admin only)
 * PATCH /api/categories/:id
 */
export async function updateCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const data = updateCategorySchema.parse(req.body);
    const category = await restaurantService.updateCategory(id, data);

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete category (admin only)
 * DELETE /api/categories/:id
 */
export async function deleteCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    await restaurantService.deleteCategory(id);

    res.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ============================================================================
// MENU ITEM CONTROLLERS
// ============================================================================

/**
 * Get full menu for a restaurant (grouped by category)
 * GET /api/restaurants/:restaurantId/menu
 */
export async function getMenu(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const menu = await restaurantService.getMenu(restaurantId);

    // Flatten categories into a flat array of items expected by Flutter app
    const items = [];
    for (const cat of menu.categories) {
      for (const item of cat.items) {
        items.push(formatMenuItemForApp(item as any, cat.name));
      }
    }

    res.json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get owner menu management view
 * GET /api/restaurant/menu
 */
export async function getOwnerMenu(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const menu = await restaurantService.getMenuManagement(restaurantId);

    res.json({
      success: true,
      data: {
        categories: menu.categories.map(category => ({
          id: category.id,
          name: category.name,
          sortOrder: category.sortOrder,
          items: category.items.map(item => ({
            id: item.id,
            name: item.name,
            description: item.description ?? '',
            price: Number(item.price),
            image: item.imageUrl ?? undefined,
            isAvailable: item.isAvailable,
            isVeg: item.isVeg,
            preparationTime: item.prepTimeMinutes ?? 15,
            categoryId: item.categoryId,
          })),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List reviews for the managed restaurant
 * GET /api/restaurant/reviews
 */
export async function listOwnerReviews(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const queryResult = listReviewsSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const data = await buildOwnerReviewCards(restaurantId, queryResult.data);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reply to a review for the managed restaurant
 * POST /api/restaurant/reviews/:id/reply
 */
export async function replyOwnerReview(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const reviewId = req.params['id'] as string;
    const bodyResult = replyToReviewSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid reply');
    }

    const review = await reviewService.replyToReview(reviewId, restaurantId, bodyResult.data);

    res.json({
      success: true,
      message: 'Reply added successfully',
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get single menu item
 * GET /api/menu-items/:id
 */
export async function getMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const item = await restaurantService.getMenuItem(id);

    res.json({
      success: true,
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create menu item (admin only)
 * POST /api/restaurants/:restaurantId/menu-items
 */
export async function createMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const data = createMenuItemSchema.parse(req.body);
    const item = await restaurantService.createMenuItem(restaurantId, data);

    res.status(201).json({
      success: true,
      message: 'Menu item created successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update menu item (admin only)
 * PATCH /api/menu-items/:id
 */
export async function updateMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const data = updateMenuItemSchema.parse(req.body);
    const item = await restaurantService.updateMenuItem(id, data);

    res.json({
      success: true,
      message: 'Menu item updated successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggle menu item availability (admin only)
 * PATCH /api/menu-items/:id/toggle-availability
 */
export async function toggleItemAvailability(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      throw new BadRequestError('isAvailable must be a boolean');
    }

    const item = await restaurantService.toggleItemAvailability(id, isAvailable);

    res.json({
      success: true,
      message: `Item ${isAvailable ? 'enabled' : 'disabled'} successfully`,
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete menu item (admin only)
 * DELETE /api/menu-items/:id
 */
export async function deleteMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    await restaurantService.deleteMenuItem(id);

    res.json({
      success: true,
      message: 'Menu item deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Search menu items in a restaurant
 * GET /api/restaurants/:restaurantId/menu-items/search
 */
export async function searchMenuItems(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['restaurantId'] as string;
    const query = req.query['q'] as string;
    const limit = parseInt(req.query['limit'] as string) || 20;

    if (!query) {
      throw new BadRequestError('Search query is required');
    }

    const items = await restaurantService.searchMenuItems(restaurantId, query, limit);

    // Format consistently with getMenu endpoint so the Flutter app can parse
    const formatted = items.map((item: any) =>
      formatMenuItemForApp(item, item.category?.name ?? 'Uncategorized')
    );

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
}

export async function createOwnerCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const data = createCategorySchema.parse(req.body);
    const category = await restaurantService.createCategory(restaurantId, data);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const id = req.params['id'] as string;
    await assertCategoryBelongsToRestaurant(id, restaurantId);
    const data = updateCategorySchema.parse(req.body);
    const category = await restaurantService.updateCategory(id, data);

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteOwnerCategory(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const id = req.params['id'] as string;
    await assertCategoryBelongsToRestaurant(id, restaurantId);
    await restaurantService.deleteCategory(id);

    res.json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function createOwnerMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const data = createMenuItemSchema.parse(req.body);
    const item = await restaurantService.createMenuItem(restaurantId, data);

    res.status(201).json({
      success: true,
      message: 'Menu item created successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const id = req.params['id'] as string;
    await assertMenuItemBelongsToRestaurant(id, restaurantId);
    const data = updateMenuItemSchema.parse(req.body);
    const item = await restaurantService.updateMenuItem(id, data);

    res.json({
      success: true,
      message: 'Menu item updated successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleOwnerItemAvailability(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const id = req.params['id'] as string;
    await assertMenuItemBelongsToRestaurant(id, restaurantId);
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      throw new BadRequestError('isAvailable must be a boolean');
    }

    const item = await restaurantService.toggleItemAvailability(id, isAvailable);

    res.json({
      success: true,
      message: `Item ${isAvailable ? 'enabled' : 'disabled'} successfully`,
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteOwnerMenuItem(
  req: AppRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = await resolveManagedRestaurantId(req);
    const id = req.params['id'] as string;
    await assertMenuItemBelongsToRestaurant(id, restaurantId);
    await restaurantService.deleteMenuItem(id);

    res.json({
      success: true,
      message: 'Menu item deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
