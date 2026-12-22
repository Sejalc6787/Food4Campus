import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import type { 
  UpdateProfileDTO, 
  CreateAddressDTO, 
  UpdateAddressDTO, 
} from './user.dto.js';
import { Prisma } from '@prisma/client';
import type { User, Address, Favorite } from '@prisma/client';

/**
 * User Service
 * Handles user profile, addresses, and favorites
 */
export class UserService extends BaseService {
  constructor() {
    super('UserService');
  }

  /**
   * Get user profile with addresses
   */
  async getProfile(userId: string): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        addresses: {
          orderBy: [
            { isDefault: 'desc' },
            { createdAt: 'desc' },
          ],
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, data: UpdateProfileDTO): Promise<User> {
    // Build update data carefully for exactOptionalPropertyTypes
    const updateData: Prisma.UserUncheckedUpdateInput = {};
    
    if (data.name !== undefined) {
      updateData.name = data.name;
    }
    if (data.phone !== undefined) {
      updateData.phone = data.phone;
    }
    if (data.avatarUrl !== undefined) {
      updateData.avatarUrl = data.avatarUrl;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    this.logInfo('Profile updated', { userId });
    return user;
  }

  // ─────────────────────────────────────────────────────────────
  // ADDRESSES
  // ─────────────────────────────────────────────────────────────

  /**
   * List user addresses
   */
  async listAddresses(userId: string): Promise<Address[]> {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  /**
   * Get address by ID
   */
  async getAddress(addressId: string, userId: string): Promise<Address> {
    const address = await prisma.address.findFirst({
      where: {
        id: addressId,
        userId,
      },
    });

    if (!address) {
      throw new NotFoundError('Address not found');
    }

    return address;
  }

  /**
   * Create new address
   */
  async createAddress(userId: string, data: CreateAddressDTO): Promise<Address> {
    // If this is set as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    // Check if user has any addresses - first one becomes default
    const existingCount = await prisma.address.count({
      where: { userId },
    });

    const addressData: Prisma.AddressUncheckedCreateInput = {
      userId,
      label: data.label ?? null,
      type: data.type,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2 ?? null,
      landmark: data.landmark ?? null,
      city: data.city,
      state: data.state,
      pincode: data.postalCode, // Schema uses pincode
      country: data.country,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      isDefault: data.isDefault || existingCount === 0, // First address is default
    };

    const address = await prisma.address.create({
      data: addressData,
    });

    this.logInfo('Address created', { addressId: address.id, userId });
    return address;
  }

  /**
   * Update address
   */
  async updateAddress(addressId: string, userId: string, data: UpdateAddressDTO): Promise<Address> {
    // Verify address belongs to user
    await this.getAddress(addressId, userId);

    // If setting as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    // Build update data
    const updateData: Prisma.AddressUncheckedUpdateInput = {};
    
    if (data.label !== undefined) updateData.label = data.label;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.addressLine1 !== undefined) updateData.addressLine1 = data.addressLine1;
    if (data.addressLine2 !== undefined) updateData.addressLine2 = data.addressLine2;
    if (data.landmark !== undefined) updateData.landmark = data.landmark;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.postalCode !== undefined) updateData.pincode = data.postalCode; // Schema uses pincode
    if (data.country !== undefined) updateData.country = data.country;
    if (data.latitude !== undefined) updateData.latitude = data.latitude;
    if (data.longitude !== undefined) updateData.longitude = data.longitude;
    if (data.isDefault !== undefined) updateData.isDefault = data.isDefault;

    const address = await prisma.address.update({
      where: { id: addressId },
      data: updateData,
    });

    this.logInfo('Address updated', { addressId, userId });
    return address;
  }

  /**
   * Delete address (hard delete - no isDeleted field in schema)
   */
  async deleteAddress(addressId: string, userId: string): Promise<void> {
    const address = await this.getAddress(addressId, userId);

    await prisma.address.delete({
      where: { id: addressId },
    });

    // If deleted address was default, make another one default
    if (address.isDefault) {
      const anotherAddress = await prisma.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      if (anotherAddress) {
        await prisma.address.update({
          where: { id: anotherAddress.id },
          data: { isDefault: true },
        });
      }
    }

    this.logInfo('Address deleted', { addressId, userId });
  }

