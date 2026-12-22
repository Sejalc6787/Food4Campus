import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import type {
  CreateRestaurantDTO,
  UpdateRestaurantDTO,
  ListRestaurantsDTO,
  CreateCategoryDTO,
  UpdateCategoryDTO,
  CreateMenuItemDTO,
  UpdateMenuItemDTO,
} from './restaurant.dto.js';
import type { Restaurant, MenuCategory, MenuItem, Prisma } from '@prisma/client';
import { adminService } from '../admin/admin.service.js';

/**
 * Restaurant Service
 * Handles restaurant, menu category, and menu item operations
 */
export class RestaurantService extends BaseService {
  constructor() {
    super('RestaurantService');
  }

  // ============================================================================
  // RESTAURANT CRUD
  // ============================================================================

  /**
   * List restaurants with filters and pagination
   */
  async listRestaurants(tenantId: string, query: ListRestaurantsDTO): Promise<{
    restaurants: Restaurant[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, search, city, cuisineType, isOpen, isPureVeg, minRating, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.RestaurantWhereInput = {
      tenantId,
      status: 'ACTIVE',
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { cuisineTypes: { has: search } },
        {
          menuItems: {
            some: {
              isAvailable: true,
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            },
          },
        },
      ];
    }

    if (city) {
      where.city = { equals: city, mode: 'insensitive' };
    }

    if (cuisineType) {
      where.cuisineTypes = { has: cuisineType };
    }

    if (isOpen !== undefined) {
      where.isOpen = isOpen;
    }

    if (isPureVeg !== undefined) {
      where.isPureVeg = isPureVeg;
    }

    if (minRating !== undefined) {
      where.rating = { gte: minRating };
    }

    // Build order by
    const orderByField = sortBy === 'deliveryTime' ? 'prepTimeMinutes' : sortBy;
    const orderBy: Prisma.RestaurantOrderByWithRelationInput = { [orderByField]: sortOrder };

    const [restaurants, total] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      prisma.restaurant.count({ where }),
    ]);

    return {
      restaurants,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get restaurant by ID
   */
  async getRestaurantById(id: string): Promise<Restaurant> {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      include: {
        operatingHours: true,
      },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    return restaurant;
  }

  /**
   * Get restaurant by slug
   */
  async getRestaurantBySlug(tenantId: string, slug: string): Promise<Restaurant> {
    const restaurant = await prisma.restaurant.findUnique({
      where: { tenantId_slug: { tenantId, slug } },
      include: {
        operatingHours: true,
      },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    return restaurant;
  }

  /**
   * Create restaurant (admin)
   */
  async createRestaurant(tenantId: string, data: CreateRestaurantDTO): Promise<Restaurant> {
    // Check if slug is unique for tenant
    const existing = await prisma.restaurant.findUnique({
      where: { tenantId_slug: { tenantId, slug: data.slug } },
    });

    if (existing) {
      throw new BadRequestError('Restaurant with this slug already exists');
    }

    // Build create data with proper null handling (match schema fields)
    const createData: Prisma.RestaurantUncheckedCreateInput = {
      tenantId,
      name: data.name,
      slug: data.slug,
      description: data.description ?? null,
      phone: data.phone ?? null,
      email: data.email ?? null,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2 ?? null,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      cuisineTypes: data.cuisineTypes,
      avgCostForTwo: data.avgCostForTwo ?? null,
      openingTime: data.openingTime ?? null,
      closingTime: data.closingTime ?? null,
      prepTimeMinutes: data.prepTimeMinutes,
      deliveryRadius: data.deliveryRadius ?? null,
      minOrderAmount: data.minOrderAmount,
      deliveryFee: data.deliveryFee,
      freeDeliveryAbove: data.freeDeliveryAbove ?? null,
      isPureVeg: data.isPureVeg,
      hasTableBooking: data.hasTableBooking ?? false,
    };

    const restaurant = await prisma.restaurant.create({
      data: createData,
    });

    this.logInfo('Restaurant created', { restaurantId: restaurant.id });

    // Notify admins of new restaurant registration
    adminService.notifyAdmins({
      title: 'New Restaurant Registered 🏢',
      body: `${restaurant.name} has been added to the platform.`,
      payload: { restaurantId: restaurant.id, type: 'NEW_RESTAURANT' }
    }).catch(err => this.logWarn('Failed to notify admins', err));

    return restaurant;
  }

  /**
   * Update restaurant (admin)
   */
  async updateRestaurant(id: string, data: UpdateRestaurantDTO): Promise<Restaurant> {
    const existing = await prisma.restaurant.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Restaurant not found');
    }

    // If updating slug, check uniqueness
    if (data.slug && data.slug !== existing.slug) {
      const slugExists = await prisma.restaurant.findUnique({
        where: { tenantId_slug: { tenantId: existing.tenantId, slug: data.slug } },
      });
      if (slugExists) {
        throw new BadRequestError('Restaurant with this slug already exists');
      }
    }

    // Build update data - only include fields that are provided (match schema fields)
    const updateData: Prisma.RestaurantUpdateInput = {};
    
    if (data.name !== undefined) updateData.name = data.name;
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.addressLine1 !== undefined) updateData.addressLine1 = data.addressLine1;
    if (data.addressLine2 !== undefined) updateData.addressLine2 = data.addressLine2;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.pincode !== undefined) updateData.pincode = data.pincode;
    if (data.latitude !== undefined) updateData.latitude = data.latitude;
    if (data.longitude !== undefined) updateData.longitude = data.longitude;
    if (data.cuisineTypes !== undefined) updateData.cuisineTypes = data.cuisineTypes;
    if (data.avgCostForTwo !== undefined) updateData.avgCostForTwo = data.avgCostForTwo;
    if (data.openingTime !== undefined) updateData.openingTime = data.openingTime;
    if (data.closingTime !== undefined) updateData.closingTime = data.closingTime;
    if (data.prepTimeMinutes !== undefined) updateData.prepTimeMinutes = data.prepTimeMinutes;
    if (data.deliveryRadius !== undefined) updateData.deliveryRadius = data.deliveryRadius;
    if (data.minOrderAmount !== undefined) updateData.minOrderAmount = data.minOrderAmount;
    if (data.deliveryFee !== undefined) updateData.deliveryFee = data.deliveryFee;
    if (data.freeDeliveryAbove !== undefined) updateData.freeDeliveryAbove = data.freeDeliveryAbove;
    if (data.isPureVeg !== undefined) updateData.isPureVeg = data.isPureVeg;
    if (data.hasTableBooking !== undefined) updateData.hasTableBooking = data.hasTableBooking;

    const restaurant = await prisma.restaurant.update({
      where: { id },
      data: updateData,
    });

    this.logInfo('Restaurant updated', { restaurantId: id });
    return restaurant;
  }

  /**
   * Toggle restaurant status (admin)
   */
  async toggleRestaurantStatus(id: string, isOpen: boolean): Promise<Restaurant> {
    const restaurant = await prisma.restaurant.update({
      where: { id },
      data: { isOpen },
    });

    this.logInfo('Restaurant status toggled', { restaurantId: id, isOpen });
    return restaurant;
  }

  /**
   * Delete restaurant (admin)
   */
  async deleteRestaurant(id: string): Promise<void> {
    const existing = await prisma.restaurant.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Restaurant not found');
    }

    await prisma.restaurant.delete({ where: { id } });
    this.logInfo('Restaurant deleted', { restaurantId: id });
  }

  // ============================================================================
  // MENU CATEGORIES
  // ============================================================================

  /**
   * List categories for a restaurant
   */
  async listCategories(restaurantId: string, includeInactive = false): Promise<MenuCategory[]> {
    const where: Prisma.MenuCategoryWhereInput = { restaurantId };
    if (!includeInactive) {
      where.isActive = true;
    }

    return prisma.menuCategory.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * Create category
   */
  async createCategory(restaurantId: string, data: CreateCategoryDTO): Promise<MenuCategory> {
    const createData: Prisma.MenuCategoryUncheckedCreateInput = {
      restaurantId,
      name: data.name,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
    };

    const category = await prisma.menuCategory.create({
      data: createData,
    });

    this.logInfo('Category created', { categoryId: category.id });
    return category;
  }

  /**
   * Update category
   */
  async updateCategory(id: string, data: UpdateCategoryDTO): Promise<MenuCategory> {
    const existing = await prisma.menuCategory.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Category not found');
    }

    const updateData: Prisma.MenuCategoryUpdateInput = {};
    
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

    const category = await prisma.menuCategory.update({
      where: { id },
      data: updateData,
    });

    this.logInfo('Category updated', { categoryId: id });
    return category;
  }

  /**
   * Delete category
   */
  async deleteCategory(id: string): Promise<void> {
    const existing = await prisma.menuCategory.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Category not found');
    }

    await prisma.menuCategory.delete({ where: { id } });
    this.logInfo('Category deleted', { categoryId: id });
  }

  // ============================================================================
  // MENU ITEMS
  // ============================================================================

  /**
   * Get full menu for a restaurant (grouped by category)
   */
  async getMenu(restaurantId: string): Promise<{
    categories: (MenuCategory & { items: MenuItem[] })[];
  }> {
    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        menuItems: {
          where: { isAvailable: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            category: { select: { name: true, imageUrl: true } },
            customizations: {
              include: {
                options: {
                  where: { isAvailable: true },
                  orderBy: { sortOrder: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    return {
      categories: categories.map(cat => ({
        ...cat,
        items: cat.menuItems,
      })),
    };
  }

  async getMenuManagement(restaurantId: string): Promise<{
    categories: (MenuCategory & { items: MenuItem[] })[];
  }> {
    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        menuItems: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return {
      categories: categories.map((category) => ({
        ...category,
        items: category.menuItems,
      })),
    };
  }

  /**
   * Get menu item by ID
   */
  async getMenuItem(id: string): Promise<MenuItem> {
    const item = await prisma.menuItem.findUnique({
      where: { id },
      include: {
        customizations: {
          include: {
            options: {
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundError('Menu item not found');
    }

    return item;
  }

  /**
   * Create menu item
   */
  async createMenuItem(restaurantId: string, data: CreateMenuItemDTO): Promise<MenuItem> {
    // Verify category belongs to restaurant
    const category = await prisma.menuCategory.findUnique({
      where: { id: data.categoryId },
    });

    if (!category || category.restaurantId !== restaurantId) {
      throw new BadRequestError('Invalid category');
    }

    const createData: Prisma.MenuItemUncheckedCreateInput = {
      restaurantId,
      categoryId: data.categoryId,
      name: data.name,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      price: data.price,
      discountedPrice: data.discountedPrice ?? null,
      isVeg: data.isVeg,
      isVegan: data.isVegan ?? false,
      isGlutenFree: data.isGlutenFree ?? false,
      spiceLevel: data.spiceLevel ?? 0,
      isAvailable: data.preparedStock === 0 ? false : data.isAvailable ?? true,
      preparedStock: data.preparedStock ?? null,
      remainingStock: data.preparedStock ?? null,
      isPopular: data.isPopular ?? false,
      isBestSeller: data.isBestSeller ?? false,
      calories: data.calories ?? null,
      protein: data.protein ?? null,
      carbs: data.carbs ?? null,
      fat: data.fat ?? null,
      prepTimeMinutes: data.prepTimeMinutes ?? null,
      servingSize: data.servingSize ?? null,
      weight: data.weight ?? null,
      keyIngredients: data.keyIngredients ?? [],
      sortOrder: data.sortOrder ?? 0,
    };

    const item = await prisma.menuItem.create({
      data: createData,
    });

    this.logInfo('Menu item created', { itemId: item.id });
    return item;
  }

  /**
   * Update menu item
   */
  async updateMenuItem(id: string, data: UpdateMenuItemDTO): Promise<MenuItem> {
    const existing = await prisma.menuItem.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Menu item not found');
    }

    // If updating category, verify it belongs to same restaurant
    if (data.categoryId && data.categoryId !== existing.categoryId) {
      const category = await prisma.menuCategory.findUnique({
        where: { id: data.categoryId },
      });

      if (!category || category.restaurantId !== existing.restaurantId) {
        throw new BadRequestError('Invalid category');
      }
    }

    const updateData: Prisma.MenuItemUpdateInput = {};
    
    if (data.categoryId !== undefined) {
      updateData.category = { connect: { id: data.categoryId } };
    }
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.discountedPrice !== undefined) updateData.discountedPrice = data.discountedPrice;
    if (data.isVeg !== undefined) updateData.isVeg = data.isVeg;
    if (data.isVegan !== undefined) updateData.isVegan = data.isVegan;
    if (data.isGlutenFree !== undefined) updateData.isGlutenFree = data.isGlutenFree;
    if (data.spiceLevel !== undefined) updateData.spiceLevel = data.spiceLevel;
    if (data.isAvailable !== undefined) updateData.isAvailable = data.isAvailable;
    if (data.preparedStock !== undefined) {
      updateData.preparedStock = data.preparedStock;
      updateData.remainingStock = data.preparedStock;
      if (data.preparedStock === 0) {
        updateData.isAvailable = false;
      } else if (data.preparedStock !== null && data.isAvailable === undefined) {
        updateData.isAvailable = true;
      }
    }
    if (data.isPopular !== undefined) updateData.isPopular = data.isPopular;
    if (data.isBestSeller !== undefined) updateData.isBestSeller = data.isBestSeller;
    if (data.calories !== undefined) updateData.calories = data.calories;
    if (data.protein !== undefined) updateData.protein = data.protein;
    if (data.carbs !== undefined) updateData.carbs = data.carbs;
    if (data.fat !== undefined) updateData.fat = data.fat;
    if (data.prepTimeMinutes !== undefined) updateData.prepTimeMinutes = data.prepTimeMinutes;
    if (data.servingSize !== undefined) updateData.servingSize = data.servingSize;
    if (data.weight !== undefined) updateData.weight = data.weight;
    if (data.keyIngredients !== undefined) updateData.keyIngredients = data.keyIngredients;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

    const item = await prisma.menuItem.update({
      where: { id },
      data: updateData,
    });

    this.logInfo('Menu item updated', { itemId: id });
    return item;
  }

  /**
   * Toggle menu item availability
   */
  async toggleItemAvailability(id: string, isAvailable: boolean): Promise<MenuItem> {
    const item = await prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });

    this.logInfo('Item availability toggled', { itemId: id, isAvailable });
    return item;
  }

  /**
   * Delete menu item
   */
  async deleteMenuItem(id: string): Promise<void> {
    const existing = await prisma.menuItem.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundError('Menu item not found');
    }

    await prisma.menuItem.delete({ where: { id } });
    this.logInfo('Menu item deleted', { itemId: id });
  }

  /**
   * Search menu items
   */
  async searchMenuItems(
    restaurantId: string,
    query: string,
    limit = 20
  ): Promise<(MenuItem & { category: MenuCategory })[]> {
    return prisma.menuItem.findMany({
      where: {
        restaurantId,
        isAvailable: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        category: true,
        customizations: {
          include: {
            options: {
              where: { isAvailable: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
      take: limit,
      orderBy: [
        { isBestSeller: 'desc' },
        { isPopular: 'desc' },
        { name: 'asc' },
      ],
    }) as Promise<(MenuItem & { category: MenuCategory })[]>;
  }
}

export const restaurantService = new RestaurantService();
