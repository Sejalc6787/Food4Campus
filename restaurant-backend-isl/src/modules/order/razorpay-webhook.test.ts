import { describe, expect, it, vi } from 'vitest';
import crypto from 'crypto';

vi.mock('../../config/env.js', () => ({
  envConfig: { RAZORPAY_WEBHOOK_SECRET: '', RAZORPAY_KEY_SECRET: '' },
}));
vi.mock('../../config/database.js', () => ({
  prisma: { order: { findUnique: vi.fn() } },
}));

const { orderService } = await import('./order.service.js');
const { prisma } = await import('../../config/database.js');

describe('handleRazorpayWebhook signature verification', () => {
  it('rejects every request when the webhook secret is not configured', async () => {
    // Regression test: an empty secret used to let an attacker forge a
    // signature with HMAC-SHA256('', body) and mark any order as paid.
    const body = { event: 'payment.captured', payload: {} };
    const forgedSignature = crypto
      .createHmac('sha256', '')
      .update(JSON.stringify(body))
      .digest('hex');

    await expect(
      orderService.handleRazorpayWebhook(body, forgedSignature)
    ).rejects.toThrow('Razorpay webhook secret is not configured');
  });
});

describe('verifyPayment', () => {
  it('rejects verifying an order that belongs to a different user (IDOR)', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'order-1',
      userId: 'victim-user',
      razorpayOrderId: 'rzp_order_1',
    } as any);

    await expect(
      orderService.verifyPayment('order-1', 'attacker-user', 'pay_1', 'rzp_order_1', 'whatever')
    ).rejects.toThrow('Order not found');
  });

  it('rejects when the Razorpay key secret is not configured', async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: 'order-1',
      userId: 'victim-user',
      razorpayOrderId: 'rzp_order_1',
    } as any);

    await expect(
      orderService.verifyPayment('order-1', 'victim-user', 'pay_1', 'rzp_order_1', 'whatever')
    ).rejects.toThrow('Razorpay key secret is not configured');
  });
});
