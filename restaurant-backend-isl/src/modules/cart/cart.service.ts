import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import type { AddToCartDTO, UpdateCartItemDTO } from './cart.dto.js';
import type { Prisma as PrismaTypes } from '@prisma/client';
import { Prisma } from '@prisma/client';
import {
  resolveLineUnitPrice,
  selectedAddonsFromStoredCustomizations,
} from '../../shared/utils/menu-pricing.js';
import { quoteRestaurantDelivery } from '../../shared/utils/delivery-policy.js';

interface CartItemWithMenuItem {
  id: string;
  cartId: string;
  menuItemId: string;
  quantity: number;
  customizations: PrismaTypes.JsonValue;
  specialInstructions: string | null;
  createdAt: Date;
  updatedAt: Date;
  menuItem: {
    id: string;
    name: string;
    price: number;
    discountedPrice: number | null;
    imageUrl: string | null;
    isAvailable: boolean;
    remainingStock: number | null;
    restaurantId: string;
    restaurant: {
      id: string;
      tenantId: string;
      name: string;
      deliveryFee: number;
      freeDeliveryAbove: number | null;
      minOrderAmount: number;
      latitude: number | null;
      longitude: number | null;
      isOpen?: boolean;
    };
    customizations?: Array<{
      id: string;
      name: string;
      isRequired: boolean;
      minSelect: number;
      maxSelect: number;
      options: Array<{
        id: string;
        name: string;
        price: number;
        isDefault: boolean;
      }>;
    }>;
  };
}

interface CartWithItems {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  items: CartItemWithMenuItem[];
}

interface CartSummary {
  cart: CartWithItems | null;
  restaurantId: string | null;
  restaurantName: string | null;
  itemCount: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  packagingFee: number;
  tax: number;
  total: number;
  appliedCoupon: {
    code: string;
    discount: number;
  } | null;
}

/**
 * Cart Service
 * Handles shopping cart operations
 */
export class CartService extends BaseService {
  private readonly TAX_RATE = 0.05; // 5% GST
  private readonly PACKAGING_FEE = 10;

  constructor() {
    super('CartService');
  }

