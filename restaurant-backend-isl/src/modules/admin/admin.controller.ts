import type { Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { adminService } from './admin.service.js';
import {
  listUsersSchema,
  updateUserStatusSchema,
  updateUserRoleSchema,
  updateUserGoldMembershipSchema,
  listRestaurantsAdminSchema,
  updateRestaurantStatusSchema,
  dateRangeSchema,
  createCouponSchema,
  updateCouponSchema,
  updateRoleSchema,
} from './admin.dto.js';
import {
  UnauthorizedError,
  BadRequestError,
  NotFoundError,
} from '../../shared/errors/app-errors.js';
import type { Request as ExpressRequest } from 'express';
import { getTenantIdFromRequest } from '../../config/tenant.resolver.js';
import { prisma } from '../../config/database.js';
import { envConfig } from '../../config/env.js';
import { emitOrderEvent } from '../../shared/realtime/order-events.js';
import { autoAssignDeliveryPartner } from '../../shared/utils/delivery-assignment.js';
import { deliveryEarningForOrder, settleDeliveredOrdersForTenant } from '../../shared/utils/order-settlement.js';

/**
 * Admin request with authenticated admin user
 */
interface AdminRequest extends ExpressRequest {
  user?: {
    id: string;
    email: string;
    role: string;
    tenantId?: string;
    restaurantId?: string | null;
  };
}

const PLATFORM_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'ADMIN']);
const OUTLET_ROLES = new Set(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF']);
const DELIVERY_COMPLIANCE_DOCUMENTS = [
  'AADHAAR',
  'PAN',
  'DRIVING_LICENSE',
  'VEHICLE_RC',
  'VEHICLE_INSURANCE',
  'PUC',
  'BANK_UPI',
  'PROFILE_PHOTO',
  'ADDRESS_PROOF',
  'EMERGENCY_CONTACT',
  'FOOD_HANDLING',
  'APP_CONSENT',
] as const;

function isPlatformAdmin(req: AdminRequest): boolean {
  return Boolean(req.user && PLATFORM_ADMIN_ROLES.has(req.user.role));
}

function requireOutletAccess(req: AdminRequest, restaurantId?: string | null): void {
  if (isPlatformAdmin(req)) return;
  if (!req.user?.restaurantId || !restaurantId || req.user.restaurantId !== restaurantId) {
    throw new UnauthorizedError('You do not have access to this outlet');
  }
}

function getScopedRestaurantId(req: AdminRequest, requestedRestaurantId?: string): string | undefined {
  if (isPlatformAdmin(req)) {
    return requestedRestaurantId && requestedRestaurantId !== 'ALL' ? requestedRestaurantId : undefined;
  }
  if (!req.user?.restaurantId) {
    throw new UnauthorizedError('This account is not linked to a restaurant');
  }
  return req.user.restaurantId;
}

async function syncDeliverymanApproval(tenantId: string, deliverymanId: string): Promise<void> {
  const [documents, vehicle] = await Promise.all([
    (prisma as any).kycDocument.findMany({
      where: { tenantId, ownerType: 'DELIVERYMAN', ownerId: deliverymanId },
      select: { documentType: true, status: true },
    }),
    (prisma as any).deliveryVehicle.findFirst({
      where: { tenantId, deliverymanId },
      select: { id: true, vehicleType: true },
    }),
  ]);

  const hasRejected = documents.some((document: any) => document.status === 'REJECTED');
  const verifiedTypes = new Set(
    documents
      .filter((document: any) => document.status === 'VERIFIED')
      .map((document: any) => String(document.documentType)),
  );
  const hasAllDocuments = DELIVERY_COMPLIANCE_DOCUMENTS.every((type) => verifiedTypes.has(type));
  const approved = Boolean(vehicle?.vehicleType) && hasAllDocuments && !hasRejected;

  await prisma.user.update({
    where: { id: deliverymanId },
    data: { isActive: approved, isVerified: approved },
  });

  if (approved) {
    await (prisma as any).deliveryVehicle.updateMany({
      where: { tenantId, deliverymanId },
      data: { isActive: true },
    });
  }
}

interface ReportRequestPayload {
  type: string;
  startDate?: string | Date;
  endDate?: string | Date;
  restaurantId?: string;
  city?: string;
}

interface ReportSummary {
  totalOrders: number;
  paidOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  activeOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  totalCustomers: number;
  totalCustomerAccounts: number;
  activeRestaurants: number;
  refundedOrders: number;
}

interface ReportTrendPoint {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
  customers: number;
}

interface ReportStatusPoint {
  status: string;
  count: number;
  revenue: number;
}

interface ReportTopItem {
  name: string;
  quantity: number;
  orders: number;
  revenue: number;
}

interface ReportTopRestaurant {
  id: string;
  name: string;
  orders: number;
  revenue: number;
  avgOrderValue: number;
}

interface ReportPaymentMethodPoint {
  method: string;
  orders: number;
  revenue: number;
}

interface ReportCustomerInsights {
  newCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
}

interface ReportInsight {
  title: string;
  description: string;
  tone: 'positive' | 'neutral' | 'warning';
}

interface DetailedReportData {
  type: string;
  reportName: string;
  generatedAt: string;
  filters: {
    startDate: string | null;
    endDate: string | null;
    restaurantId: string | null;
    restaurantName: string | null;
    city: string | null;
  };
  summary: ReportSummary;
  dailyPerformance: ReportTrendPoint[];
  ordersByStatus: ReportStatusPoint[];
  topItems: ReportTopItem[];
  topRestaurants: ReportTopRestaurant[];
  paymentMethods: ReportPaymentMethodPoint[];
  customerInsights: ReportCustomerInsights;
  highlights: string[];
  insights: ReportInsight[];
}

const REPORT_NAMES: Record<string, string> = {
  revenue: 'Revenue Report',
  orders: 'Orders Report',
  customers: 'Customer Report',
  'menu-performance': 'Menu Performance Report',
  delivery: 'Delivery Report',
  staff: 'Staff Performance Report',
  refunds: 'Refunds Report',
};

const FINAL_ORDER_STATUSES = new Set(['DELIVERED', 'CANCELLED', 'REFUNDED']);
const ACTIVE_DELIVERY_STATUSES = ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] as const;

type DeliveryPartnerOrderRef = {
  deliveryPartnerId?: string | null;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
};

async function resolveDeliveryPartnerNames(
  tenantId: string,
  orders: DeliveryPartnerOrderRef[]
): Promise<Map<string, string>> {
  const ids = [
    ...new Set(orders.map(order => order.deliveryPartnerId).filter((id): id is string => Boolean(id))),
  ];
  const phones = [
    ...new Set(orders.map(order => order.deliveryPartnerPhone).filter((phone): phone is string => Boolean(phone))),
  ];
  const [users, applications] = await Promise.all([
    ids.length || phones.length
      ? prisma.user.findMany({
          where: {
            tenantId,
            role: 'DELIVERY_PARTNER',
            OR: [
              ...(ids.length ? [{ id: { in: ids } }] : []),
              ...(phones.length ? [{ phone: { in: phones } }] : []),
            ],
          },
          select: { id: true, name: true, phone: true },
        })
      : [],
    phones.length
      ? (prisma as any).partnerApplication.findMany({
          where: { tenantId, type: 'DELIVERYMAN', phone: { in: phones } },
          orderBy: { createdAt: 'desc' },
          select: { phone: true, applicantName: true },
        })
      : [],
  ]);
  const names = new Map<string, string>();
  for (const user of users) {
    const phone = String(user.phone || '').trim();
    const name = String(user.name || '').trim();
    if (!name || name === phone) continue;
    if (user.id) names.set(user.id, name);
    if (phone) names.set(phone, name);
  }
  for (const application of applications) {
    const phone = String(application.phone || '').trim();
    const name = String(application.applicantName || '').trim();
    if (phone && name && !names.has(phone)) names.set(phone, name);
  }
  return names;
}

function deliveryPartnerDisplayName(
  order: DeliveryPartnerOrderRef,
  names: Map<string, string>
): string | null {
  const phone = String(order.deliveryPartnerPhone || '').trim();
  const savedName = String(order.deliveryPartnerName || '').trim();
  if (savedName && savedName !== phone) return savedName;
  return (order.deliveryPartnerId ? names.get(order.deliveryPartnerId) : null) || names.get(phone) || null;
}

function resolveReportName(type: string): string {
  return REPORT_NAMES[type] ?? `${type.replace(/-/g, ' ')} Report`;
}

function parseReportDate(value?: string | Date, endOfDay = false): Date | undefined {
  if (!value) return undefined;
  let parsed: Date;
  if (value instanceof Date) {
    parsed = new Date(value);
  } else {
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    parsed = dateOnlyMatch
      ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
      : new Date(value);
  }
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError('Invalid report date');
  }
  if (endOfDay) {
    parsed.setHours(23, 59, 59, 999);
  } else {
    parsed.setHours(0, 0, 0, 0);
  }
  return parsed;
}

function formatDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCurrency(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-IN')}`;
}