  /**
   * Set address as default
   */
  async setDefaultAddress(addressId: string, userId: string): Promise<Address> {
    // Verify address belongs to user
    await this.getAddress(addressId, userId);

    // Unset all defaults and set the new one
    await prisma.$transaction([
      prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      }),
      prisma.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      }),
    ]);

    const address = await this.getAddress(addressId, userId);
    this.logInfo('Default address set', { addressId, userId });
    return address;
  }

  // ─────────────────────────────────────────────────────────────
  // FAVORITES (using Favorite model, not FavoriteRestaurant)
  // ─────────────────────────────────────────────────────────────

  /**
   * List favorite restaurants
   */
  async listFavoriteRestaurants(userId: string): Promise<{ restaurantId: string; restaurant: any; addedAt: Date }[]> {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            description: true,
            logoUrl: true,
            coverImageUrl: true,
            cuisineTypes: true,
            rating: true,
            deliveryFee: true,
            prepTimeMinutes: true,
            isOpen: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return favorites.map((f: Favorite & { restaurant: any }) => ({
      restaurantId: f.restaurantId,
      restaurant: f.restaurant,
      addedAt: f.createdAt,
    }));
  }

  /**
   * Add restaurant to favorites
   */
  async addFavoriteRestaurant(userId: string, restaurantId: string): Promise<void> {
    // Verify restaurant exists
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    // Check if already favorited
    const existing = await prisma.favorite.findUnique({
      where: {
        userId_restaurantId: { userId, restaurantId },
      },
    });

    if (existing) {
      throw new BadRequestError('Restaurant already in favorites');
    }

    await prisma.favorite.create({
      data: { userId, restaurantId },
    });

    this.logInfo('Restaurant added to favorites', { userId, restaurantId });
  }

  /**
   * Remove restaurant from favorites
   */
  async removeFavoriteRestaurant(userId: string, restaurantId: string): Promise<void> {
    const result = await prisma.favorite.deleteMany({
      where: { userId, restaurantId },
    });

    if (result.count === 0) {
      throw new NotFoundError('Restaurant not in favorites');
    }

    this.logInfo('Restaurant removed from favorites', { userId, restaurantId });
  }

  /**
   * Check if restaurant is favorited
   */
  async isRestaurantFavorited(userId: string, restaurantId: string): Promise<boolean> {
    const favorite = await prisma.favorite.findUnique({
      where: {
        userId_restaurantId: { userId, restaurantId },
      },
    });

    return !!favorite;
  }

  // ─────────────────────────────────────────────────────────────
  // ORDER HISTORY
  // ─────────────────────────────────────────────────────────────

  /**
   * Get user's recent orders (for quick reorder)
   */
  async getRecentOrders(userId: string, limit = 5): Promise<any[]> {
    return prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            menuItem: {
              select: { id: true, name: true },
            },
          },
        },
        restaurant: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<{
    totalOrders: number;
    totalSpent: number;
    favoriteRestaurantsCount: number;
    addressesCount: number;
    memberSince: Date;
  }> {
    const [user, orderStats, favCount, addressCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { createdAt: true },
      }),
      prisma.order.aggregate({
        where: { userId, status: 'DELIVERED' },
        _count: { id: true },
        _sum: { total: true },
      }),
      prisma.favorite.count({
        where: { userId },
      }),
      prisma.address.count({
        where: { userId },
      }),
    ]);

    return {
      totalOrders: orderStats._count.id,
      totalSpent: orderStats._sum.total ?? 0,
      favoriteRestaurantsCount: favCount,
      addressesCount: addressCount,
      memberSince: user?.createdAt ?? new Date(),
    };
  }
}

export const userService = new UserService();
