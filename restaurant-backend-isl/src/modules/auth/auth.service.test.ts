import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('../../config/env.js', () => ({
  envConfig: {
    NODE_ENV: 'production',
    SMS_PROVIDER: 'godspeed',
    DEMO_LOGIN_PHONE: '+919999999999',
    DEMO_LOGIN_OTP: '000000',
    JWT_SECRET: 'test-secret',
    JWT_EXPIRES_IN: '7d',
  },
}));
vi.mock('../../config/database.js', () => ({
  prisma: {
    otpVerification: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({}),
    },
    user: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    tenant: {
      findUnique: vi.fn().mockResolvedValue({ id: 'dharfar' }),
    },
    refreshToken: {
      create: vi.fn().mockResolvedValue({}),
    },
  },
}));
vi.mock('../../services/sms.service.js', () => ({
  smsService: { sendOtp: vi.fn().mockResolvedValue(undefined) },
}));

const { authService } = await import('./auth.service.js');
const { prisma } = await import('../../config/database.js');
const { smsService } = await import('../../services/sms.service.js');

describe('sendOtp demo-login scoping', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uses the fixed demo OTP for the demo phone, without sending a real SMS', async () => {
    await authService.sendOtp('+919999999999', 'dharfar');

    expect(smsService.sendOtp).not.toHaveBeenCalled();
    expect(prisma.otpVerification.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ otp: '000000' }) })
    );
  });

  it('requires a real SMS OTP for every other phone number', async () => {
    await authService.sendOtp('+911234567890', 'dharfar');

    expect(smsService.sendOtp).toHaveBeenCalledTimes(1);
    const [, sentOtp] = vi.mocked(smsService.sendOtp).mock.calls[0]!;
    expect(sentOtp).not.toBe('000000');
    expect(sentOtp).not.toBe('123456');
  });
});

describe('verifyOtp demo-login privilege guard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('refuses demo login if the demo phone already belongs to a privileged account', async () => {
    vi.mocked(prisma.otpVerification.findFirst).mockResolvedValue({
      id: 'otp-1',
      otp: '000000',
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
    } as any);
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'admin-1',
      role: 'SUPER_ADMIN',
    } as any);
    vi.mocked(prisma.user.update).mockResolvedValue({
      id: 'admin-1',
      role: 'SUPER_ADMIN',
    } as any);

    await expect(
      authService.verifyOtp('+919999999999', '000000', 'dharfar', 'whatever')
    ).rejects.toThrow('This number is not available for demo login.');
  });

  it('allows demo login for an ordinary customer on that number', async () => {
    vi.mocked(prisma.otpVerification.findFirst).mockResolvedValue({
      id: 'otp-1',
      otp: '000000',
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
    } as any);
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'cust-1',
      role: 'CUSTOMER',
    } as any);
    vi.mocked(prisma.user.update).mockResolvedValue({
      id: 'cust-1',
      role: 'CUSTOMER',
    } as any);

    await expect(
      authService.verifyOtp('+919999999999', '000000', 'dharfar', 'whatever')
    ).resolves.toMatchObject({ user: { id: 'cust-1' } });
  });
});