function dateRangeForPeriod(period: string): { startDate: string; endDate: string } {
  const daysByPeriod: Record<string, number> = {
    '1d': 1,
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };
  const days = daysByPeriod[period] ?? 7;
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  return {
    startDate: formatDateOnly(start),
    endDate: formatDateOnly(end),
  };
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function buildCsv(rows: Array<Array<string | number>>): string {
  return rows.map(row => row.map(escapeCsvCell).join(',')).join('\n');
}

function escapePdfText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(value: string, maxChars = 88): string[] {
  if (value.length <= maxChars) return [value];

  const words = value.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function buildPdf(report: DetailedReportData): Buffer {
  const lines: string[] = [
    report.reportName,
    `Generated: ${new Date(report.generatedAt).toLocaleString('en-IN')}`,
    `Date Range: ${report.filters.startDate ?? 'All time'} to ${report.filters.endDate ?? 'Today'}`,
    `Restaurant: ${report.filters.restaurantName ?? 'All Restaurants'}`,
    '',
    'Summary',
    `Total Orders: ${report.summary.totalOrders}`,
    `Paid Orders: ${report.summary.paidOrders}`,
    `Completed Orders: ${report.summary.completedOrders}`,
    `Cancelled Orders: ${report.summary.cancelledOrders}`,
    `Active Orders: ${report.summary.activeOrders}`,
    `Revenue: ${formatCurrency(report.summary.totalRevenue)}`,
    `Average Order Value: ${formatCurrency(report.summary.avgOrderValue)}`,
    `Active Customers: ${report.summary.totalCustomers}`,
    `Customer Accounts: ${report.summary.totalCustomerAccounts}`,
    `Active Restaurants: ${report.summary.activeRestaurants}`,
    '',
    'Highlights',
    ...report.highlights.map(item => `- ${item}`),
    '',
    'Status Breakdown',
    ...report.ordersByStatus.map(
      item => `${item.status}: ${item.count} orders, ${formatCurrency(item.revenue)}`
    ),
    '',
    'Top Items',
    ...report.topItems
      .slice(0, 5)
      .map(
        item =>
          `${item.name}: ${item.quantity} qty, ${item.orders} orders, ${formatCurrency(item.revenue)}`
      ),
    '',
    'Top Restaurants',
    ...report.topRestaurants
      .slice(0, 5)
      .map(item => `${item.name}: ${item.orders} orders, ${formatCurrency(item.revenue)}`),
    '',
    'Payment Methods',
    ...report.paymentMethods.map(
      item => `${item.method}: ${item.orders} orders, ${formatCurrency(item.revenue)}`
    ),
    '',
    'Insights',
    ...report.insights.map(item => `${item.title}: ${item.description}`),
  ].flatMap(line => wrapText(line));

  const pageSize = 44;
  const pages = Array.from(
    { length: Math.max(1, Math.ceil(lines.length / pageSize)) },
    (_, index) => lines.slice(index * pageSize, (index + 1) * pageSize)
  );

  const objects: string[] = [];
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pages.map((_, index) => `${4 + index * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  pages.forEach((pageLines, index) => {
    const pageObjectId = 4 + index * 2;
    const contentObjectId = 5 + index * 2;
    const commands: string[] = ['BT', '/F1 11 Tf', '50 790 Td', '14 TL'];
    pageLines.forEach((line, lineIndex) => {
      if (lineIndex === 0) {
        commands.push('/F1 15 Tf');
        commands.push(`(${escapePdfText(line)}) Tj`);
        commands.push('/F1 11 Tf');
      } else {
        commands.push(`(${escapePdfText(line)}) Tj`);
      }
      if (lineIndex < pageLines.length - 1) {
        commands.push('T*');
      }
    });
    commands.push('ET');

    const stream = commands.join('\n');
    objects[pageObjectId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`;
    objects[contentObjectId] =
      `<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let index = 1; index < objects.length; index += 1) {
    const object = objects[index];
    if (!object) continue;
    offsets[index] = Buffer.byteLength(pdf, 'utf8');
    pdf += `${index} 0 obj\n${object}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let index = 1; index < objects.length; index += 1) {
    pdf += `${String(offsets[index] ?? 0).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

function buildReportCsv(report: DetailedReportData): string {
  const rows: Array<Array<string | number>> = [
    [report.reportName],
    ['Generated At', report.generatedAt],
    ['Start Date', report.filters.startDate ?? 'All time'],
    ['End Date', report.filters.endDate ?? 'Today'],
    ['Restaurant', report.filters.restaurantName ?? 'All Restaurants'],
    [],
    ['Summary'],
    ['Metric', 'Value'],
    ['Total Orders', report.summary.totalOrders],
    ['Paid Orders', report.summary.paidOrders],
    ['Completed Orders', report.summary.completedOrders],
    ['Cancelled Orders', report.summary.cancelledOrders],
    ['Active Orders', report.summary.activeOrders],
    ['Revenue', report.summary.totalRevenue],
    ['Average Order Value', report.summary.avgOrderValue],
    ['Active Customers', report.summary.totalCustomers],
    ['Customer Accounts', report.summary.totalCustomerAccounts],
    ['Active Restaurants', report.summary.activeRestaurants],
    ['Refunded Orders', report.summary.refundedOrders],
    [],
    ['Daily Performance'],
    ['Date', 'Orders', 'Revenue', 'Average Order Value', 'Customers'],
    ...report.dailyPerformance.map(item => [
      item.date,
      item.orders,
      item.revenue,
      item.averageOrderValue,
      item.customers,
    ]),
    [],
    ['Status Breakdown'],
    ['Status', 'Orders', 'Revenue'],
    ...report.ordersByStatus.map(item => [item.status, item.count, item.revenue]),
    [],
    ['Top Items'],
    ['Item', 'Quantity', 'Orders', 'Revenue'],
    ...report.topItems.map(item => [item.name, item.quantity, item.orders, item.revenue]),
    [],
    ['Top Restaurants'],
    ['Restaurant', 'Orders', 'Revenue', 'Average Order Value'],
    ...report.topRestaurants.map(item => [
      item.name,
      item.orders,
      item.revenue,
      item.avgOrderValue,
    ]),
    [],
    ['Payment Methods'],
    ['Method', 'Orders', 'Revenue'],
    ...report.paymentMethods.map(item => [item.method, item.orders, item.revenue]),
    [],
    ['Highlights'],
    ...report.highlights.map(item => [item]),
    [],
    ['Insights'],
    ['Title', 'Description', 'Tone'],
    ...report.insights.map(item => [item.title, item.description, item.tone]),
  ];

  return buildCsv(rows);
}

async function buildDetailedReport(
  prismaClient: Awaited<typeof import('../../config/database.js')>['prisma'],
  payload: ReportRequestPayload
): Promise<DetailedReportData> {
  const startDate = parseReportDate(payload.startDate);
  const endDate = parseReportDate(payload.endDate, true);
  const restaurantId =
    payload.restaurantId && payload.restaurantId !== 'ALL' ? payload.restaurantId : undefined;
  const city = payload.city && payload.city !== 'ALL' ? payload.city.trim() : undefined;

  const where: Prisma.OrderWhereInput = {};
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = startDate;
    if (endDate) where.createdAt.lte = endDate;
  }
  if (restaurantId) {
    where.restaurantId = restaurantId;
  }
  if (city) {
    where.restaurant = { city: { equals: city, mode: 'insensitive' } };
  }

  const [orders, activeRestaurants, totalCustomerAccounts, restaurant] = await Promise.all([
    prismaClient.order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        total: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        userId: true,
        restaurant: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          select: {
            name: true,
            quantity: true,
            totalPrice: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    restaurantId
      ? prismaClient.restaurant.count({ where: { id: restaurantId, status: 'ACTIVE' } })
      : prismaClient.restaurant.count({
          where: {
            status: 'ACTIVE',
            ...(city ? { city: { equals: city, mode: 'insensitive' } } : {}),
          },
        }),
    prismaClient.user.count({ where: { role: 'CUSTOMER' } }),
    restaurantId
      ? prismaClient.restaurant.findUnique({
          where: { id: restaurantId },
          select: { name: true },
        })
      : Promise.resolve(null),
  ]);

  const customerIds = new Set<string>();
  const statusMap = new Map<string, ReportStatusPoint>();
  const dayMap = new Map<
    string,
    { orders: number; revenue: number; customerIds: Set<string>; paidOrders: number }
  >();
  const itemMap = new Map<string, ReportTopItem>();
  const restaurantMap = new Map<string, ReportTopRestaurant>();
  const paymentMap = new Map<string, ReportPaymentMethodPoint>();
  const customerOrderCounts = new Map<string, number>();

  let totalRevenue = 0;
  let paidOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let refundedOrders = 0;
  let activeOrders = 0;

  for (const order of orders) {
    customerIds.add(order.userId);
    customerOrderCounts.set(order.userId, (customerOrderCounts.get(order.userId) ?? 0) + 1);

    if (order.paymentStatus === 'PAID') {
      totalRevenue += order.total;
      paidOrders += 1;
    }
    if (order.paymentStatus === 'REFUNDED' || order.status === 'REFUNDED') {
      refundedOrders += 1;
    }
    if (order.status === 'DELIVERED') {
      completedOrders += 1;
    }
    if (order.status === 'CANCELLED') {
      cancelledOrders += 1;
    }
    if (!FINAL_ORDER_STATUSES.has(order.status)) {
      activeOrders += 1;
    }

    const statusEntry = statusMap.get(order.status) ?? {
      status: order.status,
      count: 0,
      revenue: 0,
    };
    statusEntry.count += 1;
    if (order.paymentStatus === 'PAID') {
      statusEntry.revenue += order.total;
    }
    statusMap.set(order.status, statusEntry);

    const dayKey = formatDateOnly(order.createdAt);
    const dayEntry = dayMap.get(dayKey) ?? {
      orders: 0,
      revenue: 0,
      customerIds: new Set<string>(),
      paidOrders: 0,
    };
    dayEntry.orders += 1;
    dayEntry.customerIds.add(order.userId);
    if (order.paymentStatus === 'PAID') {
      dayEntry.revenue += order.total;
      dayEntry.paidOrders += 1;
    }
    dayMap.set(dayKey, dayEntry);

    for (const item of order.items) {
      const itemEntry = itemMap.get(item.name) ?? {
        name: item.name,
        quantity: 0,
        orders: 0,
        revenue: 0,
      };
      itemEntry.quantity += item.quantity;
      itemEntry.orders += 1;
      itemEntry.revenue += item.totalPrice;
      itemMap.set(item.name, itemEntry);
    }

    const restaurantEntry = restaurantMap.get(order.restaurant.id) ?? {
      id: order.restaurant.id,
      name: order.restaurant.name,
      orders: 0,
      revenue: 0,
      avgOrderValue: 0,
    };
    restaurantEntry.orders += 1;
    if (order.paymentStatus === 'PAID') {
      restaurantEntry.revenue += order.total;
    }
    restaurantMap.set(order.restaurant.id, restaurantEntry);

    const paymentMethod = order.paymentMethod ?? 'UNSPECIFIED';
    const paymentEntry = paymentMap.get(paymentMethod) ?? {
      method: paymentMethod,
      orders: 0,
      revenue: 0,
    };
    paymentEntry.orders += 1;
    if (order.paymentStatus === 'PAID') {
      paymentEntry.revenue += order.total;
    }
    paymentMap.set(paymentMethod, paymentEntry);
  }

  const totalOrders = orders.length;
  const avgOrderValue = paidOrders > 0 ? totalRevenue / paidOrders : 0;
  const repeatCustomers = Array.from(customerOrderCounts.values()).filter(
    count => count > 1
  ).length;
  const repeatRate = customerIds.size > 0 ? (repeatCustomers / customerIds.size) * 100 : 0;

  const newCustomers = await prismaClient.user.count({
    where: {
      role: 'CUSTOMER',
      ...(startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    },
  });

  const dailyPerformance = Array.from(dayMap.entries())
    .map(([date, value]) => ({
      date,
      orders: value.orders,
      revenue: value.revenue,
      averageOrderValue: value.paidOrders > 0 ? value.revenue / value.paidOrders : 0,
      customers: value.customerIds.size,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const ordersByStatus = Array.from(statusMap.values()).sort((a, b) => b.count - a.count);
  const topItems = Array.from(itemMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
  const topRestaurants = Array.from(restaurantMap.values())
    .map(entry => ({
      ...entry,
      avgOrderValue: entry.orders > 0 ? entry.revenue / entry.orders : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
  const paymentMethods = Array.from(paymentMap.values()).sort((a, b) => b.revenue - a.revenue);

  const bestDay = [...dailyPerformance].sort(
    (a, b) => b.revenue - a.revenue || b.orders - a.orders
  )[0];
  const topItem = topItems[0];
  const topRestaurant = topRestaurants[0];
  const completionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;
  const cancellationRate = totalOrders > 0 ? (cancelledOrders / totalOrders) * 100 : 0;

  const highlights = [
    bestDay
      ? `Peak day was ${bestDay.date} with ${bestDay.orders} orders and ${formatCurrency(bestDay.revenue)} in revenue.`
      : 'No order activity was recorded in the selected date range.',
    topItem
      ? `${topItem.name} led menu performance with ${topItem.quantity} units sold across ${topItem.orders} orders.`
      : 'No menu items were sold in the selected date range.',
    topRestaurant
      ? `${topRestaurant.name} contributed the highest revenue at ${formatCurrency(topRestaurant.revenue)}.`
      : 'No outlet-level revenue leader is available for this selection.',
  ];

  const insights: ReportInsight[] = [
    {
      title: 'Order Completion',
      description: `${completionRate.toFixed(1)}% of orders reached completion, while ${cancellationRate.toFixed(1)}% were cancelled.`,
      tone: completionRate >= 60 ? 'positive' : cancellationRate >= 30 ? 'warning' : 'neutral',
    },
    {
      title: 'Customer Retention',
      description: `${repeatCustomers} repeat customers placed orders in this window, giving a repeat rate of ${repeatRate.toFixed(1)}%.`,
      tone: repeatRate >= 30 ? 'positive' : repeatRate >= 15 ? 'neutral' : 'warning',
    },
    {
      title: 'Revenue Concentration',
      description: topRestaurant
        ? `${topRestaurant.name} generated ${formatCurrency(topRestaurant.revenue)} with an average order value of ${formatCurrency(topRestaurant.avgOrderValue)}.`
        : 'Revenue concentration insight is unavailable because there are no qualifying orders.',
      tone: topRestaurant ? 'neutral' : 'warning',
    },
  ];

  return {
    type: payload.type,
    reportName: resolveReportName(payload.type),
    generatedAt: new Date().toISOString(),
    filters: {
      startDate: startDate ? formatDateOnly(startDate) : null,
      endDate: endDate ? formatDateOnly(endDate) : null,
      restaurantId: restaurantId ?? null,
      restaurantName: restaurant?.name ?? null,
      city: city ?? null,
    },
    summary: {
      totalOrders,
      paidOrders,
      completedOrders,
      cancelledOrders,
      activeOrders,
      totalRevenue,
      avgOrderValue,
      totalCustomers: customerIds.size,
      totalCustomerAccounts,
      activeRestaurants,
      refundedOrders,
    },
    dailyPerformance,
    ordersByStatus,
    topItems,
    topRestaurants,
    paymentMethods,
    customerInsights: {
      newCustomers,
      repeatCustomers,
      repeatRate,
    },
    highlights,
    insights,
  };
}

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────

/**
 * Get dashboard stats
 * GET /api/admin/dashboard
 */
export async function getDashboard(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const { restaurantId } = req.query as { restaurantId?: string };
    const stats = await adminService.getDashboardStats(getScopedRestaurantId(req, restaurantId));

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get summary report for admin/restaurant panels
 * GET /api/admin/reports
 */
export async function getReportSummary(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const period = typeof req.query['period'] === 'string' ? req.query['period'] : '7d';
    const restaurantIdQuery =
      typeof req.query['restaurantId'] === 'string' ? req.query['restaurantId'] : undefined;
    const cityQuery = typeof req.query['city'] === 'string' ? req.query['city'] : undefined;
    const restaurantId = getScopedRestaurantId(req, restaurantIdQuery);
    const range = dateRangeForPeriod(period);
    const report = await buildDetailedReport(prisma, {
      type: 'revenue',
      ...range,
      ...(restaurantId ? { restaurantId } : {}),
      ...(cityQuery && cityQuery !== 'ALL' ? { city: cityQuery } : {}),
    });

    const reviewStats = await prisma.review.aggregate({
      where: {
        isVisible: true,
        ...(restaurantId ? { restaurantId } : {}),
        ...(!restaurantId && cityQuery && cityQuery !== 'ALL'
          ? { restaurant: { city: { equals: cityQuery, mode: 'insensitive' } } }
          : {}),
      },
      _avg: { rating: true },
    });

    res.json({
      success: true,
      data: {
        totalOrders: report.summary.totalOrders,
        totalRevenue: report.summary.totalRevenue,
        totalCustomers: report.summary.totalCustomers,
        avgOrderValue: report.summary.avgOrderValue,
        avgRating: reviewStats._avg.rating ?? 0,
        ordersByDay: report.dailyPerformance.map(point => ({
          date: point.date,
          orders: point.orders,
          revenue: point.revenue,
        })),
        topItems: report.topItems.map(item => ({
          name: item.name,
          quantity: item.quantity,
          revenue: item.revenue,
        })),
        ordersByStatus: Object.fromEntries(
          report.ordersByStatus.map(item => [item.status, item.count])
        ),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get recent activity
 * GET /api/admin/activity
 */
export async function getRecentActivity(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const limit = parseInt(req.query['limit'] as string) || 20;
    const activity = await adminService.getRecentActivity(Math.min(limit, 50));

    res.json({
      success: true,
      data: activity,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get admin notifications
 * GET /api/admin/notifications
 */
export async function getNotifications(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const notifications = await adminService.getNotifications(req.user.id);

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark notification as read
 * PUT /api/admin/notifications/:id/read
 */
export async function markNotificationAsRead(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const idParam = req.params['id'];
    const id = Array.isArray(idParam) ? idParam[0] : idParam;
    if (!id) throw new BadRequestError('Notification ID is required');

    await adminService.markNotificationAsRead(id);

    res.json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// USER MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * List users
 * GET /api/admin/users
 */
export async function listUsers(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const queryResult = listUsersSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const result = await adminService.listUsers(queryResult.data);

    res.json({
      success: true,
      data: result.users,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get user details
 * GET /api/admin/users/:id
 */
export async function getUserDetails(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const userId = req.params['id'] as string;
    const user = await adminService.getUserDetails(userId);

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update user details
 * PUT /api/admin/users/:id
 */
export async function updateUserDetails(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const userId = req.params['id'] as string;
    const body = req.body as Record<string, unknown>;
    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundError('User not found');

    if (existing.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedError('Only a super admin can edit a super admin user');
    }

    const requestedRole = typeof body['role'] === 'string' ? body['role'] : existing.role;
    if (req.user.role !== 'SUPER_ADMIN' && PLATFORM_ADMIN_ROLES.has(requestedRole)) {
      throw new UnauthorizedError('Only a super admin can assign platform admin roles');
    }

    const updateData: Record<string, unknown> = {};
    if (typeof body['name'] === 'string') updateData['name'] = body['name'].trim() || null;
    if (typeof body['phone'] === 'string') updateData['phone'] = body['phone'].trim();
    if (typeof body['email'] === 'string')
      updateData['email'] = body['email'].trim() ? body['email'].trim().toLowerCase() : null;
    if (typeof body['role'] === 'string') updateData['role'] = requestedRole;

    const restaurantId =
      typeof body['restaurantId'] === 'string' && body['restaurantId']
        ? body['restaurantId']
        : existing.restaurantId;
    if (OUTLET_ROLES.has(requestedRole) && !restaurantId) {
      throw new BadRequestError('Restaurant ID is required for outlet users');
    }
    if (OUTLET_ROLES.has(requestedRole)) updateData['restaurantId'] = restaurantId;
    if (!OUTLET_ROLES.has(requestedRole)) updateData['restaurantId'] = null;

    const user = await prisma.user.update({ where: { id: userId }, data: updateData as any });
    res.json({ success: true, message: 'User updated', data: user });
  } catch (error) {
    next(error);
  }
}

/**
 * Update user status
 * PATCH /api/admin/users/:id/status
 */
export async function updateUserStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const userId = req.params['id'] as string;
    const bodyResult = updateUserStatusSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid request data');
    }

    const user = await adminService.updateUserStatus(userId, bodyResult.data);

    res.json({
      success: true,
      message: `User ${bodyResult.data.isActive ? 'activated' : 'deactivated'}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update user role
 * PATCH /api/admin/users/:id/role
 */
export async function updateUserRole(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const userId = req.params['id'] as string;
    const bodyResult = updateUserRoleSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid request data');
    }

    const user = await adminService.updateUserRole(userId, bodyResult.data);

    res.json({
      success: true,
      message: 'User role updated',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update Dharfar Gold membership
 * PATCH /api/admin/users/:id/gold
 */
export async function updateUserGoldMembership(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    if (req.user.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedError('Only Super Admin can manage Food4Campus Gold subscriptions');
    }

    const userId = req.params['id'] as string;
    const bodyResult = updateUserGoldMembershipSchema.safeParse(req.body);
    if (!bodyResult.success) throw new BadRequestError('Invalid request data');

    const user = await adminService.updateUserGoldMembership(userId, bodyResult.data);
    res.json({
      success: true,
      message: `Food4Campus Gold ${bodyResult.data.isGoldMember ? 'activated' : 'removed'}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// RESTAURANT MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * List restaurants (admin)
 * GET /api/admin/restaurants
 */
export async function listRestaurants(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const queryResult = listRestaurantsAdminSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const result = await adminService.listRestaurantsAdmin(queryResult.data);
    const restaurants = isPlatformAdmin(req)
      ? result.restaurants
      : result.restaurants.filter(restaurant => restaurant.id === req.user?.restaurantId);

    res.json({
      success: true,
      data: restaurants,
      meta: isPlatformAdmin(req)
        ? result.meta
        : { page: 1, limit: restaurants.length, total: restaurants.length, totalPages: 1 },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update restaurant status
 * PATCH /api/admin/restaurants/:id/status
 */
export async function updateRestaurantStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = req.params['id'] as string;
    const bodyResult = updateRestaurantStatusSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid request data');
    }

    const restaurant = await adminService.updateRestaurantStatus(restaurantId, bodyResult.data);

    res.json({
      success: true,
      message: 'Restaurant status updated',
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
}

function restaurantUpdateData(body: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (typeof body['name'] === 'string') data['name'] = body['name'].trim();
  if (typeof body['description'] === 'string') data['description'] = body['description'];
  if (typeof body['phone'] === 'string') data['phone'] = body['phone'].trim();
  if (typeof body['email'] === 'string') data['email'] = body['email'].trim() || null;
  if (typeof body['address'] === 'string') data['addressLine1'] = body['address'];
  if (typeof body['addressLine1'] === 'string') data['addressLine1'] = body['addressLine1'];
  if (typeof body['city'] === 'string') data['city'] = body['city'];
  if (typeof body['state'] === 'string') data['state'] = body['state'];
  if (typeof body['pincode'] === 'string') data['pincode'] = body['pincode'];
  if (body['latitude'] !== undefined && body['latitude'] !== '')
    data['latitude'] = Number(body['latitude']);
  if (body['longitude'] !== undefined && body['longitude'] !== '')
    data['longitude'] = Number(body['longitude']);
  if (typeof body['cuisineType'] === 'string')
    data['cuisineTypes'] = body['cuisineType']
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  if (Array.isArray(body['cuisineTypes'])) data['cuisineTypes'] = body['cuisineTypes'];
  if (typeof body['openingTime'] === 'string') data['openingTime'] = body['openingTime'];
  if (typeof body['closingTime'] === 'string') data['closingTime'] = body['closingTime'];
  if (body['prepTime'] !== undefined) data['prepTimeMinutes'] = Number(body['prepTime']);
  if (body['prepTimeMinutes'] !== undefined)
    data['prepTimeMinutes'] = Number(body['prepTimeMinutes']);
  if (body['minOrderValue'] !== undefined) data['minOrderAmount'] = Number(body['minOrderValue']);
  if (body['minOrderAmount'] !== undefined) data['minOrderAmount'] = Number(body['minOrderAmount']);
  if (body['deliveryRadius'] !== undefined) data['deliveryRadius'] = Number(body['deliveryRadius']);
  if (body['deliveryFee'] !== undefined) data['deliveryFee'] = Number(body['deliveryFee']);
  if (typeof body['logoUrl'] === 'string') data['logoUrl'] = body['logoUrl'] || null;
  if (typeof body['imageUrl'] === 'string') data['logoUrl'] = body['imageUrl'] || null;
  if (typeof body['coverImageUrl'] === 'string')
    data['coverImageUrl'] = body['coverImageUrl'] || null;
  if (typeof body['bannerUrl'] === 'string') data['coverImageUrl'] = body['bannerUrl'] || null;
  return data;
}

/**
 * Update restaurant details
 * PUT /api/admin/restaurants/:id
 */
export async function updateRestaurantDetails(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const restaurantId = req.params['id'] as string;
    await assertRestaurantAccess(req, restaurantId);
    const data = restaurantUpdateData(req.body as Record<string, unknown>);
    if (Object.keys(data).length === 0) throw new BadRequestError('No restaurant fields provided');
    const restaurant = await prisma.restaurant.update({
      where: { id: restaurantId },
      data: data as any,
    });
    res.json({ success: true, message: 'Restaurant updated', data: restaurant });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────────────────────────

/**
 * Get order analytics
 * GET /api/admin/analytics/orders
 */
export async function getOrderAnalytics(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const queryResult = dateRangeSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const analytics = await adminService.getOrderAnalytics(queryResult.data);

    res.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Export analytics
 * GET /api/admin/analytics/export
 */
export async function exportAnalytics(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const queryResult = dateRangeSchema.safeParse(req.query);
    if (!queryResult.success) throw new BadRequestError('Invalid query parameters');

    const csv = await adminService.exportAnalyticsToCSV(queryResult.data);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=food4campus-analytics-${new Date().toISOString().split('T')[0]}.csv`
    );
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}

/**
 * Get top restaurants
 * GET /api/admin/analytics/top-restaurants
 */
export async function getTopRestaurants(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const queryResult = dateRangeSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const restaurants = await adminService.getTopRestaurants(queryResult.data);

    res.json({
      success: true,
      data: restaurants,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// COUPON MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * List coupons
 * GET /api/admin/coupons
 */
export async function listCoupons(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const coupons = await adminService.listCoupons();

    res.json({
      success: true,
      data: coupons,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create coupon
 * POST /api/admin/coupons
 */
export async function createCoupon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const bodyResult = createCouponSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid coupon data');
    }

    const coupon = await adminService.createCoupon(bodyResult.data);

    res.status(201).json({
      success: true,
      message: 'Coupon created',
      data: coupon,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update coupon
 * PATCH /api/admin/coupons/:id
 */
export async function updateCoupon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const couponId = req.params['id'] as string;
    const bodyResult = updateCouponSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid coupon data');
    }

    const coupon = await adminService.updateCoupon(couponId, bodyResult.data);

    res.json({
      success: true,
      message: 'Coupon updated',
      data: coupon,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete coupon
 * DELETE /api/admin/coupons/:id
 */
export async function deleteCoupon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const couponId = req.params['id'] as string;
    await adminService.deleteCoupon(couponId);

    res.json({
      success: true,
      message: 'Coupon deleted',
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ORDERS (ADMIN VIEW)
// ─────────────────────────────────────────────────────────────

/**
 * List all orders (admin view)
 * GET /api/admin/orders
 */
export async function listAdminOrders(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 20;
    const status = req.query['status'] as string | undefined;
    const search = req.query['search'] as string | undefined;
    const skip = (page - 1) * limit;

    const tenantId = getTenantIdFromRequest(req);
    const where: Record<string, unknown> = { tenantId };
    const scopedRestaurantId = getScopedRestaurantId(req, req.query['restaurantId'] as string | undefined);
    if (scopedRestaurantId) where['restaurantId'] = scopedRestaurantId;
    if (status && status !== 'ALL') where['status'] = status;
    if (search) {
      where['OR'] = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { restaurant: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const { prisma } = await import('../../config/database.js');
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { name: true, phone: true } },
          restaurant: { select: { name: true } },
          items: { select: { name: true, quantity: true }, orderBy: { createdAt: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
    const deliveryPartnerNames = await resolveDeliveryPartnerNames(tenantId, orders);

    res.json({
      success: true,
      data: {
        orders: orders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.user?.name ?? 'Unknown',
          customerPhone: o.user?.phone ?? '',
          restaurantName: o.restaurant?.name ?? 'Unknown',
          deliveryPartnerName: deliveryPartnerDisplayName(o, deliveryPartnerNames),
          deliveryPartnerPhone: o.deliveryPartnerPhone ?? null,
          items: o.items.map(item => ({ name: item.name, quantity: item.quantity })),
          totalAmount: o.total,
          status: o.status,
          orderType: o.orderType ?? 'DELIVERY',
          paymentMethod: o.paymentMethod ?? 'CASH',
          createdAt: o.createdAt,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get a single order for the admin detail view
 * GET /api/admin/orders/:id
 */
export async function getAdminOrderDetails(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const orderId = req.params['id'] as string;
    const tenantId = getTenantIdFromRequest(req);

    const scopedRestaurantId = getScopedRestaurantId(req);
    const order = await prisma.order.findFirst({
      where: { id: orderId, tenantId, ...(scopedRestaurantId ? { restaurantId: scopedRestaurantId } : {}) },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        restaurant: { select: { name: true } },
        address: true,
        items: { orderBy: { createdAt: 'asc' } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });

	    if (!order) throw new NotFoundError('Order not found');

	    const deliveryShift = order.deliveryPartnerId
	      ? await (prisma as any).deliveryShift.findFirst({
	          where: {
	            tenantId,
	            deliverymanId: order.deliveryPartnerId,
	            endsAt: null,
	            isOnline: true,
	          },
	          orderBy: { lastSeenAt: 'desc' },
	          select: { lastLat: true, lastLng: true, lastSeenAt: true },
	        })
	      : null;
    const deliveryPartnerNames = await resolveDeliveryPartnerNames(tenantId, [order]);

    const mapCustomizations = (value: Prisma.JsonValue | null): string[] => {
      if (!value) return [];
      if (Array.isArray(value)) {
        return value
          .map(entry => {
            if (typeof entry === 'string') return entry;
            if (entry && typeof entry === 'object') {
              const record = entry as Record<string, unknown>;
              const group = record['groupName'] ?? record['group'];
              const name = record['name'] ?? record['optionName'] ?? record['option'];
              if (group && name) return `${String(group)}: ${String(name)}`;
              if (name) return String(name);
            }
            return '';
          })
          .filter(Boolean);
      }
      if (typeof value === 'object') {
        return Object.entries(value as Record<string, unknown>).map(
          ([key, entry]) => `${key}: ${String(entry)}`
        );
      }
      return [String(value)];
    };

    res.json({
      success: true,
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        customerName: order.user?.name ?? 'Unknown',
        customerEmail: order.user?.email ?? undefined,
        customerPhone: order.user?.phone ?? 'N/A',
	        restaurantName: order.restaurant?.name ?? 'Unknown',
	        deliveryPartnerName: deliveryPartnerDisplayName(order, deliveryPartnerNames) ?? undefined,
	        deliveryPartnerPhone: order.deliveryPartnerPhone ?? undefined,
	        deliveryLatitude: deliveryShift?.lastLat ?? undefined,
	        deliveryLongitude: deliveryShift?.lastLng ?? undefined,
	        deliveryLastSeenAt: deliveryShift?.lastSeenAt ?? undefined,
	        orderType: order.orderType ?? 'DELIVERY',
        totalAmount: order.total,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        packagingFee: order.packagingFee,
        tax: order.taxAmount,
        discount: order.discount,
        specialInstructions: order.specialInstructions ?? undefined,
        paymentMethod: order.paymentMethod ?? 'CASH',
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        items: order.items.map(item => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.unitPrice,
          customizations: mapCustomizations(item.customizations as Prisma.JsonValue | null),
        })),
        address: order.address
          ? {
              line1: order.address.addressLine1,
              line2: order.address.addressLine2 ?? undefined,
              city: order.address.city,
              pincode: order.address.pincode,
              latitude: order.address.latitude ?? undefined,
              longitude: order.address.longitude ?? undefined,
            }
          : undefined,
        statusHistory: order.statusHistory.map(entry => ({
          status: entry.status,
          timestamp: entry.createdAt,
          note: entry.note ?? undefined,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// REVIEWS (ADMIN VIEW)
// ─────────────────────────────────────────────────────────────

/**
 * List all reviews (admin view)
 * GET /api/admin/reviews
 */
export async function listAdminReviews(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 20;
    const rating = req.query['rating'] ? parseInt(req.query['rating'] as string) : undefined;
    const search = (req.query['search'] as string | undefined)?.trim();
    const restaurantId = req.query['restaurantId'] as string | undefined;
    const isVisibleQuery = req.query['isVisible'] as string | undefined;
    const hasImagesQuery = req.query['hasImages'] as string | undefined;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (rating) where['rating'] = rating;
    if (restaurantId && restaurantId !== 'ALL') where['restaurantId'] = restaurantId;
    if (isVisibleQuery === 'true') where['isVisible'] = true;
    if (isVisibleQuery === 'false') where['isVisible'] = false;
    if (hasImagesQuery === 'true') {
      where['images'] = {
        isEmpty: false,
      };
    }
    if (search) {
      where['OR'] = [
        { comment: { contains: search, mode: 'insensitive' } },
        { reply: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search } } },
        { restaurant: { name: { contains: search, mode: 'insensitive' } } },
        { menuItem: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const { prisma } = await import('../../config/database.js');
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true, phone: true, email: true } },
          restaurant: { select: { id: true, name: true, logoUrl: true } },
          menuItem: { select: { id: true, name: true, imageUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    // Fetch order numbers for reviews that have an orderId (Review has no direct Prisma relation to Order)
    const orderIds = reviews.filter(r => r.orderId).map(r => r.orderId as string);
    const orderMap: Record<string, { orderNumber: string; orderType: string; items: string[] }> =
      {};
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
      for (const o of orders) {
        orderMap[o.id] = {
          orderNumber: o.orderNumber,
          orderType: o.orderType,
          items: o.items.map(item => item.name),
        };
      }
    }

    res.json({
      success: true,
      data: {
        reviews: reviews.map(r => ({
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          images: r.images,
          reply: r.reply,
          repliedAt: r.repliedAt,
          updatedAt: r.updatedAt,
          customerId: r.user?.id ?? null,
          customerName: r.user?.name ?? 'Anonymous',
          customerAvatar: r.user?.avatarUrl ?? null,
          customerPhone: r.user?.phone ?? null,
          customerEmail: r.user?.email ?? null,
          restaurantId: r.restaurant?.id ?? null,
          restaurantName: r.restaurant?.name ?? 'Unknown',
          restaurantLogo: r.restaurant?.logoUrl ?? null,
          menuItemId: (r as any).menuItem?.id ?? null,
          menuItemName: (r as any).menuItem?.name ?? null,
          menuItemImage: (r as any).menuItem?.imageUrl ?? null,
          orderId: r.orderId ?? null,
          orderNumber: r.orderId ? (orderMap[r.orderId]?.orderNumber ?? null) : null,
          orderType: r.orderId ? (orderMap[r.orderId]?.orderType ?? null) : null,
          orderItems: r.orderId ? (orderMap[r.orderId]?.items ?? []) : [],
          isVisible: r.isVisible,
          isVerified: r.isVerified,
          createdAt: r.createdAt,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggle review visibility as admin
 * PATCH /api/admin/reviews/:id/visibility
 */
export async function updateAdminReviewVisibility(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const reviewId = req.params['id'] as string;
    const isVisible = req.body['isVisible'] as boolean;

    if (typeof isVisible !== 'boolean') {
      throw new BadRequestError('isVisible is required');
    }

    const { reviewService } = await import('../review/review.service.js');
    const review = await reviewService.toggleReviewVisibility(reviewId, isVisible);

    res.json({
      success: true,
      message: `Review ${isVisible ? 'shown' : 'hidden'} successfully`,
      data: review,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// DELETE REVIEW (admin moderation)
// ─────────────────────────────────────────────────────────────

/**
 * Delete a review as admin (moderation)
 * DELETE /api/admin/reviews/:id
 */
export async function deleteAdminReview(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const reviewId = req.params['id'] as string;
    const { reviewService } = await import('../review/review.service.js');

    // Pass isAdmin=true so ownership check is bypassed
    await reviewService.deleteReview(reviewId, req.user.id, true);

    res.json({
      success: true,
      message: 'Review removed by admin',
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// UPDATE ORDER STATUS (admin override)
// ─────────────────────────────────────────────────────────────

/**
 * Update an order's status from the admin panel
 * PATCH /api/admin/orders/:id/status
 */
export async function updateAdminOrderStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const orderId = req.params['id'] as string;
    const { status, note } = req.body as { status: string; note?: string };

    if (!status) {
      throw new BadRequestError('Status is required');
    }

    const scopedRestaurantId = getScopedRestaurantId(req);
    if (scopedRestaurantId) {
      const existing = await prisma.order.findFirst({
        where: { id: orderId, tenantId: getTenantIdFromRequest(req), restaurantId: scopedRestaurantId },
        select: { id: true },
      });
      if (!existing) throw new NotFoundError('Order not found');
    }

    const { orderService } = await import('../order/order.service.js');
    const updatedOrder = await orderService.updateOrderStatus(
      orderId,
      { status: status as any, note },
      req.user.id
    );
    const assignableStatus = ['CONFIRMED', 'PREPARING', 'READY'].includes(
      String(updatedOrder.status).toUpperCase()
    );
    const responseOrder = assignableStatus
      ? await autoAssignDeliveryPartner(updatedOrder.id)
      : updatedOrder;

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: responseOrder ?? updatedOrder,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// DELIVERYMEN & DISPATCH
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/deliverymen */
export async function listDeliverymen(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const search = (req.query['search'] as string | undefined)?.trim();

    const where: Record<string, unknown> = { tenantId, role: 'DELIVERY_PARTNER' };
    if (search) {
      where['OR'] = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [deliverymen, activeOrders, deliveredOrders, documents] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          isActive: true,
          isVerified: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      prisma.order.groupBy({
        by: ['deliveryPartnerId'],
        where: {
          tenantId,
          deliveryPartnerId: { not: null },
          status: { in: ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] },
        } as any,
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ['deliveryPartnerId'],
        where: { tenantId, deliveryPartnerId: { not: null }, status: 'DELIVERED' } as any,
        _count: { id: true },
      }),
      (prisma as any).kycDocument.findMany({
        where: { tenantId, ownerType: 'DELIVERYMAN' },
        select: { ownerId: true, documentType: true, status: true },
      }),
    ]);

    const activeOrderMap = new Map(activeOrders.map(row => [row.deliveryPartnerId, row._count.id]));
    const deliveredOrderMap = new Map(deliveredOrders.map(row => [row.deliveryPartnerId, row._count.id]));
    const phones = deliverymen
      .map((deliveryman) => deliveryman.phone)
      .filter((phone): phone is string => Boolean(phone));
    const applicationRows = phones.length
      ? await (prisma as any).partnerApplication.findMany({
          where: { tenantId, type: 'DELIVERYMAN', phone: { in: phones } },
          orderBy: { createdAt: 'desc' },
          select: { phone: true, applicantName: true },
        })
      : [];
    const applicationNameByPhone = new Map<string, string>();
    for (const application of applicationRows) {
      const phone = String(application.phone || '').trim();
      const applicantName = String(application.applicantName || '').trim();
      if (phone && applicantName && !applicationNameByPhone.has(phone)) {
        applicationNameByPhone.set(phone, applicantName);
      }
    }
    const documentsByOwner = new Map<string, any[]>();
    for (const document of documents) {
      const rows = documentsByOwner.get(document.ownerId) ?? [];
      rows.push(document);
      documentsByOwner.set(document.ownerId, rows);
    }
    const getDocumentsStatus = (ownerId: string, isVerified: boolean) => {
      const ownerDocuments = documentsByOwner.get(ownerId) ?? [];
      if (ownerDocuments.some((document) => document.status === 'REJECTED')) return 'REJECTED';
      const verifiedTypes = new Set(
        ownerDocuments
          .filter((document) => document.status === 'VERIFIED')
          .map((document) => String(document.documentType)),
      );
      if (DELIVERY_COMPLIANCE_DOCUMENTS.every((type) => verifiedTypes.has(type)) && isVerified) return 'VERIFIED';
      if (ownerDocuments.length > 0) return 'PENDING REVIEW';
      return 'INCOMPLETE';
    };

    res.json({
      success: true,
      data: {
        deliverymen: deliverymen.map(d => {
          const phone = String(d.phone || '').trim();
          const savedName = String(d.name || '').trim();
          const displayName = savedName && savedName !== phone
            ? savedName
            : applicationNameByPhone.get(phone) || null;
          return {
            ...d,
            name: displayName,
            totalOrders: deliveredOrderMap.get(d.id) ?? 0,
            activeOrders: activeOrderMap.get(d.id) ?? 0,
            documentsStatus: getDocumentsStatus(d.id, d.isVerified),
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/deliverymen */
export async function createDeliveryman(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { name, phone, email, password } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      password?: string;
    };

    if (!name?.trim() || !phone?.trim()) {
      throw new BadRequestError('Name and phone are required');
    }

    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const existing = await prisma.user.findUnique({
      where: { tenantId_phone: { tenantId, phone: phone.trim() } },
    });
    if (existing) {
      throw new BadRequestError('A user with this phone already exists');
    }

    const passwordHash = await bcrypt.hash(password || '12345678', 10);
    const deliveryman = await prisma.user.create({
      data: {
        tenantId,
        name: name.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        passwordHash,
        role: 'DELIVERY_PARTNER',
        isActive: true,
        isVerified: false,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Deliveryman created',
      data: deliveryman,
    });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/deliverymen/:id/status */
export async function updateDeliverymanStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { isActive, isVerified } = req.body as { isActive?: boolean; isVerified?: boolean };
    const data: Record<string, boolean> = {};

    if (typeof isActive === 'boolean') data['isActive'] = isActive;
    if (typeof isVerified === 'boolean') data['isVerified'] = isVerified;
    if (Object.keys(data).length === 0) {
      throw new BadRequestError('isActive or isVerified is required');
    }

    const { prisma } = await import('../../config/database.js');
    const deliveryman = await prisma.user.update({
      where: { id },
      data: data as any,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
    });

    res.json({ success: true, message: 'Deliveryman updated', data: deliveryman });
  } catch (error) {
    next(error);
  }
}

/** GET /api/admin/dispatch/orders */
export async function listDispatchOrders(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const status = (req.query['status'] as string | undefined) || 'ACTIVE';
    const where: Record<string, unknown> = { tenantId };

    if (status === 'UNASSIGNED') {
      where['deliveryPartnerId'] = null;
      where['status'] = { in: ['CONFIRMED', 'PREPARING', 'READY'] };
    } else if (status !== 'ALL') {
      where['status'] = { in: ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] };
    }

    const [orders, deliverymen, loadRows, onlineShifts] = await Promise.all([
      prisma.order.findMany({
        where: where as any,
        include: {
          user: { select: { name: true, phone: true } },
          restaurant: { select: { name: true, addressLine1: true, city: true } },
          address: {
            select: {
              addressLine1: true,
              city: true,
              pincode: true,
              latitude: true,
              longitude: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.user.findMany({
        where: { tenantId, role: 'DELIVERY_PARTNER', isActive: true },
        select: { id: true, name: true, phone: true, isVerified: true },
        orderBy: { name: 'asc' },
      }),
      prisma.order.groupBy({
        by: ['deliveryPartnerId'],
        where: {
          tenantId,
          deliveryPartnerId: { not: null },
          status: { in: ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] },
        } as any,
        _count: { id: true },
      }),
      (prisma as any).deliveryShift.findMany({
        where: { tenantId, endsAt: null },
        select: {
          deliverymanId: true,
          isOnline: true,
          lastLat: true,
          lastLng: true,
          lastSeenAt: true,
          zoneId: true,
        },
      }),
    ]);
    const activeOrderMap = new Map<string, number>(
      loadRows.map((row: any) => [row.deliveryPartnerId, row._count.id])
    );
    const deliveryPartnerNames = await resolveDeliveryPartnerNames(tenantId, orders);
    const shiftMap = new Map<
      string,
      {
        isOnline?: boolean;
        lastLat?: number | null;
        lastLng?: number | null;
        lastSeenAt?: Date | null;
        zoneId?: string | null;
      }
    >(onlineShifts.map((shift: any) => [shift.deliverymanId, shift]));

    res.json({
      success: true,
      data: {
        orders: orders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          total: o.total,
          paymentMethod: o.paymentMethod,
          createdAt: o.createdAt,
          customerName: o.user?.name ?? 'Unknown',
          customerPhone: o.user?.phone ?? null,
          restaurantName: o.restaurant?.name ?? 'Unknown',
          restaurantAddress: [o.restaurant?.addressLine1, o.restaurant?.city]
            .filter(Boolean)
            .join(', '),
          deliveryAddress: o.address
            ? [o.address.addressLine1, o.address.city, o.address.pincode].filter(Boolean).join(', ')
            : null,
          deliveryPartnerId: o.deliveryPartnerId,
          deliveryPartnerName: deliveryPartnerDisplayName(o, deliveryPartnerNames),
          deliveryPartnerPhone: o.deliveryPartnerPhone,
        })),
        deliverymen: deliverymen.map(d => {
          const shift = shiftMap.get(d.id);
          return {
            ...d,
            activeOrderCount: activeOrderMap.get(d.id) ?? 0,
            isOnline: Boolean(shift?.isOnline),
            latitude: shift?.lastLat ?? null,
            longitude: shift?.lastLng ?? null,
            lastSeenAt: shift?.lastSeenAt ?? null,
            zoneId: shift?.zoneId ?? null,
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/dispatch/orders/:id/assign */
export async function assignDeliveryman(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const orderId = req.params['id'] as string;
    const { deliverymanId } = req.body as { deliverymanId?: string | null };
    const { prisma } = await import('../../config/database.js');

    const deliveryman = deliverymanId
      ? await prisma.user.findFirst({
          where: { id: deliverymanId, role: 'DELIVERY_PARTNER', isActive: true },
          select: { id: true, name: true, phone: true },
        })
      : null;

    if (deliverymanId && !deliveryman) {
      throw new BadRequestError('Active deliveryman not found');
    }
    const existingOrder = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existingOrder) throw new NotFoundError('Order not found');
    const deliverymanName =
      deliveryman
        ? deliveryPartnerDisplayName(
            {
              deliveryPartnerId: deliveryman.id,
              deliveryPartnerName: deliveryman.name,
              deliveryPartnerPhone: deliveryman.phone,
            },
            await resolveDeliveryPartnerNames(existingOrder.tenantId, [
              {
                deliveryPartnerId: deliveryman.id,
                deliveryPartnerName: deliveryman.name,
                deliveryPartnerPhone: deliveryman.phone,
              },
            ])
          )
        : null;

    const updateData: Record<string, unknown> = {
      deliveryPartnerId: deliveryman?.id ?? null,
      deliveryPartnerName: deliverymanName,
      deliveryPartnerPhone: deliveryman?.phone ?? null,
    };

    if (deliveryman) {
      const activeAssignment = await prisma.order.findFirst({
        where: {
          tenantId: existingOrder.tenantId,
          deliveryPartnerId: deliveryman.id,
          status: { in: [...ACTIVE_DELIVERY_STATUSES] as any },
          id: { not: orderId },
        } as any,
        select: { orderNumber: true, status: true },
        orderBy: { createdAt: 'desc' },
      });
      if (activeAssignment) {
        throw new BadRequestError(
          `${deliverymanName ?? deliveryman.phone} is already assigned to active order #${activeAssignment.orderNumber}. Complete that delivery before assigning another.`
        );
      }
    }
    if (deliveryman && existingOrder.status === 'READY') {
      updateData['status'] = 'OUT_FOR_DELIVERY';
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: updateData as any,
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: order.status,
        note: deliveryman ? `Assigned to ${deliverymanName ?? deliveryman.phone}` : 'Delivery assignment cleared',
        createdBy: req.user.id,
      },
    });

    emitOrderEvent(deliveryman ? 'order.assigned' : 'order.assignment_cleared', order, {
      actor: { id: req.user.id, role: req.user.role, source: 'admin_panel' },
      note: deliveryman
        ? `Assigned to ${deliveryman.name ?? deliveryman.phone}`
        : 'Delivery assignment cleared',
      previousStatus: existingOrder.status,
    });

    res.json({ success: true, message: 'Dispatch assignment updated', data: order });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// FINANCE & REFUNDS
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/finance/overview */
export async function getFinanceOverview(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    await settleDeliveredOrdersForTenant(tenantId);
    const requestedRestaurantId =
      typeof req.query['restaurantId'] === 'string' ? req.query['restaurantId'] : undefined;
    const scopedRestaurantId = getScopedRestaurantId(req, requestedRestaurantId);
    const orderScope = {
      tenantId,
      ...(scopedRestaurantId ? { restaurantId: scopedRestaurantId } : {}),
    };

    const commissionSetting = await prisma.platformSetting.findUnique({
      where: { tenantId_section: { tenantId, section: 'commission' } },
    });
    const commissionData = (commissionSetting?.data ?? {}) as Record<string, unknown>;
    const platformCommissionPct = Number(commissionData['platformCommission'] ?? 15);
    const deliveryCommissionPct = Number(commissionData['deliveryCommission'] ?? 10);

    const [
      paid,
      delivered,
      cash,
      refunds,
      restaurants,
      deliverymen,
      adminWallet,
      restaurantWallet,
      deliveryWallet,
      paymentModes,
      recentTransactions,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { ...orderScope, paymentStatus: 'PAID' },
        _sum: { total: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { ...orderScope, status: 'DELIVERED' },
        _sum: { subtotal: true, deliveryFee: true, total: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { ...orderScope, paymentMethod: 'CASH', status: { in: ['DELIVERED', 'OUT_FOR_DELIVERY'] } } as any,
        _sum: { total: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { ...orderScope, OR: [{ status: 'REFUNDED' }, { paymentStatus: 'REFUNDED' }] } as any,
        _sum: { total: true },
        _count: { id: true },
      }),
      scopedRestaurantId
        ? prisma.restaurant.count({ where: { tenantId, id: scopedRestaurantId, status: 'ACTIVE' } })
        : prisma.restaurant.count({ where: { tenantId, status: 'ACTIVE' } }),
      prisma.user.count({ where: { tenantId, role: 'DELIVERY_PARTNER', isActive: true } }),
      (prisma as any).walletTransaction.aggregate({
        where: { tenantId, ownerType: 'ADMIN', referenceType: 'ORDER_ADMIN_COMMISSION' },
        _sum: { amount: true },
      }),
      (prisma as any).walletTransaction.aggregate({
        where: {
          tenantId,
          ownerType: 'RESTAURANT',
          referenceType: 'ORDER_RESTAURANT_REVENUE',
          ...(scopedRestaurantId ? { ownerId: scopedRestaurantId } : {}),
        },
        _sum: { amount: true },
      }),
      (prisma as any).walletTransaction.aggregate({
        where: { tenantId, ownerType: 'DELIVERYMAN', referenceType: 'ORDER_EARNING' },
        _sum: { amount: true },
      }),
      prisma.order.groupBy({
        by: ['paymentMethod'],
        where: {
          ...orderScope,
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
        } as any,
        _sum: { total: true },
        _count: { id: true },
      }),
      prisma.order.findMany({
        where: {
          ...orderScope,
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
        } as any,
        select: {
          id: true,
          orderNumber: true,
          total: true,
          paymentMethod: true,
          paymentStatus: true,
          createdAt: true,
          restaurant: { select: { name: true } },
          user: { select: { name: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    const deliveredSubtotal = delivered._sum.subtotal ?? 0;
    const deliveryFee = delivered._sum.deliveryFee ?? 0;
    const adminCommission = scopedRestaurantId
      ? (deliveredSubtotal * platformCommissionPct) / 100
      : (adminWallet._sum.amount ?? (deliveredSubtotal * platformCommissionPct) / 100);
    const restaurantPayable = restaurantWallet._sum.amount ?? (deliveredSubtotal - adminCommission);
    const deliveryPayable =
      scopedRestaurantId
        ? delivered._count.id * deliveryEarningForOrder({ deliveryFee })
        : (deliveryWallet._sum.amount ??
          delivered._count.id * deliveryEarningForOrder({ deliveryFee }));

    res.json({
      success: true,
      data: {
        paidRevenue: paid._sum.total ?? 0,
        paidOrders: paid._count.id,
        deliveredRevenue: delivered._sum.total ?? 0,
        deliveredOrders: delivered._count.id,
        adminCommission,
        restaurantPayable,
        deliveryPayable,
        revenueDistribution: {
          adminRevenue: adminCommission,
          restaurantRevenue: restaurantPayable,
          deliveryPartnerRevenue: deliveryPayable,
        },
        cashInHand: cash._sum.total ?? 0,
        cashOrders: cash._count.id,
        paymentModes: paymentModes.map(mode => ({
          mode: mode.paymentMethod ?? 'UNKNOWN',
          orders: mode._count.id,
          amount: mode._sum.total ?? 0,
        })),
        recentTransactions: recentTransactions.map(order => ({
          id: order.id,
          orderNumber: order.orderNumber,
          restaurantName: order.restaurant?.name ?? 'Unknown',
          customerName: order.user?.name ?? 'Unknown',
          customerPhone: order.user?.phone ?? null,
          amount: order.total,
          paymentMethod: order.paymentMethod ?? 'UNKNOWN',
          paymentStatus: order.paymentStatus,
          createdAt: order.createdAt,
        })),
        refundAmount: refunds._sum.total ?? 0,
        refundOrders: refunds._count.id,
        activeRestaurants: restaurants,
        activeDeliverymen: deliverymen,
        platformCommissionPct,
        deliveryCommissionPct,
      },
    });
  } catch (error) {
    next(error);
  }
}

/** GET /api/admin/refunds */
export async function listRefundOrders(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { status: { in: ['CANCELLED', 'REFUNDED'] } },
          { paymentStatus: 'REFUNDED' },
          { cancellationReason: { not: null } },
        ],
      } as any,
      include: {
        user: { select: { name: true, phone: true } },
        restaurant: { select: { name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    res.json({
      success: true,
      data: {
        refunds: orders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.user?.name ?? 'Unknown',
          restaurantName: o.restaurant?.name ?? 'Unknown',
          total: o.total,
          status: o.status,
          paymentStatus: o.paymentStatus,
          cancellationReason: o.cancellationReason,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/refunds/:id */
export async function updateRefundOrder(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const orderId = req.params['id'] as string;
    const { action, reason } = req.body as {
      action?: 'refund' | 'reject' | 'cancel';
      reason?: string;
    };
    if (!action) throw new BadRequestError('Refund action is required');

    const { prisma } = await import('../../config/database.js');
    const data: Record<string, unknown> = {};
    if (action === 'refund') {
      data['status'] = 'REFUNDED';
      data['paymentStatus'] = 'REFUNDED';
    } else if (action === 'cancel') {
      data['status'] = 'CANCELLED';
    }
    if (reason !== undefined) data['cancellationReason'] = reason;

    const order = await prisma.order.update({
      where: { id: orderId },
      data: data as any,
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: order.status,
        note: action === 'reject' ? `Refund rejected: ${reason ?? ''}` : `Refund action: ${action}`,
        createdBy: req.user.id,
      },
    });

    emitOrderEvent(
      action === 'refund'
        ? 'order.refunded'
        : action === 'cancel'
          ? 'order.cancelled'
          : 'order.updated',
      order,
      {
        actor: { id: req.user.id, role: req.user.role, source: 'admin_panel' },
        note: action === 'reject' ? `Refund rejected: ${reason ?? ''}` : `Refund action: ${action}`,
      }
    );

    res.json({ success: true, message: 'Refund order updated', data: order });
  } catch (error) {
    next(error);
  }
}

/**
 * Get restaurant details (admin)
 * GET /api/admin/restaurants/:id
 */
export async function getRestaurantDetails(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const restaurantId = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');

    const [restaurant, orderStats, recentOrders, staff] = await Promise.all([
      prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: {
          _count: { select: { orders: true, reviews: true, menuItems: true } },
        },
      }),
      prisma.order.aggregate({
        where: { restaurantId },
        _count: { id: true },
        _sum: { total: true },
      }),
      prisma.order.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { id: true, orderNumber: true, total: true, status: true, createdAt: true },
      }),
      prisma.user.findMany({
        where: {
          restaurantId,
          role: { in: ['RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF'] },
        },
        take: 10,
        select: { id: true, name: true, role: true, phone: true, isActive: true },
      }),
    ]);

    if (!restaurant) {
      res.status(404).json({ success: false, message: 'Restaurant not found' });
      return;
    }

    res.json({
      success: true,
      data: {
        ...restaurant,
        address: restaurant.addressLine1,
        cuisineType: restaurant.cuisineTypes.join(', '),
        prepTime: restaurant.prepTimeMinutes,
        imageUrl: restaurant.logoUrl,
        bannerUrl: restaurant.coverImageUrl,
        isActive: restaurant.status === 'ACTIVE',
        totalOrders: orderStats._count.id,
        totalRevenue: orderStats._sum.total ?? 0,
        recentOrders: recentOrders.map(o => ({ ...o, totalAmount: o.total })),
        staff,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// REPORTS
// ─────────────────────────────────────────────────────────────

/**
 * Generate report
 * POST /api/admin/reports/generate
 */
export async function generateReport(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const payload = req.body as ReportRequestPayload;
    if (!payload.type) {
      throw new BadRequestError('Report type is required');
    }

    const { prisma } = await import('../../config/database.js');
    const report = await buildDetailedReport(prisma, payload);

    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Export report
 * GET /api/admin/reports/export
 */
export async function exportReport(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const type = req.query['type'];
    const format = req.query['format'];
    const startDate = req.query['startDate'];
    const endDate = req.query['endDate'];
    const restaurantId = req.query['restaurantId'];
    const city = req.query['city'];

    if (typeof type !== 'string' || !type) {
      throw new BadRequestError('Report type is required');
    }
    if (format !== 'csv' && format !== 'pdf') {
      throw new BadRequestError('Export format must be csv or pdf');
    }

    const { prisma } = await import('../../config/database.js');
    const reportPayload: ReportRequestPayload = {
      type,
      ...(typeof startDate === 'string' ? { startDate } : {}),
      ...(typeof endDate === 'string' ? { endDate } : {}),
      ...(typeof restaurantId === 'string' ? { restaurantId } : {}),
      ...(typeof city === 'string' ? { city } : {}),
    };
    const report = await buildDetailedReport(prisma, reportPayload);

    const fileStem = `${type}-report-${report.filters.startDate ?? 'all'}-${report.filters.endDate ?? 'today'}`;

    if (format === 'csv') {
      const csv = buildReportCsv(report);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${fileStem}.csv`);
      res.status(200).send(csv);
      return;
    }

    const pdf = buildPdf(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${fileStem}.pdf`);
    res.status(200).send(pdf);
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
// PROMOTIONS (real DB-backed)
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/promotions */
export async function listPromotions(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const promotions = await prisma.promotion.findMany({
      where: { tenantId },
      include: {
        menuItem: {
          select: {
            id: true,
            name: true,
            restaurantId: true,
            imageUrl: true,
          },
        },
      },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: promotions });
  } catch (error) {
    next(error);
  }
}

async function resolvePromotionTitle(
  prismaClient: Awaited<typeof import('../../config/database.js')>['prisma'],
  body: {
    title: string | undefined;
    type: 'STANDARD' | 'DEAL_OF_THE_DAY' | 'SPECIAL_OFFER' | undefined;
    description: string | undefined;
    menuItemId: string | null | undefined;
  }
): Promise<string> {
  const explicitTitle = body.title?.trim();
  if (explicitTitle) {
    return explicitTitle;
  }

  if (body.menuItemId) {
    const linkedItem = await prismaClient.menuItem.findUnique({
      where: { id: body.menuItemId },
      select: { name: true },
    });

    if (linkedItem?.name) {
      return linkedItem.name;
    }
  }

  const descriptionTitle = body.description?.trim();
  if (descriptionTitle) {
    return descriptionTitle.length > 60
      ? `${descriptionTitle.slice(0, 57).trimEnd()}...`
      : descriptionTitle;
  }

  switch (body.type) {
    case 'DEAL_OF_THE_DAY':
      return 'Deal of the Day';
    case 'SPECIAL_OFFER':
      return 'Special Offer';
    default:
      return 'Promotion';
  }
}

/** POST /api/admin/promotions */
export async function createPromotion(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const body = req.body as {
      title: string;
      type?: 'STANDARD' | 'DEAL_OF_THE_DAY' | 'SPECIAL_OFFER';
      description?: string;
      imageUrl?: string;
      linkUrl?: string;
      menuItemId?: string | null;
      startDate?: string;
      endDate?: string | null;
      displayDurationSeconds?: number;
    };
    const resolvedTitle = await resolvePromotionTitle(prisma, {
      title: body.title,
      type: body.type,
      description: body.description,
      menuItemId: body.menuItemId,
    });
    const maxPos = await prisma.promotion.aggregate({
      where: { tenantId },
      _max: { position: true },
    });
    const promotion = await prisma.promotion.create({
      data: {
        tenantId,
        title: resolvedTitle,
        type: body.type ?? 'STANDARD',
        description: body.description ?? null,
        imageUrl: body.imageUrl ?? null,
        linkUrl: body.linkUrl ?? null,
        menuItemId: body.menuItemId ?? null,
        position: (maxPos._max.position ?? 0) + 1,
        displayDurationSeconds:
          body.displayDurationSeconds && body.displayDurationSeconds > 0
            ? body.displayDurationSeconds
            : 4,
        isActive: true,
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
      },
    });
    res.status(201).json({ success: true, message: 'Promotion created', data: promotion });
  } catch (error) {
    next(error);
  }
}

/** PUT /api/admin/promotions/:id */
export async function updatePromotion(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    const body = req.body as Record<string, unknown>;
    const resolvedTitle = await resolvePromotionTitle(prisma, {
      title: body['title'] as string | undefined,
      type: body['type'] as 'STANDARD' | 'DEAL_OF_THE_DAY' | 'SPECIAL_OFFER' | undefined,
      description: body['description'] as string | undefined,
      menuItemId: (body['menuItemId'] as string | null | undefined) ?? null,
    });
    const promotion = await prisma.promotion.update({
      where: { id },
      data: {
        ...(body['title'] !== undefined && { title: resolvedTitle }),
        ...(body['type'] !== undefined && {
          type: body['type'] as 'STANDARD' | 'DEAL_OF_THE_DAY' | 'SPECIAL_OFFER',
        }),
        ...(body['description'] !== undefined && { description: body['description'] as string }),
        ...(body['imageUrl'] !== undefined && {
          imageUrl: (body['imageUrl'] as string | null) ?? null,
        }),
        ...(body['linkUrl'] !== undefined && {
          linkUrl: (body['linkUrl'] as string | null) ?? null,
        }),
        ...(body['menuItemId'] !== undefined && {
          menuItemId: (body['menuItemId'] as string) || null,
        }),
        ...(body['displayDurationSeconds'] !== undefined && {
          displayDurationSeconds: Math.max(1, Number(body['displayDurationSeconds']) || 4),
        }),
        ...(body['startDate'] ? { startDate: new Date(body['startDate'] as string) } : {}),
        ...(body['startDate'] === null && { startDate: null }),
        ...(body['endDate'] !== undefined && {
          endDate: body['endDate'] ? new Date(body['endDate'] as string) : null,
        }),
      },
    });
    res.json({ success: true, message: 'Promotion updated', data: promotion });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/promotions/:id/status */
export async function updatePromotionStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    const { isActive } = req.body as { isActive: boolean };
    const promotion = await prisma.promotion.update({
      where: { id },
      data: { isActive },
    });
    res.json({
      success: true,
      message: `Promotion ${isActive ? 'activated' : 'hidden'}`,
      data: promotion,
    });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/promotions/:id */
export async function deletePromotion(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    await prisma.promotion.delete({ where: { id } });
    res.json({ success: true, message: 'Promotion deleted' });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// PLATFORM SETTINGS (real DB-backed)
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/settings/:section */
export async function getSettings(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const section = req.params['section'] as string;
    const setting = await prisma.platformSetting.findUnique({
      where: { tenantId_section: { tenantId, section } },
    });
    res.json({ success: true, data: setting?.data ?? null });
  } catch (error) {
    next(error);
  }
}

/** PUT /api/admin/settings/:section */
export async function saveSettings(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const section = req.params['section'] as string;
    const data = req.body as Record<string, unknown>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const jsonData = data as any;
    const setting = await prisma.platformSetting.upsert({
      where: { tenantId_section: { tenantId, section } },
      update: { data: jsonData },
      create: { tenantId, section, data: jsonData },
    });
    res.json({ success: true, message: 'Settings saved', data: setting.data });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ROLES (real user counts from DB)
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/roles */
export async function listRoles(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const roles = await adminService.listRoles(getTenantIdFromRequest(req));
    res.json({ success: true, data: roles });
  } catch (error) {
    next(error);
  }
}

/** PUT /api/admin/roles/:id */
export async function updateRole(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const roleId = req.params['id'] as string;

    const bodyResult = updateRoleSchema.safeParse(req.body);
    if (!bodyResult.success) {
      res
        .status(400)
        .json({
          success: false,
          message: 'Invalid role update data',
          errors: bodyResult.error.format(),
        });
      return;
    }

    await adminService.updateRoleMetadata(roleId, bodyResult.data, getTenantIdFromRequest(req));
    res.json({ success: true, message: 'Role metadata updated successfully' });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/roles — roles are enum values, cannot be truly created */
export function createRole(_req: AdminRequest, res: Response): void {
  res
    .status(400)
    .json({ success: false, message: 'Roles are system-defined and cannot be created via API' });
}
/** DELETE /api/admin/roles/:id — roles are enum values, cannot be deleted */
export function deleteRole(_req: AdminRequest, res: Response): void {
  res
    .status(400)
    .json({ success: false, message: 'Roles are system-defined and cannot be deleted via API' });
}

// ─────────────────────────────────────────────────────────────
// GEO-FENCING (real DB-backed service zones)
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/geo-fencing */
export async function listGeoFencing(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const zones = await prisma.serviceZone.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
    });
    // Count restaurants within each zone (approximate: restaurants whose lat/lng fall within radius)
    const restaurants = await prisma.restaurant.findMany({
      where: { tenantId, status: 'ACTIVE', latitude: { not: null }, longitude: { not: null } },
      select: { id: true, latitude: true, longitude: true },
    });
    const zonesWithCount = zones.map(zone => {
      const count = restaurants.filter(r => {
        if (!r.latitude || !r.longitude) return false;
        const dLat = ((r.latitude - zone.centerLat) * Math.PI) / 180;
        const dLng = ((r.longitude - zone.centerLng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((zone.centerLat * Math.PI) / 180) *
            Math.cos((r.latitude * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return distKm <= zone.radiusKm;
      }).length;
      return { ...zone, restaurantCount: count };
    });
    res.json({ success: true, data: zonesWithCount });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/geo-fencing */
export async function createGeoFencing(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const {
      name,
      city,
      centerLat,
      centerLng,
      radiusKm,
      deliveryFee,
      minOrderAmt,
      estimatedMin,
      polygon,
    } = req.body as {
      name: string;
      city: string;
      centerLat: number;
      centerLng: number;
      radiusKm?: number;
      deliveryFee?: number;
      minOrderAmt?: number;
      estimatedMin?: number;
      polygon?: any;
    };
    if (!name || !city || centerLat == null || centerLng == null) {
      res
        .status(400)
        .json({ success: false, message: 'name, city, centerLat, centerLng are required' });
      return;
    }
    const zone = await prisma.serviceZone.create({
      data: {
        tenantId,
        name,
        city,
        centerLat,
        centerLng,
        radiusKm: radiusKm ?? 10,
        deliveryFee: deliveryFee ?? 30,
        minOrderAmt: minOrderAmt ?? 0,
        estimatedMin: estimatedMin ?? 30,
        polygon: polygon ?? null,
      },
    });
    res
      .status(201)
      .json({ success: true, message: 'Zone created', data: { ...zone, restaurantCount: 0 } });
  } catch (error) {
    next(error);
  }
}

/** PUT /api/admin/geo-fencing/:id */
export async function updateGeoFencing(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    const body = req.body as Record<string, unknown>;
    const updateData: Record<string, unknown> = {};
    if (body['name'] !== undefined) updateData['name'] = body['name'];
    if (body['city'] !== undefined) updateData['city'] = body['city'];
    if (body['centerLat'] !== undefined) updateData['centerLat'] = Number(body['centerLat']);
    if (body['centerLng'] !== undefined) updateData['centerLng'] = Number(body['centerLng']);
    if (body['radiusKm'] !== undefined) updateData['radiusKm'] = Number(body['radiusKm']);
    if (body['deliveryFee'] !== undefined) updateData['deliveryFee'] = Number(body['deliveryFee']);
    if (body['minOrderAmt'] !== undefined) updateData['minOrderAmt'] = Number(body['minOrderAmt']);
    if (body['estimatedMin'] !== undefined)
      updateData['estimatedMin'] = Number(body['estimatedMin']);
    if (body['polygon'] !== undefined) updateData['polygon'] = body['polygon'];
    const zone = await prisma.serviceZone.update({ where: { id }, data: updateData as any });
    res.json({ success: true, message: 'Zone updated', data: zone });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/geo-fencing/:id/status */
export async function updateGeoFencingStatus(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    const { isActive } = req.body as { isActive: boolean };
    const zone = await prisma.serviceZone.update({ where: { id }, data: { isActive } });
    res.json({ success: true, message: `Zone ${isActive ? 'enabled' : 'disabled'}`, data: zone });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/geo-fencing/:id */
export async function deleteGeoFencing(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');
    const id = req.params['id'] as string;
    await prisma.serviceZone.delete({ where: { id } });
    res.json({ success: true, message: 'Zone deleted' });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/users — create a new user */
export async function createUser(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { name, email, phone, role, restaurantId, password } = req.body as {
      name: string;
      email: string;
      phone: string;
      role: string;
      restaurantId?: string;
      password?: string;
    };
    const { prisma } = await import('../../config/database.js');
    const requestedRole = role || 'RESTAURANT_MANAGER';
    if (req.user.role !== 'SUPER_ADMIN' && PLATFORM_ADMIN_ROLES.has(requestedRole)) {
      throw new UnauthorizedError('Only a super admin can create platform admin users');
    }
    const finalRestaurantId = isPlatformAdmin(req)
      ? restaurantId
      : (req.user.restaurantId ?? undefined);
    if (OUTLET_ROLES.has(requestedRole) && !finalRestaurantId) {
      throw new BadRequestError('Restaurant ID is required for outlet users');
    }
    const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
    const user = await prisma.user.create({
      data: {
        tenantId: getTenantIdFromRequest(req),
        name,
        email: email?.toLowerCase(),
        phone,
        role: requestedRole as any,
        restaurantId: finalRestaurantId || null,
        ...(passwordHash ? { passwordHash } : {}),
        isActive: true,
        isVerified: true,
      },
    });

    res.status(201).json({ success: true, message: 'User created', data: user });
  } catch (error) {
    next(error);
  }
}

function generateTemporaryPassword(): string {
  return `Food4Campus@${randomUUID().replace(/-/g, '').slice(0, 10)}`;
}

/** POST /api/admin/users/:id/reset-password */
export async function resetUserPassword(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const userId = req.params['id'] as string;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');
    if (user.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new UnauthorizedError('Only a super admin can reset a super admin password');
    }

    const temporaryPassword =
      typeof req.body?.password === 'string' && req.body.password.length >= 8
        ? req.body.password
        : generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash, isVerified: true } }),
      prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    res.json({
      success: true,
      message: 'Temporary password generated',
      data: { temporaryPassword },
    });
  } catch (error) {
    next(error);
  }
}

type RestaurantDeliveryZone = {
  id: string;
  name: string;
  deliveryFee: number;
  minOrderAmount: number;
  estimatedTime: string;
  isActive: boolean;
  coordinates?: Array<{ lat: number; lng: number }>;
  createdAt: string;
  updatedAt: string;
};

function restaurantZonesSection(restaurantId: string): string {
  return `restaurant:${restaurantId}:delivery-zones`;
}

async function assertRestaurantAccess(req: AdminRequest, restaurantId: string): Promise<string> {
  if (!req.user) throw new UnauthorizedError('Authentication required');
  requireOutletAccess(req, restaurantId);
  const tenantId = getTenantIdFromRequest(req);
  const restaurant = await prisma.restaurant.findFirst({
    where: { id: restaurantId, tenantId },
    select: { id: true },
  });
  if (!restaurant) throw new NotFoundError('Restaurant not found');
  return tenantId;
}

async function readRestaurantZones(
  tenantId: string,
  restaurantId: string
): Promise<RestaurantDeliveryZone[]> {
  const setting = await prisma.platformSetting.findUnique({
    where: { tenantId_section: { tenantId, section: restaurantZonesSection(restaurantId) } },
  });
  const zones = Array.isArray(setting?.data) ? setting.data : [];
  return zones as RestaurantDeliveryZone[];
}

async function writeRestaurantZones(
  tenantId: string,
  restaurantId: string,
  zones: RestaurantDeliveryZone[]
): Promise<RestaurantDeliveryZone[]> {
  await prisma.platformSetting.upsert({
    where: { tenantId_section: { tenantId, section: restaurantZonesSection(restaurantId) } },
    update: { data: zones as any },
    create: { tenantId, section: restaurantZonesSection(restaurantId), data: zones as any },
  });
  return zones;
}

function normalizeRestaurantZone(
  body: Record<string, unknown>,
  existing?: RestaurantDeliveryZone
): RestaurantDeliveryZone {
  const now = new Date().toISOString();
  const name = typeof body['name'] === 'string' ? body['name'].trim() : (existing?.name ?? '');
  if (!name) throw new BadRequestError('Zone name is required');

  const deliveryFee = Number(body['deliveryFee'] ?? existing?.deliveryFee ?? 0);
  const minOrderAmount = Number(body['minOrderAmount'] ?? existing?.minOrderAmount ?? 0);
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0)
    throw new BadRequestError('Valid delivery fee is required');
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0)
    throw new BadRequestError('Valid minimum order amount is required');

  const coordinates = Array.isArray(body['coordinates'])
    ? body['coordinates']
        .map(point => ({
          lat: Number((point as Record<string, unknown>)['lat']),
          lng: Number((point as Record<string, unknown>)['lng']),
        }))
        .filter(point => Number.isFinite(point.lat) && Number.isFinite(point.lng))
    : existing?.coordinates;

  return {
    id: existing?.id ?? randomUUID(),
    name,
    deliveryFee,
    minOrderAmount,
    estimatedTime:
      typeof body['estimatedTime'] === 'string'
        ? body['estimatedTime']
        : (existing?.estimatedTime ?? '30-45 min'),
    isActive:
      typeof body['isActive'] === 'boolean' ? body['isActive'] : (existing?.isActive ?? true),
    ...(coordinates ? { coordinates } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

/** GET /api/admin/restaurants/:id/zones */
export async function listRestaurantZones(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['id'] as string;
    const tenantId = await assertRestaurantAccess(req, restaurantId);
    const zones = await readRestaurantZones(tenantId, restaurantId);
    res.json({ success: true, data: zones });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/restaurants/:id/zones */
export async function createRestaurantZone(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['id'] as string;
    const tenantId = await assertRestaurantAccess(req, restaurantId);
    const zones = await readRestaurantZones(tenantId, restaurantId);
    const zone = normalizeRestaurantZone(req.body as Record<string, unknown>);
    await writeRestaurantZones(tenantId, restaurantId, [...zones, zone]);
    res.status(201).json({ success: true, message: 'Zone created', data: zone });
  } catch (error) {
    next(error);
  }
}

/** PUT /api/admin/restaurants/:id/zones/:zoneId */
export async function updateRestaurantZone(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['id'] as string;
    const zoneId = req.params['zoneId'] as string;
    const tenantId = await assertRestaurantAccess(req, restaurantId);
    const zones = await readRestaurantZones(tenantId, restaurantId);
    const existing = zones.find(zone => zone.id === zoneId);
    if (!existing) throw new NotFoundError('Zone not found');
    const updated = normalizeRestaurantZone(req.body as Record<string, unknown>, existing);
    await writeRestaurantZones(
      tenantId,
      restaurantId,
      zones.map(zone => (zone.id === zoneId ? updated : zone))
    );
    res.json({ success: true, message: 'Zone updated', data: updated });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/restaurants/:id/zones/:zoneId */
export async function deleteRestaurantZone(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const restaurantId = req.params['id'] as string;
    const zoneId = req.params['zoneId'] as string;
    const tenantId = await assertRestaurantAccess(req, restaurantId);
    const zones = await readRestaurantZones(tenantId, restaurantId);
    const nextZones = zones.filter(zone => zone.id !== zoneId);
    if (nextZones.length === zones.length) throw new NotFoundError('Zone not found');
    await writeRestaurantZones(tenantId, restaurantId, nextZones);
    res.json({ success: true, message: 'Zone deleted' });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/restaurants */
export async function createRestaurant(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const body = req.body as Record<string, unknown>;
    const tenantId = getTenantIdFromRequest(req);
    const name = typeof body['name'] === 'string' ? body['name'].trim() : '';
    if (!name) throw new BadRequestError('Restaurant name is required');
    const latitude = Number(body['latitude']);
    const longitude = Number(body['longitude']);
    if (
      body['latitude'] === undefined ||
      body['longitude'] === undefined ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      throw new BadRequestError('Restaurant location coordinates are required');
    }
    const openingTime = (body['openingTime'] as string | undefined)?.trim();
    const closingTime = (body['closingTime'] as string | undefined)?.trim();
    if (!openingTime || !closingTime) {
      throw new BadRequestError('Opening and closing time are required');
    }

    const prepTimeRaw = body['prepTime'] ?? body['prepTimeMinutes'];
    const prepTimeMinutes = Number(prepTimeRaw);
    if (prepTimeRaw === undefined || prepTimeRaw === '' || Number.isNaN(prepTimeMinutes)) {
      throw new BadRequestError('Average prep time is required');
    }

    const minOrderRaw = body['minOrderValue'] ?? body['minOrderAmount'];
    const minOrderAmount = Number(minOrderRaw);
    if (minOrderRaw === undefined || minOrderRaw === '' || Number.isNaN(minOrderAmount)) {
      throw new BadRequestError('Minimum order value is required');
    }

    const deliveryFeeRaw = body['deliveryFee'];
    const deliveryFee = Number(deliveryFeeRaw);
    if (deliveryFeeRaw === undefined || deliveryFeeRaw === '' || Number.isNaN(deliveryFee)) {
      throw new BadRequestError('Delivery fee is required');
    }

    const slugBase =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'restaurant';
    const cuisineTypes = Array.isArray(body['cuisineTypes'])
      ? (body['cuisineTypes'] as string[])
      : typeof body['cuisineType'] === 'string'
        ? body['cuisineType']
            .split(',')
            .map(item => item.trim())
            .filter(Boolean)
        : [];

    const restaurant = await prisma.restaurant.create({
      data: {
        tenantId,
        name,
        slug: `${slugBase}-${Date.now()}`,
        description: (body['description'] as string) ?? '',
        phone: (body['phone'] as string) ?? '',
        email: (body['email'] as string) ?? '',
        addressLine1: (body['address'] as string) ?? (body['addressLine1'] as string) ?? '',
        city: (body['city'] as string) ?? '',
        state: (body['state'] as string) ?? '',
        pincode: (body['pincode'] as string) ?? '',
        latitude,
        longitude,
        cuisineTypes,
        openingTime,
        closingTime,
        prepTimeMinutes,
        minOrderAmount,
        deliveryFee,
        deliveryRadius:
          body['deliveryRadius'] !== undefined ? Number(body['deliveryRadius']) : null,
        logoUrl: (body['logoUrl'] as string) ?? null,
        coverImageUrl: (body['coverImageUrl'] as string) ?? null,
        status: 'ACTIVE' as any,
      },
    });

    const operatingDays = Array.isArray(body['operatingDays'])
      ? (body['operatingDays'] as string[])
      : [];
    if (operatingDays.length > 0) {
      const dayMap: Record<string, number> = {
        Sunday: 0,
        Monday: 1,
        Tuesday: 2,
        Wednesday: 3,
        Thursday: 4,
        Friday: 5,
        Saturday: 6,
      };
      await prisma.operatingHours.createMany({
        data: Object.entries(dayMap).map(([day, dayOfWeek]) => ({
          restaurantId: restaurant.id,
          dayOfWeek,
          openTime: openingTime,
          closeTime: closingTime,
          isClosed: !operatingDays.includes(day),
        })),
      });
    }

    const ownerEmail =
      typeof body['ownerEmail'] === 'string' ? body['ownerEmail'].toLowerCase().trim() : '';
    const ownerPassword = typeof body['ownerPassword'] === 'string' ? body['ownerPassword'] : '';
    const ownerPhone =
      (body['ownerPhone'] as string | undefined) || (body['phone'] as string | undefined) || '';
    let owner = null;

    if (ownerEmail && ownerPassword) {
      owner = await prisma.user.create({
        data: {
          tenantId,
          name: (body['ownerName'] as string | undefined) || `${name} Owner`,
          email: ownerEmail,
          phone: ownerPhone,
          role: 'RESTAURANT_OWNER',
          restaurantId: restaurant.id,
          passwordHash: await bcrypt.hash(ownerPassword, 12),
          isActive: true,
          isVerified: true,
        },
      });
    }

    res
      .status(201)
      .json({ success: true, message: 'Restaurant created', data: { restaurant, owner } });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ADMIN MENU MANAGEMENT (platform-wide)
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/menu — full menu (categories + items) for the default restaurant */
export async function getAdminMenu(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');

    const restaurantId = isPlatformAdmin(req)
      ? (req.query['restaurantId'] as string | undefined)
      : (req.user.restaurantId ?? undefined);
    const where: any = {};
    if (restaurantId) where.restaurantId = restaurantId;

    const categories = await prisma.menuCategory.findMany({
      where,
      include: {
        restaurant: { select: { id: true, name: true } },
        menuItems: {
          orderBy: { sortOrder: 'asc' },
          include: {
            category: { select: { name: true, imageUrl: true } },
            restaurant: { select: { id: true, name: true } },
            customizations: {
              orderBy: { sortOrder: 'asc' },
              include: { options: { orderBy: { sortOrder: 'asc' } } },
            },
          },
        },
      },
      orderBy: [{ restaurantId: 'asc' }, { sortOrder: 'asc' }],
    });

    res.json({ success: true, data: { categories } });
  } catch (error) {
    next(error);
  }
}

/** GET /api/admin/menu/categories */
export async function listAdminCategories(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { prisma } = await import('../../config/database.js');

    const restaurantId = isPlatformAdmin(req)
      ? (req.query['restaurantId'] as string | undefined)
      : (req.user.restaurantId ?? undefined);
    const where: any = {};
    if (restaurantId) where.restaurantId = restaurantId;

    const categories = await prisma.menuCategory.findMany({
      where,
      include: { _count: { select: { menuItems: true } } },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/menu/categories */
export async function createAdminCategory(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { name, description, imageUrl, sortOrder, restaurantId } = req.body as {
      name: string;
      description?: string;
      imageUrl?: string;
      sortOrder?: number;
      restaurantId?: string;
    };
    const { prisma } = await import('../../config/database.js');

    let targetId = isPlatformAdmin(req) ? restaurantId : (req.user.restaurantId ?? undefined);
    if (!targetId) {
      if (!isPlatformAdmin(req)) {
        throw new UnauthorizedError('Outlet user is not assigned to a restaurant');
      }
      const restaurant = await prisma.restaurant.findFirst();
      if (!restaurant) {
        res
          .status(404)
          .json({ success: false, message: 'No restaurant found to attach category to' });
        return;
      }
      targetId = restaurant.id;
    }

    const maxSort = await prisma.menuCategory.aggregate({
      where: { restaurantId: targetId },
      _max: { sortOrder: true },
    });
    const category = await prisma.menuCategory.create({
      data: {
        restaurantId: targetId,
        name,
        description: description ?? '',
        imageUrl: imageUrl ?? null,
        sortOrder: sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
        isActive: true,
      },
    });

    res.status(201).json({ success: true, message: 'Category created', data: category });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/menu/categories/:id */
export async function updateAdminCategory(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const body = req.body as Record<string, unknown>;
    const { prisma } = await import('../../config/database.js');
    const existingCategory = await prisma.menuCategory.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    if (!existingCategory) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }
    requireOutletAccess(req, existingCategory.restaurantId);

    const category = await prisma.menuCategory.update({
      where: { id },
      data: {
        ...(body['name'] !== undefined && { name: body['name'] as string }),
        ...(body['description'] !== undefined && { description: body['description'] as string }),
        ...(body['imageUrl'] !== undefined && { imageUrl: body['imageUrl'] as string }),
        ...(body['sortOrder'] !== undefined && { sortOrder: body['sortOrder'] as number }),
        ...(body['isActive'] !== undefined && { isActive: body['isActive'] as boolean }),
      },
    });

    res.json({ success: true, message: 'Category updated', data: category });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/menu/categories/:id */
export async function deleteAdminCategory(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingCategory = await prisma.menuCategory.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    if (!existingCategory) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }
    requireOutletAccess(req, existingCategory.restaurantId);

    await prisma.menuCategory.delete({ where: { id } });
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
}

/** GET /api/admin/menu/items */
export async function listAdminMenuItems(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const categoryId = req.query['categoryId'] as string | undefined;
    const restaurantId = isPlatformAdmin(req)
      ? (req.query['restaurantId'] as string | undefined)
      : (req.user.restaurantId ?? undefined);
    const search = req.query['search'] as string | undefined;
    const isVeg = req.query['isVeg'];
    const { prisma } = await import('../../config/database.js');

    const where: Record<string, unknown> = {};
    if (categoryId) where['categoryId'] = categoryId;
    if (restaurantId) where['restaurantId'] = restaurantId;
    if (search) where['name'] = { contains: search, mode: 'insensitive' };
    if (isVeg !== undefined) where['isVeg'] = isVeg === 'true';

    const items = await prisma.menuItem.findMany({
      where,
      include: {
        category: { select: { name: true, imageUrl: true } },
        restaurant: { select: { id: true, name: true } },
        customizations: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
      },
      orderBy: [{ restaurantId: 'asc' }, { categoryId: 'asc' }, { sortOrder: 'asc' }],
    });

    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/menu/items */
export async function createAdminMenuItem(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const body = req.body as {
      name: string;
      description?: string;
      price: number;
      categoryId: string;
      imageUrl?: string;
      isVeg?: boolean;
      isAvailable?: boolean;
      preparationTime?: number;
      prepTimeMinutes?: number;
      isBestSeller?: boolean;
      calories?: number;
      protein?: number;
      weight?: string;
      spiceLevel?: number;
      keyIngredients?: string[];
      restaurantIds?: string[];
      portionSizes?: Array<{ name: string; price: number; isDefault?: boolean }>;
    };
    const { prisma } = await import('../../config/database.js');

    // Get the restaurant from the category
    const category = await prisma.menuCategory.findUnique({ where: { id: body.categoryId } });
    if (!category) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    const portionSizes = normalizePortionSizes(body.portionSizes);
    const requestedRestaurantIds = [...new Set((body.restaurantIds ?? []).filter(Boolean))];
    const targetRestaurantIds = isPlatformAdmin(req)
      ? requestedRestaurantIds.length > 0
        ? requestedRestaurantIds
        : [category.restaurantId]
      : ([req.user.restaurantId].filter(Boolean) as string[]);

    if (targetRestaurantIds.length === 0) {
      throw new UnauthorizedError('Outlet user is not assigned to a restaurant');
    }

    const createdItems = [];
    for (const restaurantId of targetRestaurantIds) {
      requireOutletAccess(req, restaurantId);
      let targetCategory =
        restaurantId === category.restaurantId
          ? category
          : await prisma.menuCategory.findFirst({
              where: {
                restaurantId,
                name: { equals: category.name, mode: 'insensitive' },
              },
            });

      if (!targetCategory) {
        const maxCategorySort = await prisma.menuCategory.aggregate({
          where: { restaurantId },
          _max: { sortOrder: true },
        });
        targetCategory = await prisma.menuCategory.create({
          data: {
            restaurantId,
            name: category.name,
            description: category.description ?? '',
            imageUrl: category.imageUrl ?? null,
            sortOrder: (maxCategorySort._max.sortOrder ?? 0) + 1,
            isActive: true,
          },
        });
      }

      const maxSort = await prisma.menuItem.aggregate({
        where: { categoryId: targetCategory.id },
        _max: { sortOrder: true },
      });

      const item = await prisma.menuItem.create({
        data: {
          restaurantId,
          categoryId: targetCategory.id,
          name: body.name,
          description: body.description ?? '',
          price: body.price,
          imageUrl: body.imageUrl ?? null,
          isVeg: body.isVeg ?? true,
          isAvailable: body.isAvailable ?? true,
          prepTimeMinutes: body.prepTimeMinutes ?? body.preparationTime ?? 15,
          isBestSeller: body.isBestSeller ?? false,
          calories: body.calories ?? null,
          protein: body.protein ?? null,
          weight: body.weight ?? null,
          spiceLevel: body.spiceLevel ?? 0,
          keyIngredients: body.keyIngredients ?? [],
          sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
        },
        include: {
          category: { select: { name: true } },
          restaurant: { select: { id: true, name: true } },
        },
      });

      if (portionSizes.length > 0) {
        await upsertPortionSizeGroup(prisma, item.id, portionSizes);
      }
      createdItems.push(item);
    }

    res.status(201).json({
      success: true,
      message:
        createdItems.length > 1 ? 'Menu items created for selected outlets' : 'Menu item created',
      data: createdItems.length === 1 ? createdItems[0] : createdItems,
    });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/menu/items/:id */
export async function updateAdminMenuItem(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const body = req.body as Record<string, unknown>;
    const { prisma } = await import('../../config/database.js');
    const existingItem = await prisma.menuItem.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    if (!existingItem) {
      res.status(404).json({ success: false, message: 'Menu item not found' });
      return;
    }
    requireOutletAccess(req, existingItem.restaurantId);

    const item = await prisma.menuItem.update({
      where: { id },
      data: {
        ...(body['name'] !== undefined && { name: body['name'] as string }),
        ...(body['description'] !== undefined && { description: body['description'] as string }),
        ...(body['price'] !== undefined && { price: Number(body['price']) }),
        ...(body['categoryId'] !== undefined && { categoryId: body['categoryId'] as string }),
        ...(body['imageUrl'] !== undefined && { imageUrl: body['imageUrl'] as string }),
        ...(body['isVeg'] !== undefined && { isVeg: Boolean(body['isVeg']) }),
        ...(body['isAvailable'] !== undefined && { isAvailable: Boolean(body['isAvailable']) }),
        ...(body['prepTimeMinutes'] !== undefined && {
          prepTimeMinutes: Number(body['prepTimeMinutes']),
        }),
        ...(body['preparationTime'] !== undefined && {
          prepTimeMinutes: Number(body['preparationTime']),
        }),
        ...(body['isBestSeller'] !== undefined && { isBestSeller: Boolean(body['isBestSeller']) }),
        ...(body['calories'] !== undefined && {
          calories: body['calories'] !== null ? Number(body['calories']) : null,
        }),
        ...(body['protein'] !== undefined && {
          protein: body['protein'] !== null ? Number(body['protein']) : null,
        }),
        ...(body['weight'] !== undefined && { weight: (body['weight'] as string) || null }),
        ...(body['spiceLevel'] !== undefined && { spiceLevel: Number(body['spiceLevel']) }),
        ...(body['keyIngredients'] !== undefined && {
          keyIngredients: Array.isArray(body['keyIngredients'])
            ? (body['keyIngredients'] as string[])
            : [],
        }),
      },
      include: { category: { select: { name: true } } },
    });

    if (Array.isArray(body['portionSizes'])) {
      const portionSizes = normalizePortionSizes(
        body['portionSizes'] as Array<{ name: string; price: number; isDefault?: boolean }>
      );
      if (portionSizes.length > 0) {
        await upsertPortionSizeGroup(prisma, id, portionSizes);
      } else {
        await deletePortionSizeGroup(prisma, id);
      }
    }

    res.json({ success: true, message: 'Menu item updated', data: item });
  } catch (error) {
    next(error);
  }
}

function normalizePortionSizes(
  raw?: Array<{ name: string; price: number; isDefault?: boolean }>
): Array<{ name: string; price: number; isDefault: boolean }> {
  const sizes = (raw ?? [])
    .map(size => ({
      name: String(size.name ?? '').trim(),
      price: Number(size.price) || 0,
      isDefault: Boolean(size.isDefault),
    }))
    .filter(size => size.name && size.price > 0);

  if (sizes.length < 2) return [];

  const hasDefault = sizes.some(size => size.isDefault);
  return sizes.map((size, index) => ({
    ...size,
    isDefault: hasDefault ? size.isDefault : index === 0,
  }));
}

async function upsertPortionSizeGroup(
  prismaClient: typeof prisma,
  menuItemId: string,
  portionSizes: Array<{ name: string; price: number; isDefault: boolean }>
): Promise<void> {
  const existing = await prismaClient.menuCustomization.findFirst({
    where: {
      menuItemId,
      name: { equals: 'Portion Size', mode: 'insensitive' },
    },
  });

  const group = existing
    ? await prismaClient.menuCustomization.update({
        where: { id: existing.id },
        data: {
          name: 'Portion Size',
          isRequired: true,
          minSelect: 1,
          maxSelect: 1,
        },
      })
    : await prismaClient.menuCustomization.create({
        data: {
          menuItemId,
          name: 'Portion Size',
          isRequired: true,
          minSelect: 1,
          maxSelect: 1,
          sortOrder: 0,
        },
      });

  await prismaClient.menuCustomizationOption.deleteMany({
    where: { customizationId: group.id },
  });

  await prismaClient.menuCustomizationOption.createMany({
    data: portionSizes.map((size, index) => ({
      customizationId: group.id,
      name: size.name,
      price: size.price,
      isDefault: size.isDefault,
      sortOrder: index,
    })),
  });
}

async function deletePortionSizeGroup(
  prismaClient: typeof prisma,
  menuItemId: string
): Promise<void> {
  const existing = await prismaClient.menuCustomization.findFirst({
    where: {
      menuItemId,
      name: { equals: 'Portion Size', mode: 'insensitive' },
    },
  });

  if (!existing) return;

  await prismaClient.menuCustomizationOption.deleteMany({
    where: { customizationId: existing.id },
  });
  await prismaClient.menuCustomization.delete({
    where: { id: existing.id },
  });
}

/** PATCH /api/admin/menu/items/:id/availability */
export async function toggleAdminItemAvailability(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { isAvailable } = req.body as { isAvailable: boolean };
    const { prisma } = await import('../../config/database.js');
    const existingItem = await prisma.menuItem.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    if (!existingItem) {
      res.status(404).json({ success: false, message: 'Menu item not found' });
      return;
    }
    requireOutletAccess(req, existingItem.restaurantId);

    const item = await prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });

    res.json({
      success: true,
      message: `Item ${isAvailable ? 'enabled' : 'disabled'}`,
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/menu/items/:id */
export async function deleteAdminMenuItem(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingItem = await prisma.menuItem.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    if (!existingItem) {
      res.status(404).json({ success: false, message: 'Menu item not found' });
      return;
    }
    requireOutletAccess(req, existingItem.restaurantId);

    // Schema has onDelete: SetNull on OrderItem.menuItemId so FK is cleared
    // automatically — order history is preserved via name/price snapshots.
    await prisma.menuItem.delete({ where: { id } });
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// MENU ITEM ADD-ONS / CUSTOMIZATIONS
// ─────────────────────────────────────────────────────────────

/** GET /api/admin/menu/items/:id/addons */
export async function listItemAddons(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const menuItemId = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: { restaurantId: true },
    });
    if (!existingItem) {
      res.status(404).json({ success: false, message: 'Menu item not found' });
      return;
    }
    requireOutletAccess(req, existingItem.restaurantId);

    const addons = await prisma.menuCustomization.findMany({
      where: { menuItemId },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ success: true, data: addons });
  } catch (error) {
    next(error);
  }
}

/** POST /api/admin/menu/items/:id/addons */
export async function createItemAddon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const menuItemId = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: { restaurantId: true },
    });
    if (!existingItem) {
      res.status(404).json({ success: false, message: 'Menu item not found' });
      return;
    }
    requireOutletAccess(req, existingItem.restaurantId);

    const body = req.body as {
      name: string;
      isRequired?: boolean;
      minSelect?: number;
      maxSelect?: number;
      options?: Array<{ name: string; price: number; isDefault?: boolean }>;
    };

    if (!body.name) {
      res.status(400).json({ success: false, message: 'Name is required' });
      return;
    }

    const maxSort = await prisma.menuCustomization.aggregate({
      where: { menuItemId },
      _max: { sortOrder: true },
    });

    const createData: any = {
      menuItemId,
      name: body.name,
      isRequired: body.isRequired ?? false,
      minSelect: body.minSelect ?? 0,
      maxSelect: body.maxSelect ?? 1,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    };

    if (body.options && body.options.length > 0) {
      createData.options = {
        create: body.options.map((opt, idx) => ({
          name: opt.name,
          price: opt.price ?? 0,
          isDefault: opt.isDefault ?? false,
          sortOrder: idx,
        })),
      };
    }

    const addon = await prisma.menuCustomization.create({
      data: createData,
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });

    res.status(201).json({ success: true, message: 'Add-on group created', data: addon });
  } catch (error) {
    next(error);
  }
}

/** PATCH /api/admin/menu/addons/:id */
export async function updateItemAddon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingAddon = await prisma.menuCustomization.findUnique({
      where: { id },
      select: { menuItem: { select: { restaurantId: true } } },
    });
    if (!existingAddon) {
      res.status(404).json({ success: false, message: 'Add-on group not found' });
      return;
    }
    requireOutletAccess(req, existingAddon.menuItem.restaurantId);

    const body = req.body as {
      name?: string;
      isRequired?: boolean;
      minSelect?: number;
      maxSelect?: number;
      options?: Array<{ id?: string; name: string; price: number; isDefault?: boolean }>;
    };

    // Update the customization group
    await prisma.menuCustomization.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.isRequired !== undefined && { isRequired: body.isRequired }),
        ...(body.minSelect !== undefined && { minSelect: body.minSelect }),
        ...(body.maxSelect !== undefined && { maxSelect: body.maxSelect }),
      },
    });

    // If options are provided, replace all options (delete old + create new)
    if (body.options) {
      await prisma.menuCustomizationOption.deleteMany({ where: { customizationId: id } });
      if (body.options.length > 0) {
        await prisma.menuCustomizationOption.createMany({
          data: body.options.map((opt, idx) => ({
            customizationId: id,
            name: opt.name,
            price: opt.price ?? 0,
            isDefault: opt.isDefault ?? false,
            sortOrder: idx,
          })),
        });
      }
    }

    // Return updated addon with options
    const updated = await prisma.menuCustomization.findUnique({
      where: { id },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });

    res.json({ success: true, message: 'Add-on group updated', data: updated });
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/admin/menu/addons/:id */
export async function deleteItemAddon(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { prisma } = await import('../../config/database.js');
    const existingAddon = await prisma.menuCustomization.findUnique({
      where: { id },
      select: { menuItem: { select: { restaurantId: true } } },
    });
    if (!existingAddon) {
      res.status(404).json({ success: false, message: 'Add-on group not found' });
      return;
    }
    requireOutletAccess(req, existingAddon.menuItem.restaurantId);

    await prisma.menuCustomization.delete({ where: { id } });
    res.json({ success: true, message: 'Add-on group deleted' });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// STACKFOOD-STYLE ADMIN EXTENSIONS
// ─────────────────────────────────────────────────────────────

const ROLE_PERMISSIONS = [
  'dashboard.view',
  'restaurants.manage',
  'applications.review',
  'menu.manage',
  'orders.manage',
  'dispatch.manage',
  'deliverymen.manage',
  'campaigns.manage',
  'finance.manage',
  'refunds.manage',
  'reports.view',
  'settings.manage',
  'roles.manage',
] as const;

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || `restaurant-${Date.now()}`;
}

function toOwnerType(value?: string): 'ADMIN' | 'RESTAURANT' | 'DELIVERYMAN' | 'CUSTOMER' {
  const normalized = (value || 'ADMIN').toUpperCase();
  if (['ADMIN', 'RESTAURANT', 'DELIVERYMAN', 'CUSTOMER'].includes(normalized)) {
    return normalized as 'ADMIN' | 'RESTAURANT' | 'DELIVERYMAN' | 'CUSTOMER';
  }
  throw new BadRequestError('Invalid owner type');
}

async function ensureWallet(
  prismaClient: typeof prisma,
  tenantId: string,
  ownerType: 'ADMIN' | 'RESTAURANT' | 'DELIVERYMAN' | 'CUSTOMER',
  ownerId: string
) {
  return (prismaClient as any).wallet.upsert({
    where: { tenantId_ownerType_ownerId: { tenantId, ownerType, ownerId } },
    update: {},
    create: { tenantId, ownerType, ownerId, balance: 0, holdAmount: 0 },
  });
}

async function createWalletTransaction(
  prismaClient: typeof prisma,
  params: {
    tenantId: string;
    ownerType: 'ADMIN' | 'RESTAURANT' | 'DELIVERYMAN' | 'CUSTOMER';
    ownerId: string;
    type: 'CREDIT' | 'DEBIT' | 'HOLD' | 'RELEASE' | 'ADJUSTMENT';
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
    createdBy?: string;
  }
) {
  const wallet = await ensureWallet(
    prismaClient,
    params.tenantId,
    params.ownerType,
    params.ownerId
  );
  const signedAmount = ['DEBIT', 'HOLD'].includes(params.type)
    ? -Math.abs(params.amount)
    : Math.abs(params.amount);
  const closingBalance = Number(wallet.balance) + signedAmount;
  const updatedWallet = await (prismaClient as any).wallet.update({
    where: { id: wallet.id },
    data: { balance: closingBalance },
  });

  return (prismaClient as any).walletTransaction.create({
    data: {
      tenantId: params.tenantId,
      walletId: wallet.id,
      ownerType: params.ownerType,
      ownerId: params.ownerId,
      type: params.type,
      amount: Math.abs(params.amount),
      openingBalance: wallet.balance,
      closingBalance: updatedWallet.balance,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      note: params.note,
      createdBy: params.createdBy,
    },
  });
}

async function callRazorpayX(
  pathname: string,
  body: Record<string, unknown>,
  idempotencyKey?: string
) {
  if (envConfig.RAZORPAYX_PAYOUT_MODE !== 'live') {
    return {
      id: `mock_${randomUUID()}`,
      status: 'processed',
      utr: `MOCK${Date.now()}`,
      mock: true,
    };
  }
  if (!envConfig.RAZORPAY_KEY_ID || !envConfig.RAZORPAY_KEY_SECRET) {
    throw new BadRequestError('RazorpayX credentials are not configured');
  }

  const auth = Buffer.from(
    `${envConfig.RAZORPAY_KEY_ID}:${envConfig.RAZORPAY_KEY_SECRET}`
  ).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1/${pathname}`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'X-Payout-Idempotency': idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as any;
  if (!response.ok) {
    throw new BadRequestError(payload?.error?.description || 'RazorpayX request failed');
  }
  return payload;
}

function mapApplicationType(type: 'RESTAURANT' | 'DELIVERYMAN') {
  return type === 'RESTAURANT' ? 'restaurants' : 'deliverymen';
}

async function listApplications(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
  type: 'RESTAURANT' | 'DELIVERYMAN'
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const status = (req.query['status'] as string | undefined)?.toUpperCase();
    const where: Record<string, unknown> = { tenantId, type };
    if (status && status !== 'ALL') where['status'] = status;
    const applications = await (prisma as any).partnerApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: { applications } });
  } catch (error) {
    next(error);
  }
}

export async function listRestaurantApplications(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  return listApplications(req, res, next, 'RESTAURANT');
}

export async function listDeliverymanApplications(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  return listApplications(req, res, next, 'DELIVERYMAN');
}

async function createApplication(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
  type: 'RESTAURANT' | 'DELIVERYMAN'
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const body = req.body as Record<string, any>;
    const applicantName = String(body['applicantName'] || body['name'] || '').trim();
    const phone = String(body['phone'] || '').trim();
    if (!applicantName || !phone)
      throw new BadRequestError('Applicant name and phone are required');

    const application = await (prisma as any).partnerApplication.create({
      data: {
        tenantId,
        type,
        applicantName,
        phone,
        email: body['email'] || null,
        businessName: body['businessName'] || body['restaurantName'] || null,
        vehicleType: body['vehicleType'] || null,
        city: body['city'] || null,
        state: body['state'] || null,
        pincode: body['pincode'] || null,
        addressLine1: body['addressLine1'] || body['address'] || null,
        payload: body,
      },
    });

    res
      .status(201)
      .json({
        success: true,
        message: `${mapApplicationType(type)} application created`,
        data: application,
      });
  } catch (error) {
    next(error);
  }
}

export async function createRestaurantApplication(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  return createApplication(req, res, next, 'RESTAURANT');
}

export async function createDeliverymanApplication(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  return createApplication(req, res, next, 'DELIVERYMAN');
}

export async function reviewPartnerApplication(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { status, rejectionReason } = req.body as {
      status?: 'APPROVED' | 'REJECTED';
      rejectionReason?: string;
    };
    if (status !== 'APPROVED' && status !== 'REJECTED')
      throw new BadRequestError('Status must be APPROVED or REJECTED');

    const application = await (prisma as any).partnerApplication.findUnique({ where: { id } });
    if (!application) throw new NotFoundError('Application not found');

    let createdUserId: string | null = application.createdUserId ?? null;
    let createdRestaurantId: string | null = application.createdRestaurantId ?? null;

    if (status === 'APPROVED' && application.status !== 'APPROVED') {
      const payload = application.payload || {};
      if (application.type === 'DELIVERYMAN') {
        const existingUser = await prisma.user.findUnique({
          where: { tenantId_phone: { tenantId: application.tenantId, phone: application.phone } },
        });
        if (!existingUser) {
          const passwordHash = await bcrypt.hash(String(payload.password || '12345678'), 10);
          const user = await prisma.user.create({
            data: {
              tenantId: application.tenantId,
              phone: application.phone,
              email: application.email,
              name: application.applicantName,
              passwordHash,
              role: 'DELIVERY_PARTNER',
              isActive: true,
              isVerified: false,
            },
          });
          createdUserId = user.id;
          await ensureWallet(prisma, application.tenantId, 'DELIVERYMAN', user.id);
        } else {
          const updatedUser = await prisma.user.update({
            where: { id: existingUser.id },
            data: {
              name: application.applicantName,
              email: application.email,
              role: 'DELIVERY_PARTNER',
              isActive: true,
              isVerified: existingUser.isVerified,
            },
          });
          createdUserId = updatedUser.id;
          await ensureWallet(prisma, application.tenantId, 'DELIVERYMAN', updatedUser.id);
        }
      } else {
        const slug = slugify(application.businessName || application.applicantName);
        const restaurant = await prisma.restaurant.create({
          data: {
            tenantId: application.tenantId,
            name: application.businessName || application.applicantName,
            slug: `${slug}-${Date.now().toString(36)}`,
            phone: application.phone,
            email: application.email,
            addressLine1: application.addressLine1 || 'Address pending',
            city: application.city || 'City pending',
            state: application.state || 'State pending',
            pincode: application.pincode || '000000',
            status: 'INACTIVE',
            isOpen: false,
          },
        });
        createdRestaurantId = restaurant.id;
        await ensureWallet(prisma, application.tenantId, 'RESTAURANT', restaurant.id);
      }
    }

    const updated = await (prisma as any).partnerApplication.update({
      where: { id },
      data: {
        status,
        rejectionReason: status === 'REJECTED' ? (rejectionReason ?? null) : null,
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        createdUserId,
        createdRestaurantId,
      },
    });
    res.json({ success: true, message: 'Application reviewed', data: updated });
  } catch (error) {
    next(error);
  }
}

export async function listOwnerDocuments(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const ownerId = req.params['id'] as string;
    const documents = await (prisma as any).kycDocument.findMany({
      where: { tenantId, ownerId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { documents } });
  } catch (error) {
    next(error);
  }
}

export async function createDeliverymanDocument(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const ownerId = req.params['id'] as string;
    const { documentType, documentNumber, fileUrl } = req.body as Record<string, string>;
    if (!documentType) throw new BadRequestError('Document type is required');
    const document = await (prisma as any).kycDocument.create({
      data: {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId,
        documentType,
        documentNumber: documentNumber || null,
        fileUrl: fileUrl || null,
      },
    });
    res.status(201).json({ success: true, message: 'Document added', data: document });
  } catch (error) {
    next(error);
  }
}

export async function reviewOwnerDocument(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const documentId = req.params['documentId'] as string;
    const { status, note } = req.body as {
      status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
      note?: string;
    };
    if (!status) throw new BadRequestError('Document status is required');
    const document = await (prisma as any).kycDocument.update({
      where: { id: documentId },
      data: { status, note: note ?? null, reviewedBy: req.user.id, reviewedAt: new Date() },
    });
    if (document.ownerType === 'DELIVERYMAN') {
      await syncDeliverymanApproval(document.tenantId, document.ownerId);
    }
    res.json({ success: true, message: 'Document reviewed', data: document });
  } catch (error) {
    next(error);
  }
}

export async function getDeliverymanVehicle(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const deliverymanId = req.params['id'] as string;
    const vehicle = await (prisma as any).deliveryVehicle.findFirst({
      where: { tenantId, deliverymanId },
    });
    res.json({ success: true, data: vehicle });
  } catch (error) {
    next(error);
  }
}

export async function upsertDeliverymanVehicle(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const deliverymanId = req.params['id'] as string;
    const body = req.body as Record<string, any>;
    if (!body['vehicleType']) throw new BadRequestError('Vehicle type is required');
    const existing = await (prisma as any).deliveryVehicle.findFirst({
      where: { tenantId, deliverymanId },
    });
    const data = {
      tenantId,
      deliverymanId,
      vehicleType: body['vehicleType'],
      vehicleNumber: body['vehicleNumber'] || null,
      licenseNumber: body['licenseNumber'] || null,
      insuranceNumber: body['insuranceNumber'] || null,
      isActive: body['isActive'] ?? true,
    };
    const vehicle = existing
      ? await (prisma as any).deliveryVehicle.update({ where: { id: existing.id }, data })
      : await (prisma as any).deliveryVehicle.create({ data });
    await syncDeliverymanApproval(tenantId, deliverymanId);
    res.json({ success: true, message: 'Vehicle saved', data: vehicle });
  } catch (error) {
    next(error);
  }
}

export async function updateDeliverymanZone(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const deliverymanId = req.params['id'] as string;
    const { zoneId, isOnline } = req.body as { zoneId?: string; isOnline?: boolean };
    const activeShift = await (prisma as any).deliveryShift.findFirst({
      where: { tenantId, deliverymanId, endsAt: null },
    });
    const data = {
      tenantId,
      deliverymanId,
      zoneId: zoneId || null,
      isOnline: isOnline ?? activeShift?.isOnline ?? false,
      startsAt: activeShift?.startsAt ?? new Date(),
      lastSeenAt: new Date(),
    };
    const shift = activeShift
      ? await (prisma as any).deliveryShift.update({ where: { id: activeShift.id }, data })
      : await (prisma as any).deliveryShift.create({ data });
    res.json({ success: true, message: 'Deliveryman zone updated', data: shift });
  } catch (error) {
    next(error);
  }
}

export async function autoAssignDispatchOrders(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const orders = await prisma.order.findMany({
      where: {
        tenantId,
        deliveryPartnerId: null,
        status: { in: ['CONFIRMED', 'PREPARING', 'READY'] },
      },
      take: 50,
      orderBy: { createdAt: 'asc' },
    });
    const assignments = [];
    for (const order of orders) {
      const updatedOrder = await autoAssignDeliveryPartner(order.id);
      if (!updatedOrder?.deliveryPartnerId) continue;
      assignments.push({ orderId: order.id, deliverymanId: updatedOrder.deliveryPartnerId });
    }
    res.json({ success: true, message: 'Auto assignment complete', data: { assignments } });
  } catch (error) {
    next(error);
  }
}

export async function listWallets(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const ownerType = req.query['ownerType']
      ? toOwnerType(req.query['ownerType'] as string)
      : undefined;
    await settleDeliveredOrdersForTenant(tenantId, req.query['ownerId'] as string | undefined);
    const wallets = await (prisma as any).wallet.findMany({
      where: { tenantId, ...(ownerType ? { ownerType } : {}) },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });
    const idsByType = wallets.reduce((map: Map<string, string[]>, wallet: any) => {
      const rows = map.get(wallet.ownerType) ?? [];
      rows.push(wallet.ownerId);
      map.set(wallet.ownerType, rows);
      return map;
    }, new Map<string, string[]>());
    const [users, restaurants, orderCounts, latestTransactions] = await Promise.all([
      prisma.user.findMany({
        where: {
          tenantId,
          id: { in: [...(idsByType.get('DELIVERYMAN') ?? []), ...(idsByType.get('CUSTOMER') ?? []), ...(idsByType.get('ADMIN') ?? [])] },
        },
        select: { id: true, name: true, phone: true, email: true },
      }),
      prisma.restaurant.findMany({
        where: { tenantId, id: { in: idsByType.get('RESTAURANT') ?? [] } },
        select: { id: true, name: true, phone: true, city: true },
      }),
      prisma.order.groupBy({
        by: ['restaurantId'],
        where: { tenantId, status: 'DELIVERED', restaurantId: { in: idsByType.get('RESTAURANT') ?? [] } } as any,
        _count: { id: true },
      }),
      (prisma as any).walletTransaction.findMany({
        where: { tenantId, walletId: { in: wallets.map((wallet: any) => wallet.id) } },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
    ]);
    const userMap = new Map(users.map((user) => [user.id, user]));
    const restaurantMap = new Map(restaurants.map((restaurant) => [restaurant.id, restaurant]));
    const restaurantOrderCountMap = new Map(orderCounts.map((row) => [row.restaurantId, row._count.id]));
    const latestTxMap = new Map<string, any>();
    for (const transaction of latestTransactions) {
      if (!transaction.walletId || latestTxMap.has(transaction.walletId)) continue;
      latestTxMap.set(transaction.walletId, transaction);
    }
    const deliveryOrderCounts = await prisma.order.groupBy({
      by: ['deliveryPartnerId'],
      where: {
        tenantId,
        status: 'DELIVERED',
        deliveryPartnerId: { in: idsByType.get('DELIVERYMAN') ?? [] },
      } as any,
      _count: { id: true },
    });
    const deliveryOrderCountMap = new Map(deliveryOrderCounts.map((row) => [row.deliveryPartnerId, row._count.id]));
    res.json({
      success: true,
      data: {
        wallets: wallets.map((wallet: any) => {
          const user = userMap.get(wallet.ownerId);
          const restaurant = restaurantMap.get(wallet.ownerId);
          const latestTransaction = latestTxMap.get(wallet.id);
          return {
            ...wallet,
            ownerName: restaurant?.name ?? user?.name ?? (wallet.ownerType === 'ADMIN' ? 'Food4Campus Admin' : wallet.ownerId),
            ownerPhone: restaurant?.phone ?? user?.phone ?? null,
            ownerEmail: user?.email ?? null,
            completedOrders:
              wallet.ownerType === 'RESTAURANT'
                ? restaurantOrderCountMap.get(wallet.ownerId) ?? 0
                : wallet.ownerType === 'DELIVERYMAN'
                  ? deliveryOrderCountMap.get(wallet.ownerId) ?? 0
                  : null,
            latestOrderId: latestTransaction?.referenceId ?? null,
            latestActivityAt: latestTransaction?.createdAt ?? wallet.updatedAt,
            latestNote: latestTransaction?.note ?? null,
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function listWalletTransactions(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const ownerType = req.query['ownerType']
      ? toOwnerType(req.query['ownerType'] as string)
      : undefined;
    const ownerId = req.query['ownerId'] as string | undefined;
    const transactions = await (prisma as any).walletTransaction.findMany({
      where: { tenantId, ...(ownerType ? { ownerType } : {}), ...(ownerId ? { ownerId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    const orderIds = transactions
      .filter((transaction: any) => transaction.referenceId)
      .map((transaction: any) => transaction.referenceId);
    const orders = await prisma.order.findMany({
      where: { tenantId, id: { in: orderIds } },
      select: { id: true, orderNumber: true, status: true, total: true, paymentMethod: true, paymentStatus: true, deliveredAt: true },
    });
    const orderMap = new Map(orders.map((order) => [order.id, order]));
    res.json({
      success: true,
      data: {
        transactions: transactions.map((transaction: any) => ({
          ...transaction,
          order: transaction.referenceId ? orderMap.get(transaction.referenceId) ?? null : null,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createWalletAdjustment(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { ownerType, ownerId, type, amount, note } = req.body as Record<string, any>;
    if (!ownerId || !amount) throw new BadRequestError('Owner and amount are required');
    const transaction = await createWalletTransaction(prisma, {
      tenantId,
      ownerType: toOwnerType(ownerType),
      ownerId,
      type: type || 'ADJUSTMENT',
      amount: Number(amount),
      referenceType: 'ADMIN_ADJUSTMENT',
      note,
      createdBy: req.user.id,
    });
    res.status(201).json({ success: true, message: 'Wallet adjusted', data: transaction });
  } catch (error) {
    next(error);
  }
}

export async function listWithdrawRequests(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const status = req.query['status'] as string | undefined;
    const requests = await (prisma as any).withdrawRequest.findMany({
      where: { tenantId, ...(status && status !== 'ALL' ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, data: { requests } });
  } catch (error) {
    next(error);
  }
}

export async function createWithdrawRequest(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { ownerType, ownerId, amount, fundAccountType, bankAccount, upi, note } =
      req.body as Record<string, any>;
    if (!ownerId || !amount) throw new BadRequestError('Owner and amount are required');
    const normalizedOwnerType = toOwnerType(ownerType);
    const wallet = await ensureWallet(prisma, tenantId, normalizedOwnerType, ownerId);
    const request = await (prisma as any).withdrawRequest.create({
      data: {
        tenantId,
        ownerType: normalizedOwnerType,
        ownerId,
        walletId: wallet.id,
        amount: Number(amount),
        fundAccountType: fundAccountType || null,
        bankAccount: bankAccount || null,
        upi: upi || null,
        note: note || null,
        requestedBy: req.user.id,
      },
    });
    res.status(201).json({ success: true, message: 'Withdraw request created', data: request });
  } catch (error) {
    next(error);
  }
}

export async function reviewWithdrawRequest(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { status, note } = req.body as { status?: string; note?: string };
    if (!status) throw new BadRequestError('Status is required');
    const request = await (prisma as any).withdrawRequest.update({
      where: { id },
      data: { status, note: note ?? undefined, reviewedBy: req.user.id, reviewedAt: new Date() },
    });
    res.json({ success: true, message: 'Withdraw request updated', data: request });
  } catch (error) {
    next(error);
  }
}

export async function listCashCollections(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const status = req.query['status'] as string | undefined;
    const collections = await (prisma as any).cashCollection.findMany({
      where: { tenantId, ...(status && status !== 'ALL' ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, data: { collections } });
  } catch (error) {
    next(error);
  }
}

export async function createCashCollection(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { collectorType, collectorId, orderId, amount, note } = req.body as Record<string, any>;
    if (!collectorId || !amount) throw new BadRequestError('Collector and amount are required');
    const collection = await (prisma as any).cashCollection.create({
      data: {
        tenantId,
        collectorType: toOwnerType(collectorType),
        collectorId,
        orderId: orderId || null,
        amount: Number(amount),
        note: note || null,
      },
    });
    res.status(201).json({ success: true, message: 'Cash collection created', data: collection });
  } catch (error) {
    next(error);
  }
}

export async function updateCashCollection(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { status, note } = req.body as { status?: string; note?: string };
    if (!status) throw new BadRequestError('Status is required');
    const collection = await (prisma as any).cashCollection.update({
      where: { id },
      data: {
        status,
        note: note ?? undefined,
        collectedBy: status === 'COLLECTED' ? req.user.id : undefined,
        collectedAt: status === 'COLLECTED' ? new Date() : undefined,
      },
    });
    res.json({ success: true, message: 'Cash collection updated', data: collection });
  } catch (error) {
    next(error);
  }
}

export async function createRazorpayXContact(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const { name, email, contact, type = 'vendor', reference_id } = req.body as Record<string, any>;
    if (!name || !contact) throw new BadRequestError('Name and contact are required');
    const payload = await callRazorpayX('contacts', { name, email, contact, type, reference_id });
    res.json({ success: true, message: 'RazorpayX contact created', data: payload });
  } catch (error) {
    next(error);
  }
}

export async function listPayoutAttempts(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const attempts = await (prisma as any).payoutAttempt.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, data: { attempts } });
  } catch (error) {
    next(error);
  }
}

export async function createRazorpayXFundAccount(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const body = req.body as Record<string, any>;
    if (!body['contact_id'] || !body['account_type'])
      throw new BadRequestError('contact_id and account_type are required');
    const payload = await callRazorpayX('fund_accounts', body);
    res.json({ success: true, message: 'RazorpayX fund account created', data: payload });
  } catch (error) {
    next(error);
  }
}

export async function processPayout(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const withdrawRequestId = req.params['id'] as string;
    const request = await (prisma as any).withdrawRequest.findUnique({
      where: { id: withdrawRequestId },
    });
    if (!request) throw new NotFoundError('Withdraw request not found');
    const idempotencyKey = `withdraw_${withdrawRequestId}_${randomUUID()}`;
    const fundAccountId = request.razorpayFundAccountId || req.body?.fundAccountId;
    const payoutBody = {
      account_number: envConfig.RAZORPAYX_ACCOUNT_NUMBER,
      fund_account_id: fundAccountId,
      amount: Math.round(Number(request.amount) * 100),
      currency: 'INR',
      mode: req.body?.mode || 'IMPS',
      purpose: req.body?.purpose || 'payout',
      queue_if_low_balance: true,
      reference_id: withdrawRequestId,
      narration: 'Food4Campus payout',
    };

    const attempt = await (prisma as any).payoutAttempt.create({
      data: {
        tenantId: request.tenantId,
        withdrawRequestId,
        ownerType: request.ownerType,
        ownerId: request.ownerId,
        amount: request.amount,
        status: 'PROCESSING',
        idempotencyKey,
        razorpayContactId: request.razorpayContactId,
        razorpayFundAccountId: fundAccountId || null,
        attempts: 1,
        requestPayload: payoutBody,
      },
    });

    try {
      const responsePayload = (await callRazorpayX('payouts', payoutBody, idempotencyKey)) as any;
      const status =
        responsePayload.status === 'processed' || responsePayload.mock ? 'PAID' : 'PROCESSING';
      const updatedAttempt = await (prisma as any).payoutAttempt.update({
        where: { id: attempt.id },
        data: {
          status,
          razorpayPayoutId: responsePayload.id,
          utr: responsePayload.utr || null,
          responsePayload,
          processedAt: status === 'PAID' ? new Date() : null,
        },
      });
      await (prisma as any).withdrawRequest.update({
        where: { id: withdrawRequestId },
        data: { status: status === 'PAID' ? 'PAID' : 'PROCESSING' },
      });
      if (status === 'PAID') {
        await createWalletTransaction(prisma, {
          tenantId: request.tenantId,
          ownerType: request.ownerType,
          ownerId: request.ownerId,
          type: 'DEBIT',
          amount: request.amount,
          referenceType: 'WITHDRAW_REQUEST',
          referenceId: withdrawRequestId,
          note: 'Payout processed',
          createdBy: req.user.id,
        });
      }
      res.json({ success: true, message: 'Payout processed', data: updatedAttempt });
    } catch (error: any) {
      const failedAttempt = await (prisma as any).payoutAttempt.update({
        where: { id: attempt.id },
        data: { status: 'FAILED', failureReason: error?.message || 'Payout failed' },
      });
      await (prisma as any).withdrawRequest.update({
        where: { id: withdrawRequestId },
        data: { status: 'FAILED' },
      });
      res
        .status(400)
        .json({ success: false, message: failedAttempt.failureReason, data: failedAttempt });
    }
  } catch (error) {
    next(error);
  }
}

export async function listRefundRequests(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const requests = await (prisma as any).refundRequest.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    const [orders, users] = await Promise.all([
      prisma.order.findMany({
        where: { tenantId, id: { in: requests.map((request: any) => request.orderId) } },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentMethod: true,
          paymentStatus: true,
          total: true,
          restaurant: { select: { name: true } },
        },
      }),
      prisma.user.findMany({
        where: { tenantId, id: { in: requests.map((request: any) => request.userId).filter(Boolean) } },
        select: { id: true, name: true, phone: true, email: true },
      }),
    ]);
    const orderMap = new Map(orders.map((order) => [order.id, order]));
    const userMap = new Map(users.map((user) => [user.id, user]));
    res.json({
      success: true,
      data: {
        requests: requests.map((request: any) => {
          const order = orderMap.get(request.orderId);
          const user = request.userId ? userMap.get(request.userId) : null;
          return {
            ...request,
            orderNumber: order?.orderNumber ?? request.orderId,
            orderStatus: order?.status ?? null,
            paymentMethod: order?.paymentMethod ?? null,
            paymentStatus: order?.paymentStatus ?? null,
            restaurantName: order?.restaurant?.name ?? null,
            customerName: user?.name ?? 'Customer',
            customerPhone: user?.phone ?? null,
            customerEmail: user?.email ?? null,
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createRefundRequest(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { orderId, amount, reason } = req.body as Record<string, any>;
    if (!orderId || !amount) throw new BadRequestError('Order and amount are required');
    const request = await (prisma as any).refundRequest.create({
      data: { tenantId, orderId, amount: Number(amount), reason: reason || null },
    });
    res.status(201).json({ success: true, message: 'Refund request created', data: request });
  } catch (error) {
    next(error);
  }
}

export async function updateRefundRequest(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const { status, adminNote } = req.body as Record<string, any>;
    if (!status) throw new BadRequestError('Status is required');
    const request = await (prisma as any).refundRequest.update({
      where: { id },
      data: {
        status,
        adminNote: adminNote || null,
        processedBy: req.user.id,
        processedAt: new Date(),
      },
    });
    res.json({ success: true, message: 'Refund request updated', data: request });
  } catch (error) {
    next(error);
  }
}

export async function listCancellationReasons(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const reasons = await (prisma as any).cancellationReason.findMany({
      where: { tenantId },
      orderBy: [{ role: 'asc' }, { sortOrder: 'asc' }],
    });
    res.json({ success: true, data: { reasons } });
  } catch (error) {
    next(error);
  }
}

export async function createCancellationReason(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { role, reason, sortOrder } = req.body as Record<string, any>;
    if (!role || !reason) throw new BadRequestError('Role and reason are required');
    const item = await (prisma as any).cancellationReason.create({
      data: { tenantId, role, reason, sortOrder: Number(sortOrder || 0) },
    });
    res.status(201).json({ success: true, message: 'Cancellation reason created', data: item });
  } catch (error) {
    next(error);
  }
}

export async function updateCancellationReason(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const item = await (prisma as any).cancellationReason.update({ where: { id }, data: req.body });
    res.json({ success: true, message: 'Cancellation reason updated', data: item });
  } catch (error) {
    next(error);
  }
}

export async function deleteCancellationReason(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    await (prisma as any).cancellationReason.delete({ where: { id } });
    res.json({ success: true, message: 'Cancellation reason deleted' });
  } catch (error) {
    next(error);
  }
}

export async function getLoyaltyOverview(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const [earned, spent, transactions] = await Promise.all([
      (prisma as any).loyaltyPointTransaction.aggregate({
        where: { tenantId, points: { gt: 0 } },
        _sum: { points: true },
      }),
      (prisma as any).loyaltyPointTransaction.aggregate({
        where: { tenantId, points: { lt: 0 } },
        _sum: { points: true },
      }),
      (prisma as any).loyaltyPointTransaction.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    res.json({
      success: true,
      data: {
        earned: earned._sum.points ?? 0,
        spent: Math.abs(spent._sum.points ?? 0),
        transactions,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createLoyaltyTransaction(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { userId, points, type, note } = req.body as Record<string, any>;
    if (!userId || !points || !type)
      throw new BadRequestError('User, points and type are required');
    const transaction = await (prisma as any).loyaltyPointTransaction.create({
      data: { tenantId, userId, points: Number(points), type, note: note || null },
    });
    res
      .status(201)
      .json({ success: true, message: 'Loyalty transaction created', data: transaction });
  } catch (error) {
    next(error);
  }
}

export async function listReferrals(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const referrals = await (prisma as any).referral.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, data: { referrals } });
  } catch (error) {
    next(error);
  }
}

export async function updateReferral(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const referral = await (prisma as any).referral.update({ where: { id }, data: req.body });
    res.json({ success: true, message: 'Referral updated', data: referral });
  } catch (error) {
    next(error);
  }
}

export async function listNotificationTemplates(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const templates = await (prisma as any).notificationTemplate.findMany({
      where: { tenantId },
      orderBy: [{ channel: 'asc' }, { event: 'asc' }],
    });
    res.json({ success: true, data: { templates } });
  } catch (error) {
    next(error);
  }
}

export async function upsertNotificationTemplate(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const { channel, event, title, body, variables, isActive } = req.body as Record<string, any>;
    if (!channel || !event || !title || !body)
      throw new BadRequestError('Channel, event, title and body are required');
    const template = await (prisma as any).notificationTemplate.upsert({
      where: { tenantId_channel_event: { tenantId, channel, event } },
      update: { title, body, variables: variables || [], isActive: isActive ?? true },
      create: {
        tenantId,
        channel,
        event,
        title,
        body,
        variables: variables || [],
        isActive: isActive ?? true,
      },
    });
    res.json({ success: true, message: 'Notification template saved', data: template });
  } catch (error) {
    next(error);
  }
}

export async function updateNotificationTemplate(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const id = req.params['id'] as string;
    const template = await (prisma as any).notificationTemplate.update({
      where: { id },
      data: req.body,
    });
    res.json({ success: true, message: 'Notification template updated', data: template });
  } catch (error) {
    next(error);
  }
}

export async function listPermissions(_req: AdminRequest, res: Response): Promise<void> {
  res.json({ success: true, data: { permissions: ROLE_PERMISSIONS } });
}

export async function listRolePermissions(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const role = (req.params['id'] as string).toUpperCase();
    const permissions = await (prisma as any).rolePermission.findMany({
      where: { tenantId, role },
    });
    res.json({ success: true, data: { permissions } });
  } catch (error) {
    next(error);
  }
}

export async function saveRolePermissions(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    const tenantId = getTenantIdFromRequest(req);
    const role = (req.params['id'] as string).toUpperCase();
    const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
    await (prisma as any).rolePermission.deleteMany({ where: { tenantId, role } });
    if (permissions.length > 0) {
      await (prisma as any).rolePermission.createMany({
        data: permissions.map((permission: string) => ({
          tenantId,
          role,
          permission,
          isAllowed: true,
        })),
        skipDuplicates: true,
      });
    }
    res.json({ success: true, message: 'Role permissions saved' });
  } catch (error) {
    next(error);
  }
}