  /**
   * Get or create cart for user
   */
  async getOrCreateCart(userId: string): Promise<{ id: string; userId: string }> {
    let cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
      });
      this.logInfo('Cart created', { userId });
    }

    return cart;
  }

  /**
   * Get cart with items and summary
   */
  async getCart(userId: string): Promise<CartSummary> {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            menuItem: {
              include: {
                customizations: {
                  include: { options: true },
                },
                restaurant: {
                  select: {
                    id: true,
                    tenantId: true,
                    name: true,
                    deliveryFee: true,
                    freeDeliveryAbove: true,
                    minOrderAmount: true,
                    latitude: true,
                    longitude: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        cart: null,
        restaurantId: null,
        restaurantName: null,
        itemCount: 0,
        subtotal: 0,
        discount: 0,
        deliveryFee: 0,
        packagingFee: 0,
        tax: 0,
        total: 0,
        appliedCoupon: null,
      };
    }

    // Get restaurant info from first item
    const restaurant = cart.items[0]?.menuItem.restaurant;

    // Calculate totals
    const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.items.reduce((sum, item) => {
      const price = resolveLineUnitPrice(
        item.menuItem,
        selectedAddonsFromStoredCustomizations(item.customizations, item.menuItem)
      );
      return sum + price * item.quantity;
    }, 0);

    // Calculate delivery fee
    let deliveryFee = restaurant
      ? (await quoteRestaurantDelivery(restaurant.tenantId, restaurant, null)).deliveryFee
      : 0;
    const freeDeliveryAbove = restaurant?.freeDeliveryAbove;
    if (freeDeliveryAbove && subtotal >= freeDeliveryAbove) {
      deliveryFee = 0;
    }

    // Calculate tax (no coupon support in simple cart)
    const taxableAmount = subtotal;
    const tax = Math.round(taxableAmount * this.TAX_RATE * 100) / 100;
    const packagingFee = this.PACKAGING_FEE;

    // Total
    const total = Math.max(0, subtotal + deliveryFee + packagingFee + tax);

    return {
      cart: cart as CartWithItems,
      restaurantId: restaurant?.id ?? null,
      restaurantName: restaurant?.name ?? null,
      itemCount,
      subtotal: Math.round(subtotal * 100) / 100,
      discount: 0,
      deliveryFee,
      packagingFee,
      tax,
      total: Math.round(total * 100) / 100,
      appliedCoupon: null,
    };
  }

  /**
   * Add item to cart
   */
  async addItem(userId: string, data: AddToCartDTO): Promise<CartSummary> {
    // Get the menu item
    const menuItem = await prisma.menuItem.findUnique({
      where: { id: data.menuItemId },
      include: {
        restaurant: true,
        customizations: {
          include: { options: true },
        },
      },
    });

    if (!menuItem) {
      throw new NotFoundError('Menu item not found');
    }

    if (!menuItem.isAvailable) {
      throw new BadRequestError('This item is currently unavailable');
    }

    // Get or create cart
    const cart = await this.getOrCreateCart(userId);

    // Check if cart has items from different restaurant
    const existingItems = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { menuItem: true },
    });

    if (existingItems.length > 0) {
      const firstItem = existingItems[0];
      if (firstItem && firstItem.menuItem.restaurantId !== menuItem.restaurantId) {
        throw new BadRequestError(
          'Your cart contains items from another restaurant. Please clear your cart first.'
        );
      }
    }

    // Check if item already exists in cart (same item + same customizations)
    const customizationsJson = data.customizations
      ? JSON.stringify(
          data.customizations.sort((a, b) => a.customizationId.localeCompare(b.customizationId))
        )
      : null;

    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        menuItemId: data.menuItemId,
        ...(customizationsJson ? { customizations: { equals: customizationsJson } } : {}),
      },
    });

    if (menuItem.remainingStock != null) {
      const requestedTotal =
        existingItems
          .filter(item => item.menuItemId === data.menuItemId)
          .reduce((sum, item) => sum + item.quantity, 0) + data.quantity;
      if (requestedTotal > menuItem.remainingStock) {
        throw new BadRequestError(
          `${menuItem.name} has only ${menuItem.remainingStock} plate(s) left`
        );
      }
    }

    if (existingItem) {
      // Update quantity
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + data.quantity,
          specialInstructions: data.specialInstructions ?? existingItem.specialInstructions,
        },
      });
    } else {
      // Create new cart item
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          menuItemId: data.menuItemId,
          quantity: data.quantity,
          customizations: customizationsJson ?? Prisma.JsonNull,
          specialInstructions: data.specialInstructions ?? null,
        },
      });
    }

    this.logInfo('Item added to cart', { userId, menuItemId: data.menuItemId });
    return this.getCart(userId);
  }

  /**
   * Update cart item quantity
   */
  async updateItem(userId: string, itemId: string, data: UpdateCartItemDTO): Promise<CartSummary> {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new NotFoundError('Cart not found');
    }

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cartId: cart.id,
      },
      include: { menuItem: true },
    });

    if (!cartItem) {
      throw new NotFoundError('Cart item not found');
    }

    if (data.quantity === 0) {
      // Remove item
      await prisma.cartItem.delete({ where: { id: itemId } });
      this.logInfo('Item removed from cart', { userId, itemId });
    } else {
      if (cartItem.menuItem.remainingStock != null) {
        const otherQuantityForMenuItem = await prisma.cartItem.aggregate({
          where: {
            cartId: cart.id,
            menuItemId: cartItem.menuItemId,
            id: { not: itemId },
          },
          _sum: { quantity: true },
        });
        const requestedTotal = (otherQuantityForMenuItem._sum.quantity ?? 0) + data.quantity;
        if (requestedTotal > cartItem.menuItem.remainingStock) {
          throw new BadRequestError(
            `${cartItem.menuItem.name} has only ${cartItem.menuItem.remainingStock} plate(s) left`
          );
        }
      }

      // Update quantity
      const updateData: PrismaTypes.CartItemUpdateInput = {
        quantity: data.quantity,
      };
      if (data.specialInstructions !== undefined) {
        updateData.specialInstructions = data.specialInstructions;
      }

      await prisma.cartItem.update({
        where: { id: itemId },
        data: updateData,
      });
      this.logInfo('Cart item updated', { userId, itemId, quantity: data.quantity });
    }

    return this.getCart(userId);
  }

  /**
   * Remove item from cart
   */
  async removeItem(userId: string, itemId: string): Promise<CartSummary> {
    return this.updateItem(userId, itemId, { quantity: 0 });
  }

  /**
   * Clear cart
   */
  async clearCart(userId: string): Promise<void> {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }

    this.logInfo('Cart cleared', { userId });
  }

  /**
   * Validate cart before checkout
   */
  async validateCart(userId: string): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            menuItem: {
              include: {
                restaurant: true,
                customizations: {
                  include: { options: true },
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return { valid: false, errors: ['Cart is empty'] };
    }

    // Get restaurant from first item
    const restaurant = cart.items[0]?.menuItem.restaurant;

    // Check restaurant is open
    if (restaurant && !restaurant.isOpen) {
      errors.push('Restaurant is currently closed');
    }

    // Check each item availability
    for (const item of cart.items) {
      if (!item.menuItem.isAvailable) {
        errors.push(`${item.menuItem.name} is no longer available`);
      }
    }

    // Check minimum order amount
    const subtotal = cart.items.reduce((sum, item) => {
      const price = resolveLineUnitPrice(
        item.menuItem,
        selectedAddonsFromStoredCustomizations(item.customizations, item.menuItem)
      );
      return sum + price * item.quantity;
    }, 0);

    if (restaurant?.minOrderAmount && subtotal < restaurant.minOrderAmount) {
      errors.push(`Minimum order amount is ₹${restaurant.minOrderAmount}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export const cartService = new CartService();
