import { BaseService } from '../../shared/base/base.service.js';
import { NotFoundError, BadRequestError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import type { 
  ListUsersDTO, 
  UpdateUserStatusDTO,
  UpdateUserRoleDTO,
  UpdateUserGoldMembershipDTO,
  ListRestaurantsAdminDTO,
  UpdateRestaurantStatusDTO,
  DateRangeDTO,
  CreateCouponDTO,
  UpdateCouponDTO,
  UpdateRoleDTO,
} from './admin.dto.js';
import { Prisma, UserRole, CouponType } from '@prisma/client';
import type { User, Restaurant, Coupon, RestaurantStatus } from '@prisma/client';
import { DEFAULT_TENANT_ID } from '../../config/tenant.resolver.js';

const buildCouponCategoryScope = (restaurantIds?: string[], categoryIds?: string[]): Prisma.InputJsonValue | null => {
  const scopedRestaurantIds = [...new Set((restaurantIds ?? []).filter(Boolean))];
  const scopedCategoryIds = [...new Set((categoryIds ?? []).filter(Boolean))];
  if (scopedRestaurantIds.length === 0 && scopedCategoryIds.length === 0) {
    return null;
  }
  return {
    restaurantIds: scopedRestaurantIds,
    categoryIds: scopedCategoryIds,
  };
};

/**
 * Admin Service
 * Handles admin dashboard, user management, restaurant management, and analytics
 */
export class AdminService extends BaseService {
  constructor() {
    super('AdminService');
  }

  // ─────────────────────────────────────────────────────────────
  // DASHBOARD
  // ─────────────────────────────────────────────────────────────

  /**
   * Get dashboard overview stats
   */
  async getDashboardStats(restaurantId?: string): Promise<any> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const isFiltered = restaurantId && restaurantId !== 'ALL';
    const orderWhere: Prisma.OrderWhereInput = isFiltered ? { restaurantId } : {};

    const [
      totalUsers,
      activeUsers,
      newUsersThisMonth,
      totalRestaurants,
      activeRestaurants,
      newRestaurantsThisMonth,
      totalOrders,
      todayOrders,
      todayRevenue,
      reviewStats,
      recentOrdersRaw,
      recentOrderItems,
      ordersLast7Days,
      ordersByTypeRaw,
      scopedRestaurant,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
      prisma.restaurant.count(),
      prisma.restaurant.count({ where: { status: 'ACTIVE' } }),
      prisma.restaurant.count({ where: { createdAt: { gte: startOfMonth } } }),
      prisma.order.count({ where: orderWhere }),
      prisma.order.count({ where: { ...orderWhere, createdAt: { gte: startOfDay } } }),
      prisma.order.aggregate({
        where: { ...orderWhere, createdAt: { gte: startOfDay }, paymentStatus: 'PAID' },
        _sum: { total: true },
      }),
      prisma.review.aggregate({
        where: {
          isVisible: true,
          ...(isFiltered ? { restaurantId } : {}),
        },
        _count: { id: true },
        _avg: { rating: true },
      }),
      // recentOrders
      prisma.order.findMany({
        where: orderWhere,
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true } } }
      }),
      // popularItems
      prisma.orderItem.findMany({
        where: { 
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          ...(isFiltered ? { order: { restaurantId } } : {})
        },
        select: { menuItemId: true, name: true, quantity: true, totalPrice: true }
      }),
      // ordersTrend (last 7 days)
      prisma.order.findMany({
        where: { ...orderWhere, createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true, total: true, paymentStatus: true }
      }),
      // ordersByType
      prisma.order.groupBy({
        by: ['orderType'],
        where: orderWhere,
        _count: { id: true }
      }),
      isFiltered
        ? prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { rating: true } })
        : Promise.resolve(null),
    ]);

    // Format recent orders
    const recentOrders = recentOrdersRaw.map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.user.name || 'Anonymous',
      totalAmount: o.total,
      status: o.status,
      createdAt: o.createdAt.toISOString()
    }));

    // Format popular items
    const itemMap = new Map();
    for (const item of recentOrderItems) {
      if (!item.menuItemId) continue;
      const existing = itemMap.get(item.menuItemId) || { id: item.menuItemId, name: item.name, ordersCount: 0, revenue: 0 };
      existing.ordersCount += item.quantity;
      existing.revenue += item.totalPrice;
      itemMap.set(item.menuItemId, existing);
    }
    const popularItems = Array.from(itemMap.values())
      .sort((a, b) => b.ordersCount - a.ordersCount)
      .slice(0, 5);

    // Format ordersTrend
    const trendMap = new Map();
    for (let i = 0; i < 7; i++) {
       const d = new Date(now);
       d.setDate(d.getDate() - i);
       trendMap.set(d.toISOString().split('T')[0], { orders: 0, revenue: 0 });
    }
    for (const o of ordersLast7Days) {
       const d = o.createdAt.toISOString().split('T')[0];
       if (trendMap.has(d)) {
         const t = trendMap.get(d);
         t.orders += 1;
         if (o.paymentStatus === 'PAID') {
           t.revenue += o.total;
         }
       }
    }
    const ordersTrend = Array.from(trendMap.entries()).map(([date, data]) => ({ date, ...data })).reverse();

    // Format ordersByType
    const ordersByType = ordersByTypeRaw.map(o => ({ name: o.orderType, value: o._count.id }));

    // Format peakHours (from ordersLast7Days)
    const peakMap = new Map();
    for (const o of ordersLast7Days) {
      const h = o.createdAt.getHours();
      const hourStr = `${h.toString().padStart(2, '0')}:00`;
      peakMap.set(hourStr, (peakMap.get(hourStr) || 0) + 1);
    }
    const peakHours = Array.from(peakMap.entries())
      .map(([hour, orders]) => ({ hour, orders }))
      .sort((a, b) => parseInt(a.hour) - parseInt(b.hour));

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        newThisMonth: newUsersThisMonth,
      },
      restaurants: {
        total: totalRestaurants,
        active: activeRestaurants,
        newThisMonth: newRestaurantsThisMonth,
      },
      orders: {
        total: totalOrders,
        todayCount: todayOrders,
        todayRevenue: todayRevenue._sum.total ?? 0,
      },
      reviews: {
        total: reviewStats._count.id,
        averageRating: reviewStats._avg.rating ?? scopedRestaurant?.rating ?? 0,
      },
      recentOrders,
      popularItems,
      ordersTrend,
      ordersByType,
      peakHours
    };
  }

  // ─────────────────────────────────────────────────────────────
  // USER MANAGEMENT
  // ─────────────────────────────────────────────────────────────

  /**
   * List all users with pagination and filters
   */
  async listUsers(query: ListUsersDTO): Promise<{
    users: User[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, role, search, isActive } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.UserWhereInput = {};

    if (role) {
      where.role = role as UserRole;
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          tenantId: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          isVerified: true,
          isGoldMember: true,
          goldMembershipSource: true,
          goldMembershipActivatedAt: true,
          goldMembershipExpiresAt: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          avatarUrl: true,
          _count: {
            select: {
              orders: true,
              reviews: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users: users as unknown as User[],
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get user details
   */
  async getUserDetails(userId: string): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        addresses: true,
        _count: {
          select: {
            orders: true,
            reviews: true,
            favorites: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  /**
   * Update user status (activate/deactivate)
   */
  async updateUserStatus(userId: string, data: UpdateUserStatusDTO): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: data.isActive },
    });

    this.logInfo('User status updated', { userId, isActive: data.isActive, reason: data.reason });
    return updated;
  }

  /**
   * Update user role
   */
  async updateUserRole(userId: string, data: UpdateUserRoleDTO): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Validate restaurant ID for restaurant roles (KITCHEN_STAFF requires restaurant assignment)
    const restaurantRoles: UserRole[] = [UserRole.KITCHEN_STAFF];
    if (restaurantRoles.includes(data.role as UserRole) && !data.restaurantId) {
      throw new BadRequestError('Restaurant ID is required for kitchen staff role');
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { 
        role: data.role as UserRole,
        restaurantId: data.restaurantId || null
      },
    });

    this.logInfo('User role updated', { userId, role: data.role, restaurantId: data.restaurantId });
    return updated;
  }

  /**
   * Update Dharfar Gold membership
   */
  async updateUserGoldMembership(userId: string, data: UpdateUserGoldMembershipDTO): Promise<User> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const now = new Date();
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        isGoldMember: data.isGoldMember,
        goldMembershipSource: data.isGoldMember ? 'ADMIN' : null,
        goldMembershipActivatedAt: data.isGoldMember
          ? user.goldMembershipActivatedAt ?? now
          : null,
        goldMembershipExpiresAt: data.isGoldMember ? data.expiresAt ?? null : null,
      },
    });

    this.logInfo('Dharfar Gold membership updated', {
      userId,
      isGoldMember: data.isGoldMember,
      expiresAt: data.expiresAt,
    });
    return updated;
  }

  // ─────────────────────────────────────────────────────────────
  // RESTAURANT MANAGEMENT
  // ─────────────────────────────────────────────────────────────

  /**
   * List all restaurants (admin view)
   */
  async listRestaurantsAdmin(query: ListRestaurantsAdminDTO): Promise<{
    restaurants: Restaurant[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { page, limit, status, search } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.RestaurantWhereInput = {};

    if (status) {
      where.status = status as RestaurantStatus;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [restaurants, total] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        include: {
          _count: {
            select: {
              orders: true,
              reviews: true,
              menuItems: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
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
   * Update restaurant status
   */
  async updateRestaurantStatus(restaurantId: string, data: UpdateRestaurantStatusDTO): Promise<Restaurant> {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }

    const updated = await prisma.restaurant.update({
      where: { id: restaurantId },
      data: { status: data.status as RestaurantStatus },
    });

    this.logInfo('Restaurant status updated', { restaurantId, status: data.status, reason: data.reason });
    return updated;
  }

  // ─────────────────────────────────────────────────────────────
  // ANALYTICS
  // ─────────────────────────────────────────────────────────────

  /**
   * Get order analytics
   */
  async getOrderAnalytics(query: DateRangeDTO): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    ordersByStatus: Record<string, number>;
    ordersByDay: { date: string; count: number; revenue: number }[];
  }> {
    const { startDate, endDate, restaurantId } = query;
    
    const dateFilter: Prisma.OrderWhereInput['createdAt'] = {};
    if (startDate) dateFilter.gte = startDate;
    if (endDate) dateFilter.lte = endDate;

    const where: Prisma.OrderWhereInput = {};
    if (startDate || endDate) where.createdAt = dateFilter;
    if (restaurantId && restaurantId !== 'ALL') where.restaurantId = restaurantId;

    const [paidOrderStats, totalOrderStats, statusStats, orders] = await Promise.all([
      prisma.order.aggregate({
        where: { ...where, paymentStatus: 'PAID' },
        _sum: { total: true },
        _avg: { total: true },
      }),
      prisma.order.aggregate({
        where,
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      prisma.order.findMany({
        where,
        select: {
          createdAt: true,
          total: true,
          paymentStatus: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    // Group orders by day
    const ordersByDayMap = new Map<string, { count: number; revenue: number }>();
    for (const order of orders) {
      const date = order.createdAt.toISOString().split('T')[0];
      if (!date) continue;
      const existing = ordersByDayMap.get(date) ?? { count: 0, revenue: 0 };
      existing.count++;
      if (order.paymentStatus === 'PAID') {
        existing.revenue += order.total;
      }
      ordersByDayMap.set(date, existing);
    }

    const ordersByDay = Array.from(ordersByDayMap.entries()).map(([date, data]) => ({
      date,
      count: data.count,
      revenue: data.revenue,
    }));

    // Build status distribution
    const ordersByStatus: Record<string, number> = {};
    for (const stat of statusStats) {
      ordersByStatus[stat.status] = stat._count.id;
    }

    return {
      totalOrders: totalOrderStats._count.id,
      totalRevenue: paidOrderStats._sum.total ?? 0,
      averageOrderValue: paidOrderStats._avg.total ?? 0,
      ordersByStatus,
      ordersByDay,
    };
  }

  /**
   * Get top restaurants by revenue
   */
  async getTopRestaurants(query: DateRangeDTO): Promise<{
    id: string;
    name: string;
    orderCount: number;
    revenue: number;
    rating: number;
  }[]> {
    const { startDate, endDate } = query;
    const limit = 10;

    const dateFilter: Prisma.OrderWhereInput['createdAt'] = {};
    if (startDate) dateFilter.gte = startDate;
    if (endDate) dateFilter.lte = endDate;

    // Get restaurants with order counts and paid revenue in the period
    const restaurants = await prisma.restaurant.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        rating: true,
      },
      take: limit,
    });

    const restaurantStats = await Promise.all(
      restaurants.map(async (r) => {
        const stats = await prisma.order.aggregate({
          where: { 
            restaurantId: r.id, 
            paymentStatus: 'PAID',
            ...(startDate || endDate ? { createdAt: dateFilter } : {})
          },
          _count: { id: true },
          _sum: { total: true },
        });

        return {
          id: r.id,
          name: r.name,
          orderCount: stats._count.id,
          revenue: stats._sum.total ?? 0,
          rating: r.rating,
        };
      })
    );

    return restaurantStats.sort((a, b) => b.revenue - a.revenue);
  }

  // ─────────────────────────────────────────────────────────────
  // COUPON MANAGEMENT
  // ─────────────────────────────────────────────────────────────

  /**
   * List all coupons
   */
  async listCoupons(): Promise<Coupon[]> {
    return prisma.coupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Create a coupon
   */
  async createCoupon(data: CreateCouponDTO): Promise<Coupon> {
    // Check if code already exists for this tenant
    const existing = await prisma.coupon.findUnique({
      where: { 
        tenantId_code: {
          tenantId: data.tenantId,
          code: data.code,
        }
      },
    });

    if (existing) {
      throw new BadRequestError('Coupon code already exists for this tenant');
    }

    const couponData: Prisma.CouponUncheckedCreateInput = {
      tenantId: data.tenantId,
      code: data.code,
      title: data.title,
      type: data.type as CouponType,
      value: data.value,
      minOrderAmount: data.minOrderAmount,
      maxDiscount: data.maxDiscount ?? null,
      usageLimit: data.usageLimit ?? null,
      perUserLimit: data.perUserLimit,
      validFrom: data.validFrom,
      validUntil: data.validUntil ?? null,
      isFirstOrderOnly: data.isFirstOrderOnly,
      description: data.description ?? null,
      applicableItems: data.applicableItems.length > 0 ? data.applicableItems : Prisma.JsonNull,
      applicableCategories: buildCouponCategoryScope(data.applicableRestaurants, data.applicableCategories) ?? Prisma.JsonNull,
      isActive: true,
    };

    const coupon = await prisma.coupon.create({
      data: couponData,
    });

    this.logInfo('Coupon created', { couponId: coupon.id, code: coupon.code });
    return coupon;
  }

  /**
   * Update a coupon
   */
  async updateCoupon(couponId: string, data: UpdateCouponDTO): Promise<Coupon> {
    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
    });

    if (!coupon) {
      throw new NotFoundError('Coupon not found');
    }

    const updateData: Prisma.CouponUncheckedUpdateInput = {};
    
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.usageLimit !== undefined) updateData.usageLimit = data.usageLimit;
    if (data.validUntil !== undefined) updateData.validUntil = data.validUntil ?? null;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.applicableItems !== undefined) {
      updateData.applicableItems = data.applicableItems.length > 0 ? data.applicableItems : Prisma.JsonNull;
    }
    if (data.applicableRestaurants !== undefined || data.applicableCategories !== undefined) {
      updateData.applicableCategories =
        buildCouponCategoryScope(data.applicableRestaurants, data.applicableCategories) ?? Prisma.JsonNull;
    }

    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: updateData,
    });

    this.logInfo('Coupon updated', { couponId });
    return updated;
  }

  /**
   * Delete a coupon
   */
  async deleteCoupon(couponId: string): Promise<void> {
    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
    });

    if (!coupon) {
      throw new NotFoundError('Coupon not found');
    }

    await prisma.coupon.delete({
      where: { id: couponId },
    });

    this.logInfo('Coupon deleted', { couponId });
  }

  /**
   * Get recent activity (orders, reviews, registrations)
   */
  async getRecentActivity(limit = 20): Promise<{
    type: string;
    message: string;
    timestamp: Date;
    metadata: Record<string, any>;
  }[]> {
    const [recentOrders, recentReviews, recentUsers] = await Promise.all([
      prisma.order.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          total: true,
          createdAt: true,
          user: { select: { name: true } },
          restaurant: { select: { name: true } },
        },
      }),
      prisma.review.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          rating: true,
          createdAt: true,
          user: { select: { name: true } },
          restaurant: { select: { name: true } },
        },
      }),
      prisma.user.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          role: true,
          createdAt: true,
        },
      }),
    ]);

    const activities: {
      type: string;
      message: string;
      timestamp: Date;
      metadata: Record<string, any>;
    }[] = [];

    for (const order of recentOrders) {
      activities.push({
        type: 'order',
        message: `New order #${order.orderNumber} from ${order.user.name ?? 'Unknown'} at ${order.restaurant.name}`,
        timestamp: order.createdAt,
        metadata: { orderId: order.id, status: order.status, total: order.total },
      });
    }

    for (const review of recentReviews) {
      activities.push({
        type: 'review',
        message: `${review.user.name ?? 'User'} rated ${review.restaurant.name} ${review.rating} stars`,
        timestamp: review.createdAt,
        metadata: { reviewId: review.id, rating: review.rating },
      });
    }

    for (const user of recentUsers) {
      activities.push({
        type: 'user',
        message: `New ${user.role} registered: ${user.name ?? 'Unknown'}`,
        timestamp: user.createdAt,
        metadata: { userId: user.id, role: user.role },
      });
    }

    // Sort by timestamp desc and limit
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Export order analytics to CSV
   */
  async exportAnalyticsToCSV(query: DateRangeDTO): Promise<string> {
    const { startDate, endDate, restaurantId } = query;
    
    // Build filter
    const dateFilter: Prisma.OrderWhereInput['createdAt'] = {};
    if (startDate) dateFilter.gte = startDate;
    if (endDate) dateFilter.lte = endDate;

    const where: Prisma.OrderWhereInput = {};
    if (startDate || endDate) where.createdAt = dateFilter;
    if (restaurantId && restaurantId !== 'ALL') where.restaurantId = restaurantId;

    const orders = await prisma.order.findMany({
      where,
      include: {
        restaurant: { select: { name: true } },
        user: { select: { name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // CSV header
    const headers = ['Order #', 'Date', 'Restaurant', 'Customer', 'Phone', 'Amount', 'Type', 'Status'];
    const rows = orders.map(o => [
      o.orderNumber,
      o.createdAt.toISOString().split('T')[0],
      o.restaurant.name,
      o.user.name || 'Anonymous',
      o.user.phone,
      o.total,
      o.orderType,
      o.status
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    return csvContent;
  }

  /**
   * Get notifications for an admin user
   */
  async getNotifications(userId: string): Promise<any[]> {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return notifications.map(n => ({
      id: n.id,
      title: n.title,
      body: n.body,
      isRead: n.isRead,
      createdAt: n.createdAt,
      data: n.data
    }));
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId: string): Promise<void> {
    await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  /**
   * Create a platform notification for all admins
   */
  async notifyAdmins(data: { title: string; body: string; payload?: any }): Promise<void> {
    const admins = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      select: { id: true }
    });

    if (admins.length === 0) return;

    await prisma.notification.createMany({
      data: admins.map(admin => ({
        userId: admin.id,
        title: data.title,
        body: data.body,
        data: data.payload || {},
      }))
    });

    // Real-time broadcast
    try {
      const { getIO } = await import('../../socket.js');
      const io = getIO();
      for (const admin of admins) {
        io.to(admin.id).emit('newNotification', {
          title: data.title,
          body: data.body,
          data: data.payload
        });
      }
    } catch (err) {
      this.logWarn('Failed to broadcast admin notification via socket', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /**
   * List all system roles with their persisted metadata (descriptions/permissions)
   */
  async listRoles(tenantId = DEFAULT_TENANT_ID): Promise<any[]> {
    const counts = await prisma.user.groupBy({
      by: ['role'],
      _count: { id: true },
    });
    const countMap = Object.fromEntries(counts.map(c => [c.role, c._count.id]));

    // Fetch persisted metadata from PlatformSetting
    const setting = await prisma.platformSetting.findFirst({
      where: { tenantId, section: 'roles' }
    });
    
    const savedMeta = (setting?.data as Record<string, any>) || {};

    const ROLE_DEFAULTS: Record<string, { description: string; permissions: string[] }> = {
      SUPER_ADMIN: { description: 'Full platform access', permissions: ['*'] },
      ADMIN: { description: 'Admin panel access', permissions: ['admin.*'] },
      RESTAURANT_OWNER: { description: 'Restaurant owner/founder', permissions: ['restaurant.all'] },
      RESTAURANT_MANAGER: { description: 'Restaurant management', permissions: ['restaurant.*'] },
      KITCHEN_STAFF: { description: 'Kitchen operations', permissions: ['kitchen.*'] },
      DELIVERY_PARTNER: { description: 'Delivery operations', permissions: ['delivery.*'] },
      CUSTOMER: { description: 'Regular customer', permissions: ['order.*', 'review.*'] },
    };

    // Merge system enum values with saved metadata
    const roles = Object.values(UserRole).map(roleName => {
      const meta = savedMeta[roleName] || ROLE_DEFAULTS[roleName] || { description: 'Access role', permissions: [] };
      return {
        id: roleName,
        name: roleName.replace(/_/g, ' '),
        description: meta.description,
        permissions: meta.permissions || [],
        userCount: countMap[roleName] ?? 0,
        isSystem: true, // All enum roles are system roles
      };
    });

    return roles;
  }

  /**
   * Update metadata for a specific role
   */
  async updateRoleMetadata(roleId: string, data: UpdateRoleDTO, tenantId = DEFAULT_TENANT_ID): Promise<void> {
    const setting = await prisma.platformSetting.findFirst({
      where: { tenantId, section: 'roles' }
    });

    const currentData = (setting?.data as Record<string, any>) || {};
    
    // Update mapping for this specific role
    currentData[roleId] = {
      ...currentData[roleId],
      description: data.description,
      permissions: data.permissions
    };

    if (setting) {
      await prisma.platformSetting.update({
        where: { id: setting.id },
        data: { data: currentData }
      });
    } else {
      await prisma.platformSetting.create({
        data: {
          tenantId,
          section: 'roles',
          data: currentData
        }
      });
    }
  }
}

export const adminService = new AdminService();
