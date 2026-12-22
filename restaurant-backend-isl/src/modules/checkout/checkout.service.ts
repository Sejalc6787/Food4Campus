import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import { envConfig } from '../../config/env.js';
import type { CalculateCheckoutDTO, CheckoutOrderDTO } from './checkout.dto.js';
import { Prisma } from '@prisma/client';
import type { Order, OrderType, PaymentMethod } from '@prisma/client';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { findNearestActiveServiceZone } from '../../shared/utils/delivery-zone.js';
import { quoteRestaurantDelivery } from '../../shared/utils/delivery-policy.js';
import { resolveLineUnitPrice } from '../../shared/utils/menu-pricing.js';
import { emitOrderEvent } from '../../shared/realtime/order-events.js';

type ChargeSettings = {
  deliveryFeeEnabled: boolean;
  packagingFeeEnabled: boolean;
  taxesAndChargesEnabled: boolean;
};

type CashfreeOrderResponse = {
  order_id: string;
  payment_session_id: string;
  order_status?: string;
};

export class CheckoutService extends BaseService {
  private readonly TAX_RATE = 0.05;
  private readonly PACKAGING_FEE = 10;
  private readonly DEFAULT_CHARGE_SETTINGS: ChargeSettings = {
    deliveryFeeEnabled: true,
    packagingFeeEnabled: true,
    taxesAndChargesEnabled: true,
  };

  constructor() {
    super('CheckoutService');
  }

  private async getChargeSettings(tenantId: string): Promise<ChargeSettings> {
    const setting = await prisma.platformSetting.findUnique({
      where: { tenantId_section: { tenantId, section: 'charges' } },
    });
    const data = (setting?.data ?? {}) as Record<string, unknown>;

    return {
      ...this.DEFAULT_CHARGE_SETTINGS,
      deliveryFeeEnabled: data['deliveryFeeEnabled'] !== false,
      packagingFeeEnabled: data['packagingFeeEnabled'] !== false,
      taxesAndChargesEnabled: data['taxesAndChargesEnabled'] !== false,
    };
  }

