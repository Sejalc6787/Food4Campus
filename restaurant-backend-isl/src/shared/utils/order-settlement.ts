import { prisma } from '../../config/database.js';

type WalletOwnerType = 'ADMIN' | 'RESTAURANT' | 'DELIVERYMAN' | 'CUSTOMER';
type WalletTransactionType = 'CREDIT' | 'DEBIT' | 'HOLD' | 'RELEASE' | 'ADJUSTMENT';

const PLATFORM_COMMISSION_PCT = 15;
const DELIVERY_EARNING_PER_ORDER = 33;

export function deliveryEarningForOrder(_order: any): number {
  return DELIVERY_EARNING_PER_ORDER;
}

function roundAmount(value: number): number {
  return Math.max(0, Math.round(value * 100) / 100);
}

async function ensureWallet(
  tx: any,
  tenantId: string,
  ownerType: WalletOwnerType,
  ownerId: string,
) {
  return tx.wallet.upsert({
    where: { tenantId_ownerType_ownerId: { tenantId, ownerType, ownerId } },
    update: {},
    create: { tenantId, ownerType, ownerId, balance: 0, holdAmount: 0, currency: 'INR' },
  });
}

async function creditOnce(
  tx: any,
  params: {
    tenantId: string;
    ownerType: WalletOwnerType;
    ownerId: string;
    amount: number;
    referenceType: string;
    referenceId: string;
    note: string;
  },
) {
  if (params.amount <= 0) return null;
  const existing = await tx.walletTransaction.findFirst({
    where: {
      tenantId: params.tenantId,
      ownerType: params.ownerType,
      ownerId: params.ownerId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
    },
  });
  const wallet = await ensureWallet(tx, params.tenantId, params.ownerType, params.ownerId);
  if (existing) {
    const delta = roundAmount(params.amount - Number(existing.amount || 0));
    if (Math.abs(delta) < 0.01) return existing;

    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: delta } },
    });
    return tx.walletTransaction.update({
      where: { id: existing.id },
      data: {
        amount: params.amount,
        closingBalance: roundAmount(Number(existing.openingBalance || 0) + params.amount),
        note: params.note,
        walletId: wallet.id,
      },
    }).then((transaction: any) => ({
      ...transaction,
      walletBalance: updatedWallet.balance,
    }));
  }

  const openingBalance = Number(wallet.balance || 0);
  const closingBalance = roundAmount(openingBalance + params.amount);
  await tx.wallet.update({ where: { id: wallet.id }, data: { balance: closingBalance } });
  return tx.walletTransaction.create({
    data: {
      tenantId: params.tenantId,
      walletId: wallet.id,
      ownerType: params.ownerType,
      ownerId: params.ownerId,
      type: 'CREDIT' as WalletTransactionType,
      amount: params.amount,
      openingBalance,
      closingBalance,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      note: params.note,
    },
  });
}

export async function settleDeliveredOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: { select: { id: true, name: true } } },
  });
  if (!order || order.status !== 'DELIVERED') return null;

  const subtotal = Number(order.subtotal || 0);
  const packagingFee = Number(order.packagingFee || 0);
  const adminCommission = roundAmount((subtotal * PLATFORM_COMMISSION_PCT) / 100);
  const restaurantRevenue = roundAmount(subtotal + packagingFee - adminCommission);
  const deliveryRevenue = order.deliveryPartnerId ? deliveryEarningForOrder(order) : 0;
  const paymentMethod = String(order.paymentMethod || 'CASH').toUpperCase();
  const orderLabel = `#${order.orderNumber}`;

  return prisma.$transaction(async (tx: any) => {
    const restaurantTransaction = await creditOnce(tx, {
      tenantId: order.tenantId,
      ownerType: 'RESTAURANT',
      ownerId: order.restaurantId,
      amount: restaurantRevenue,
      referenceType: 'ORDER_RESTAURANT_REVENUE',
      referenceId: order.id,
      note: `Restaurant revenue for order ${orderLabel} via ${paymentMethod}`,
    });
    const adminTransaction = await creditOnce(tx, {
      tenantId: order.tenantId,
      ownerType: 'ADMIN',
      ownerId: order.tenantId,
      amount: adminCommission,
      referenceType: 'ORDER_ADMIN_COMMISSION',
      referenceId: order.id,
      note: `Admin commission for order ${orderLabel} via ${paymentMethod}`,
    });
    const deliveryTransaction = order.deliveryPartnerId
      ? await creditOnce(tx, {
          tenantId: order.tenantId,
          ownerType: 'DELIVERYMAN',
          ownerId: order.deliveryPartnerId,
          amount: deliveryRevenue,
          referenceType: 'ORDER_EARNING',
          referenceId: order.id,
          note: `Delivery earning for order ${orderLabel} via ${paymentMethod}`,
        })
      : null;

    if (order.deliveryPartnerId && ['CASH', 'UPI'].includes(paymentMethod)) {
      const existingCollection = await tx.cashCollection.findFirst({
        where: {
          tenantId: order.tenantId,
          collectorType: 'DELIVERYMAN',
          collectorId: order.deliveryPartnerId,
          orderId: order.id,
        },
      });
      if (!existingCollection) {
        await tx.cashCollection.create({
          data: {
            tenantId: order.tenantId,
            collectorType: 'DELIVERYMAN',
            collectorId: order.deliveryPartnerId,
            orderId: order.id,
            amount: Number(order.total || 0),
            status: 'COLLECTED',
            collectedBy: order.deliveryPartnerId,
            collectedAt: new Date(),
            note: `Customer payment collected by delivery partner via ${paymentMethod}`,
          },
        });
      }
    }

    return { restaurantTransaction, adminTransaction, deliveryTransaction };
  });
}

export async function settleDeliveredOrdersForTenant(tenantId: string, ownerId?: string) {
  const orders = await prisma.order.findMany({
    where: {
      tenantId,
      status: 'DELIVERED',
      ...(ownerId ? { OR: [{ restaurantId: ownerId }, { deliveryPartnerId: ownerId }] } : {}),
    } as any,
    select: { id: true },
    take: 500,
    orderBy: { deliveredAt: 'desc' },
  });
  for (const order of orders) {
    await settleDeliveredOrder(order.id);
  }
}