  private generateOrderNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }

  private generateDeliveryOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private cashfreeBaseUrl(): string {
    return envConfig.CASHFREE_ENVIRONMENT === 'sandbox'
      ? 'https://sandbox.cashfree.com'
      : 'https://api.cashfree.com';
  }

  private async createCashfreeOrder(
    order: Order,
    userId: string
  ): Promise<CashfreeOrderResponse> {
    if (!envConfig.CASHFREE_CLIENT_ID || !envConfig.CASHFREE_CLIENT_SECRET) {
      throw new Error('Cashfree credentials are not configured in the environment');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, phone: true, email: true, name: true },
    });

    const returnUrl =
      envConfig.CASHFREE_RETURN_URL ||
      `https://adminpanel.dharfar.com/payment/cashfree/return?order_id={order_id}`;

    const response = await fetch(`${this.cashfreeBaseUrl()}/pg/orders`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'x-api-version': envConfig.CASHFREE_API_VERSION,
        'x-client-id': envConfig.CASHFREE_CLIENT_ID,
        'x-client-secret': envConfig.CASHFREE_CLIENT_SECRET,
        'x-idempotency-key': order.id,
      },
      body: JSON.stringify({
        order_id: order.id,
        order_amount: Number(order.total.toFixed(2)),
        order_currency: 'INR',
        customer_details: {
          customer_id: user?.id ?? order.userId,
          customer_name: user?.name || 'Food4Campus Customer',
          customer_email: user?.email || undefined,
          customer_phone: (user?.phone || '9999999999').replace(/^\+91/, ''),
        },
        order_meta: {
          return_url: returnUrl,
        },
        order_note: `Food4Campus order ${order.orderNumber}`,
      }),
    });

    const responseBody = (await response.json().catch(() => ({}))) as Partial<CashfreeOrderResponse> & {
      message?: string;
    };

    if (!response.ok || !responseBody.payment_session_id || !responseBody.order_id) {
      throw new Error(
        responseBody.message || `Cashfree order creation failed with ${response.status}`
      );
    }

    return {
      order_id: responseBody.order_id,
      payment_session_id: responseBody.payment_session_id,
      ...(responseBody.order_status ? { order_status: responseBody.order_status } : {}),
    };
  }

  private getRequestedQuantities(
    items: Array<{ menuItemId: string; quantity: number }>
  ): Map<string, number> {
    const quantities = new Map<string, number>();
    for (const item of items) {
      quantities.set(item.menuItemId, (quantities.get(item.menuItemId) ?? 0) + item.quantity);
    }
    return quantities;
  }

  async calculateCheckout(data: CalculateCheckoutDTO, userId?: string) {
    if (data.items.length === 0) {
      throw new BadRequestError('Cart is empty');
    }

    // Fetch menu items to verify prices
    const itemIds = data.items.map(i => i.menuItemId);
    console.log('[CheckoutService] calculateCheckout itemIds:', itemIds);
    const menuItems = await prisma.menuItem.findMany({
      where: { id: { in: itemIds } },
      include: {
        restaurant: true,
        customizations: {
          include: {
            options: { where: { isAvailable: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });

    console.log('[CheckoutService] calculateCheckout found menuItems count:', menuItems.length);

    if (menuItems.length === 0) {
      console.error('[CheckoutService] No valid menu items found for IDs:', itemIds);
      throw new BadRequestError('No valid menu items found');
    }

    const restaurant = menuItems[0]?.restaurant;
    if (!restaurant) {
      console.error(
        '[CheckoutService] Restaurant not found in first menuItem relation. MenuItem:',
        menuItems[0]
      );
      throw new NotFoundError('Restaurant not found for selected items');
    }

    const requestedQuantities = this.getRequestedQuantities(data.items);
    let subtotal = 0;
    const lineItems: Array<{
      menuItemId: string;
      unitPrice: number;
      totalPrice: number;
      quantity: number;
    }> = [];
    for (const reqItem of data.items) {
      const menuItem = menuItems.find(m => m.id === reqItem.menuItemId);
      if (!menuItem) continue;
      if (!menuItem.isAvailable) {
        throw new BadRequestError(`${menuItem.name} is currently out of stock`);
      }
      const requestedQuantity = requestedQuantities.get(reqItem.menuItemId) ?? reqItem.quantity;
      if (menuItem.remainingStock != null && menuItem.remainingStock < requestedQuantity) {
        throw new BadRequestError(
          `${menuItem.name} has only ${menuItem.remainingStock} plate(s) left`
        );
      }
      const price = resolveLineUnitPrice(menuItem, reqItem.addons ?? []);
      subtotal += price * reqItem.quantity;
      lineItems.push({
        menuItemId: reqItem.menuItemId,
        unitPrice: Math.round(price * 100) / 100,
        totalPrice: Math.round(price * reqItem.quantity * 100) / 100,
        quantity: reqItem.quantity,
      });
    }

    const address = data.addressId
      ? await prisma.address.findUnique({
          where: { id: data.addressId },
          select: {
            id: true,
            latitude: true,
            longitude: true,
          },
        })
      : null;

    const chargeSettings = await this.getChargeSettings(restaurant.tenantId);
    const customerLocation =
      address?.latitude != null && address.longitude != null
        ? { latitude: address.latitude, longitude: address.longitude }
        : null;
    const customer = userId
      ? await prisma.user.findUnique({ where: { id: userId }, select: { phone: true } })
      : null;
    const deliveryQuote = await quoteRestaurantDelivery(
      restaurant.tenantId,
      restaurant,
      customerLocation,
      customer?.phone
    );

    if (!deliveryQuote.isDeliverable) {
      throw new BadRequestError(
        deliveryQuote.reason ?? 'Delivery is not available at the selected address'
      );
    }

    let deliveryFee = deliveryQuote.deliveryFee;
    let estimatedMinutes = restaurant.prepTimeMinutes;

    if (customerLocation) {
      const nearestZone = await findNearestActiveServiceZone(restaurant.tenantId, {
        latitude: customerLocation.latitude,
        longitude: customerLocation.longitude,
      });

      if (nearestZone) {
        estimatedMinutes += nearestZone.zone.estimatedMin;
      }
    }

    if (restaurant.freeDeliveryAbove && subtotal >= restaurant.freeDeliveryAbove) {
      deliveryFee = 0;
    }

    if (!chargeSettings.deliveryFeeEnabled) {
      deliveryFee = 0;
    }

    let discount = 0;
    let appliedCouponCode: string | null = null;
    // Real coupon validation via Prisma
    if (data.couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: data.couponCode.toUpperCase(),
          isActive: true,
          validFrom: { lte: new Date() },
          OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
        },
      });

      if (coupon) {
        // Check minimum order amount
        if (!coupon.minOrderAmount || subtotal >= coupon.minOrderAmount) {
          if (coupon.type === 'PERCENTAGE') {
            discount = (subtotal * coupon.value) / 100;
            // Cap at maxDiscount if set
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
              discount = coupon.maxDiscount;
            }
          } else {
            // FLAT discount
            discount = Math.min(coupon.value, subtotal);
          }
          discount = Math.round(discount * 100) / 100;
          appliedCouponCode = coupon.code;
        }
      }
    }

    const goldDeliveryFeeWaiver = data.isGoldMember && data.goldFreeDelivery ? deliveryFee : 0;

    let goldDiscount = 0;
    if (data.isGoldMember) {
      const goldEligibleAmount = Math.max(0, subtotal - discount);
      goldDiscount = (goldEligibleAmount * data.goldDiscountPercent) / 100;
      if (data.goldMaxDiscount && goldDiscount > data.goldMaxDiscount) {
        goldDiscount = data.goldMaxDiscount;
      }
      goldDiscount = Math.round(goldDiscount * 100) / 100;
    }

    const taxableAmount = Math.max(0, subtotal - discount - goldDiscount);
    const taxAmount = chargeSettings.taxesAndChargesEnabled
      ? Math.round(taxableAmount * this.TAX_RATE * 100) / 100
      : 0;
    const packagingFee = chargeSettings.packagingFeeEnabled ? this.PACKAGING_FEE : 0;
    const total =
      Math.round(
        (subtotal -
          discount -
          goldDiscount +
          deliveryFee -
          goldDeliveryFeeWaiver +
          taxAmount +
          packagingFee) *
          100
      ) / 100;

    return {
      subtotal,
      deliveryFee,
      tax: taxAmount,
      discount,
      goldDiscount,
      goldDeliveryFeeWaiver,
      total,
      couponCode: appliedCouponCode,
      packagingFee,
      estimatedMinutes,
      lineItems,
    };
  }

  async createOrder(
    userId: string,
    data: CheckoutOrderDTO
  ): Promise<
    Order & {
      razorpayKeyId?: string;
      razorpayAmount?: number | string;
      razorpayCurrency?: string;
      cashfreeOrderId?: string;
      cashfreePaymentSessionId?: string;
      cashfreeEnvironment?: 'sandbox' | 'production';
    }
  > {
    if (data.items.length === 0) {
      throw new BadRequestError('Cart is empty');
    }

    console.log('[CheckoutService] createOrder restaurantId:', data.restaurantId);
    let restaurant = await prisma.restaurant.findUnique({
      where: { id: data.restaurantId },
    });

    if (!restaurant) {
      console.error('[CheckoutService] Restaurant not found for ID:', data.restaurantId);
      console.log(
        '[CheckoutService] Falling back to the first available restaurant to bypass local cache issues.'
      );
      restaurant = await prisma.restaurant.findFirst();

      if (!restaurant) {
        throw new NotFoundError(`Restaurant not found (ID: ${data.restaurantId})`);
      }
    }

    if (!restaurant.isOpen) {
      throw new BadRequestError('Restaurant is currently closed');
    }

    const address = data.addressId
      ? await prisma.address.findUnique({
          where: { id: data.addressId },
          select: { latitude: true, longitude: true },
        })
      : null;

    let matchedZone: Awaited<ReturnType<typeof findNearestActiveServiceZone>> = null;
    const customer = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true } });
    const customerLocation =
      address?.latitude != null && address.longitude != null
        ? { latitude: address.latitude, longitude: address.longitude }
        : null;
    const deliveryQuote = await quoteRestaurantDelivery(
      restaurant.tenantId,
      restaurant,
      customerLocation,
      customer?.phone
    );

    if (!deliveryQuote.isDeliverable) {
      throw new BadRequestError(
        deliveryQuote.reason ?? 'Delivery is not available at the selected address'
      );
    }

    if (customerLocation) {
      matchedZone = await findNearestActiveServiceZone(restaurant.tenantId, {
        latitude: customerLocation.latitude,
        longitude: customerLocation.longitude,
      });
    }

    const calculation = await this.calculateCheckout({
      items: data.items,
      addressId: data.addressId,
      couponCode: data.couponCode,
      isGoldMember: data.isGoldMember,
      goldDiscountPercent: data.goldDiscountPercent,
      goldMaxDiscount: data.goldMaxDiscount,
      goldFreeDelivery: data.goldFreeDelivery,
    }, userId);

    // Check minimum order amount
    if (restaurant.minOrderAmount && calculation.subtotal < restaurant.minOrderAmount) {
      throw new BadRequestError(`Minimum order amount is ₹${restaurant.minOrderAmount}`);
    }

    const isOnlinePayment =
      !!data.paymentMethod && ['CARD', 'UPI', 'WALLET', 'NET_BANKING'].includes(data.paymentMethod);

    const order = await prisma.$transaction(async tx => {
      const orderData: Prisma.OrderUncheckedCreateInput = {
        orderNumber: this.generateOrderNumber(),
        userId,
        restaurantId: restaurant.id,
        tenantId: restaurant.tenantId,
        addressId: data.addressId ?? null,
        orderType: 'DELIVERY' as OrderType,
        status: 'PENDING',
        subtotal: calculation.subtotal,
        taxAmount: calculation.tax,
        deliveryFee: Math.max(0, calculation.deliveryFee - calculation.goldDeliveryFeeWaiver),
        packagingFee: calculation.packagingFee,
        discount: calculation.discount + calculation.goldDiscount,
        total: calculation.total,
        paymentStatus: 'PENDING',
        paymentMethod: data.paymentMethod ? (data.paymentMethod as PaymentMethod) : 'CASH',
        couponCode: calculation.couponCode,
        specialInstructions: data.specialInstructions ?? null,
        prepTimeMinutes: restaurant.prepTimeMinutes,
        deliveryOtp: this.generateDeliveryOtp(),
        estimatedDeliveryAt: matchedZone
          ? new Date(
              Date.now() + (restaurant.prepTimeMinutes + matchedZone.zone.estimatedMin) * 60 * 1000
            )
          : null,
      };

      const newOrder = await tx.order.create({
        data: orderData as any,
      });

      // Fetch menu items to get correct prices
      const itemIds = data.items.map(i => i.menuItemId);
      const menuItems = await tx.menuItem.findMany({
        where: { id: { in: itemIds } },
        include: {
          customizations: {
            include: {
              options: { where: { isAvailable: true }, orderBy: { sortOrder: 'asc' } },
            },
          },
        },
      });

      const orderItems: Prisma.OrderItemCreateManyInput[] = data.items.map(item => {
        const menuItem = menuItems.find(m => m.id === item.menuItemId);
        const price = menuItem ? resolveLineUnitPrice(menuItem, item.addons ?? []) : 0;
        return {
          orderId: newOrder.id,
          menuItemId: item.menuItemId,
          name: menuItem?.name ?? 'Unknown Item',
          quantity: item.quantity,
          unitPrice: price,
          totalPrice: price * item.quantity,
          customizations: item.addons ?? Prisma.JsonNull,
          specialInstructions: item.specialInstructions ?? null,
        };
      });

      await tx.orderItem.createMany({
        data: orderItems,
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          status: 'PENDING',
          note: 'Order placed',
          createdBy: userId,
        },
      });

      return newOrder;
    });

    emitOrderEvent('order.created', order, {
      actor: { id: userId, role: 'CUSTOMER', source: 'customer_app' },
      note: 'Order placed',
    });

    if (isOnlinePayment) {
      if (envConfig.CASHFREE_CLIENT_ID && envConfig.CASHFREE_CLIENT_SECRET) {
        try {
          const cashfreeOrder = await this.createCashfreeOrder(order, userId);
          await prisma.order.update({
            where: { id: order.id },
            data: { paymentId: cashfreeOrder.order_id },
          });

          this.logInfo('Cashfree order created for direct checkout', {
            orderId: order.id,
            cashfreeOrderId: cashfreeOrder.order_id,
          });

          return {
            ...order,
            paymentId: cashfreeOrder.order_id,
            cashfreeOrderId: cashfreeOrder.order_id,
            cashfreePaymentSessionId: cashfreeOrder.payment_session_id,
            cashfreeEnvironment: envConfig.CASHFREE_ENVIRONMENT,
          };
        } catch (error) {
          this.logError('Failed to create Cashfree order for checkout', error);
          throw new BadRequestError('Failed to initialize payment gateway');
        }
      }

      try {
        if (!envConfig.RAZORPAY_KEY_ID || !envConfig.RAZORPAY_KEY_SECRET) {
          throw new Error('Razorpay keys are not configured in the environment');
        }
        if (
          envConfig.RAZORPAY_ALLOW_TEST_KEYS !== 'true' &&
          !envConfig.RAZORPAY_KEY_ID.startsWith('rzp_live_')
        ) {
          throw new Error(
            'Razorpay live keys are required. Refusing to create a test-mode payment order.'
          );
        }

        const razorpay = new Razorpay({
          key_id: envConfig.RAZORPAY_KEY_ID,
          key_secret: envConfig.RAZORPAY_KEY_SECRET,
        });

        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(order.total * 100), // amount in paise
          currency: 'INR',
          receipt: order.orderNumber,
        });

        // Update the order with the razorpay Order ID
        await prisma.order.update({
          where: { id: order.id },
          data: { razorpayOrderId: rzpOrder.id },
        });

        this.logInfo('Razorpay order created for direct checkout', {
          orderId: order.id,
          rzpOrderId: rzpOrder.id,
        });

        return {
          ...order,
          razorpayOrderId: rzpOrder.id,
          razorpayKeyId: envConfig.RAZORPAY_KEY_ID,
          razorpayAmount: rzpOrder.amount,
          razorpayCurrency: rzpOrder.currency,
        };
      } catch (error) {
        this.logError('Failed to create Razorpay order for checkout', error);
        throw new BadRequestError('Failed to initialize payment gateway');
      }
    }

    this.logInfo('Direct checkout order created', {
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
    return order;
  }

  /**
   * Validate a coupon code and compute the discount for a given subtotal.
   * Used by POST /checkout/apply-coupon
   */
  async validateCoupon(
    couponCode: string,
    subtotal: number
  ): Promise<{
    couponCode: string;
    discount: number;
    couponTitle: string;
    couponType: string;
    couponValue: number;
  }> {
    const coupon = await prisma.coupon.findFirst({
      where: {
        code: couponCode.toUpperCase(),
        isActive: true,
        validFrom: { lte: new Date() },
        OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
      },
    });

    if (!coupon) {
      throw new BadRequestError('Invalid or expired coupon code');
    }

    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      throw new BadRequestError(`Minimum order amount of ₹${coupon.minOrderAmount} required`);
    }

    let discount = 0;
    if (coupon.type === 'PERCENTAGE') {
      discount = (subtotal * coupon.value) / 100;
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = Math.min(coupon.value, subtotal);
    }
    discount = Math.round(discount * 100) / 100;

    return {
      couponCode: coupon.code,
      discount,
      couponTitle: coupon.title,
      couponType: coupon.type,
      couponValue: coupon.value,
    };
  }
}

export const checkoutService = new CheckoutService();
