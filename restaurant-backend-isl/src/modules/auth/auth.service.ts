import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { BaseService } from '../../shared/base/base.service.js';
import { BadRequestError, UnauthorizedError, NotFoundError } from '../../shared/errors/app-errors.js';
import { prisma } from '../../config/database.js';
import { envConfig } from '../../config/env.js';
import { Prisma, type User } from '@prisma/client';
import type { OutletOnboardingDTO } from './auth.dto.js';
import { DEFAULT_TENANT_ID, resolveTenant } from '../../config/tenant.resolver.js';
import { smsService } from '../../services/sms.service.js';

/**
 * JWT Payload interface
 */
interface JwtPayload {
  sub: string;
  phone: string;
  role: string;
  tenantId: string;
  restaurantId?: string | null;
  iat: number;
  exp: number;
}

/**
 * Auth Service
 * Handles OTP-based authentication for customers using Prisma
 */
export class AuthService extends BaseService {
  private readonly OTP_EXPIRY_MINUTES = 5;
  private readonly MAX_OTP_ATTEMPTS = 3;
  private readonly DEV_OTP = '123456'; // Development OTP
  private readonly ACCESS_TOKEN_EXPIRY = '24h';
  private readonly REFRESH_TOKEN_EXPIRY_DAYS = 30;

  constructor() {
    super('AuthService');
  }

  /**
   * Send OTP to phone number
   */
  async sendOtp(phone: string, _tenantId: string): Promise<{ message: string; expiresIn: number }> {
    this.logInfo('Sending OTP', { phone: this.maskPhone(phone) });

    // Check if there's an existing unexpired OTP
    const existing = await prisma.otpVerification.findFirst({
      where: {
        phone,
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      const remainingSeconds = Math.ceil((existing.expiresAt.getTime() - Date.now()) / 1000);
      if (remainingSeconds > 60) {
        throw new BadRequestError(`Please wait ${remainingSeconds} seconds before requesting new OTP`);
      }
    }

    const isDemoPhone =
      Boolean(envConfig.DEMO_LOGIN_PHONE) && phone === envConfig.DEMO_LOGIN_PHONE;
    const isDevFallback = envConfig.NODE_ENV === 'development' && envConfig.SMS_PROVIDER !== 'godspeed';

    let otp: string;
    if (isDemoPhone && envConfig.DEMO_LOGIN_OTP) {
      otp = envConfig.DEMO_LOGIN_OTP;
    } else if (isDevFallback) {
      otp = this.DEV_OTP;
    } else {
      otp = this.generateOtp();
    }

    const shouldSendSms = envConfig.SMS_PROVIDER === 'godspeed' && !isDemoPhone;

    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);

    if (shouldSendSms) {
      await smsService.sendOtp(phone, otp);
    } else if (!isDemoPhone && !isDevFallback) {
      throw new BadRequestError('SMS delivery is not configured. Please try again later.');
    }

    // Store OTP in database
    await prisma.otpVerification.create({
      data: {
        phone,
        otp,
        expiresAt,
        attempts: 0,
        verified: false,
      },
    });

    this.logInfo('OTP sent successfully', { phone: this.maskPhone(phone) });

    return {
      message: 'OTP sent successfully',
      expiresIn: this.OTP_EXPIRY_MINUTES * 60,
    };
  }

  /**
   * Verify OTP and return tokens
   */
  async verifyOtp(phone: string, otp: string, tenantId: string, password?: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    isNewUser: boolean;
  }> {
    this.logInfo('Verifying OTP', { phone: this.maskPhone(phone) });
    await this.consumeOtp(phone, otp);

    // tenantId is the slug from the config (e.g. 'dharfar') — used directly, no DB lookup
    let { user, isNewUser } = await this.findOrCreateUserByPhone(phone, tenantId);

    // Safety net: the demo phone must only ever resolve to an ordinary
    // customer account. If that number is somehow already a privileged
    // account (admin/owner/staff), refuse rather than hand out its token.
    if (
      Boolean(envConfig.DEMO_LOGIN_PHONE) &&
      phone === envConfig.DEMO_LOGIN_PHONE &&
      !isNewUser &&
      user.role !== 'CUSTOMER'
    ) {
      throw new UnauthorizedError('This number is not available for demo login.');
    }

    if (password?.trim()) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(password.trim(), 12) },
      });
    } else if (isNewUser) {
      throw new BadRequestError('Password is required after first OTP verification.');
    }

    // Generate tokens
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user);

    this.logInfo('OTP verified successfully', { userId: user.id, isNewUser });

    // Clean up old OTPs for this phone
    await prisma.otpVerification.deleteMany({
      where: { phone },
    });

    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
      isNewUser,
    };
  }

  async validateOtp(phone: string, otp: string): Promise<{ verified: true }> {
    this.logInfo('Validating OTP', { phone: this.maskPhone(phone) });
    await this.validateOtpRecord(phone, otp);
    return { verified: true };
  }

  async loginWithDemoOtp(phone: string, tenantId: string, password?: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    isNewUser: boolean;
  }> {
    this.logInfo('Completing demo OTP login', { phone: this.maskPhone(phone) });
    let { user, isNewUser } = await this.findOrCreateUserByPhone(phone, tenantId);

    if (password?.trim()) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(password.trim(), 12) },
      });
    } else if (isNewUser) {
      throw new BadRequestError('Password is required after first OTP verification.');
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user);

    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
      isNewUser,
    };
  }

  async loginDeliveryPartnerWithOtp(phone: string, tenantId: string, name?: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    isNewUser: boolean;
  }> {
    this.logInfo('Completing delivery OTP login', { phone: this.maskPhone(phone) });
    await this.ensureTenantExists(tenantId);
    const cleanName = name?.trim();

    let user = await prisma.user.findFirst({ where: { tenantId, phone } });
    let isNewUser = false;

    if (!user) {
      user = await prisma.user.create({
        data: {
          tenantId,
          phone,
          ...(cleanName ? { name: cleanName } : {}),
          role: 'DELIVERY_PARTNER',
          isActive: false,
          isVerified: false,
          lastLoginAt: new Date(),
        },
      });
      isNewUser = true;
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          role: 'DELIVERY_PARTNER',
          lastLoginAt: new Date(),
          ...(cleanName ? { name: cleanName } : {}),
          ...(user.role === 'DELIVERY_PARTNER'
            ? {}
            : { isActive: false, isVerified: false }),
        },
      });
    }

    await (prisma as any).wallet.upsert({
      where: {
        tenantId_ownerType_ownerId: {
          tenantId,
          ownerType: 'DELIVERYMAN',
          ownerId: user.id,
        },
      },
      update: {},
      create: {
        tenantId,
        ownerType: 'DELIVERYMAN',
        ownerId: user.id,
        balance: 0,
        holdAmount: 0,
        currency: 'INR',
      },
    });

    if (cleanName) {
      const existingApplication = await (prisma as any).partnerApplication.findFirst({
        where: { tenantId, type: 'DELIVERYMAN', phone, status: { in: ['PENDING', 'REJECTED'] } },
        orderBy: { createdAt: 'desc' },
      });
      const applicationData = {
        tenantId,
        type: 'DELIVERYMAN',
        status: 'PENDING',
        applicantName: cleanName,
        phone,
        email: user.email,
        payload: { name: cleanName, phone, email: user.email },
        rejectionReason: null,
        reviewedBy: null,
        reviewedAt: null,
        createdUserId: user.id,
      };
      if (existingApplication) {
        await (prisma as any).partnerApplication.update({
          where: { id: existingApplication.id },
          data: applicationData,
        });
      } else {
        await (prisma as any).partnerApplication.create({ data: applicationData });
      }
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user);

    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
      isNewUser,
    };
  }

  async verifyDeliveryPartnerOtp(phone: string, otp: string, tenantId: string, name?: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    isNewUser: boolean;
  }> {
    this.logInfo('Verifying delivery OTP', { phone: this.maskPhone(phone) });
    await this.consumeOtp(phone, otp);
    return this.loginDeliveryPartnerWithOtp(phone, tenantId, name);
  }

  async loginWithPassword(email: string, password: string, tenantId: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
  }> {
    await this.ensureTenantExists(tenantId);

    const user = await prisma.user.findFirst({
      where: {
        tenantId,
        email: { equals: email, mode: 'insensitive' },
        role: { in: ['SUPER_ADMIN', 'ADMIN', 'RESTAURANT_OWNER', 'RESTAURANT_MANAGER', 'KITCHEN_STAFF'] },
      },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), isVerified: true },
    });

    return {
      accessToken: this.generateAccessToken(updated),
      refreshToken: await this.generateRefreshToken(updated),
      user: this.sanitizeUser(updated),
    };
  }

  async loginCustomerWithPassword(phone: string, password: string, tenantId: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    isNewUser: boolean;
  }> {
    await this.ensureTenantExists(tenantId);

    const user = await prisma.user.findFirst({
      where: {
        tenantId,
        phone,
        role: 'CUSTOMER',
      },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedError('Invalid phone number or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid phone number or password');
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), isVerified: true },
    });

    return {
      accessToken: this.generateAccessToken(updated),
      refreshToken: await this.generateRefreshToken(updated),
      user: this.sanitizeUser(updated),
      isNewUser: false,
    };
  }

  async onboardRestaurantOwner(
    tenantId: string,
    data: OutletOnboardingDTO,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: Partial<User>;
    restaurant: { id: string; name: string; slug: string };
    isNewUser: boolean;
  }> {
    await this.ensureTenantExists(tenantId);
    await this.consumeOtp(data.phone, data.otp);

    let user = await prisma.user.findFirst({
      where: { tenantId, phone: data.phone },
    });

    if (user?.restaurantId) {
      throw new BadRequestError('This phone number is already linked to a restaurant account');
    }

    const restaurantSlug = await this.generateUniqueRestaurantSlug(
      tenantId,
      data.restaurantSlug ?? data.restaurantName,
    );

    const categoryNames = data.initialCategories.length > 0
      ? data.initialCategories
      : ['Starters', 'Main Course', 'Beverages'];

    const result = await prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.create({
        data: {
          tenantId,
          name: data.restaurantName,
          slug: restaurantSlug,
          description: data.restaurantDescription ?? null,
          phone: data.restaurantPhone ?? data.phone,
          email: data.restaurantEmail ?? data.ownerEmail ?? null,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 ?? null,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          logoUrl: data.logoUrl ?? null,
          coverImageUrl: data.coverImageUrl ?? null,
          cuisineTypes: data.cuisineTypes,
          openingTime: data.openingTime ?? null,
          closingTime: data.closingTime ?? null,
          prepTimeMinutes: data.prepTimeMinutes,
          deliveryRadius: data.deliveryRadius ?? null,
          minOrderAmount: data.minOrderAmount,
          deliveryFee: data.deliveryFee,
          freeDeliveryAbove: data.freeDeliveryAbove ?? null,
          isPureVeg: data.isPureVeg,
          hasTableBooking: data.hasTableBooking,
          status: 'ACTIVE',
        },
      });

      await tx.menuCategory.createMany({
        data: categoryNames.map((name, index) => ({
          restaurantId: restaurant.id,
          name,
          description: '',
          sortOrder: index,
          isActive: true,
        })),
      });

      const now = new Date();
      const owner = user
        ? await tx.user.update({
            where: { id: user.id },
            data: {
              tenantId,
              name: data.ownerName,
              email: data.ownerEmail ?? user.email ?? null,
              phone: data.phone,
              role: 'RESTAURANT_OWNER',
              isVerified: true,
              isActive: true,
              lastLoginAt: now,
              restaurantId: restaurant.id,
            },
          })
        : await tx.user.create({
            data: {
              tenantId,
              phone: data.phone,
              name: data.ownerName,
              email: data.ownerEmail ?? null,
              role: 'RESTAURANT_OWNER',
              isVerified: true,
              isActive: true,
              lastLoginAt: now,
              restaurantId: restaurant.id,
            },
          });

      return { owner, restaurant, isNewUser: !user };
    });

    user = result.owner;
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user);

    return {
      accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
      restaurant: {
        id: result.restaurant.id,
        name: result.restaurant.name,
        slug: result.restaurant.slug,
      },
      isNewUser: result.isNewUser,
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const record = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!record || record.expiresAt < new Date() || record.revokedAt) {
      if (record) {
        await prisma.refreshToken.delete({ where: { id: record.id } });
      }
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Delete old refresh token
    await prisma.refreshToken.delete({ where: { id: record.id } });

    // Generate new tokens
    const newAccessToken = this.generateAccessToken(record.user);
    const newRefreshToken = await this.generateRefreshToken(record.user);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Get current user profile
   */
  async getProfile(userId: string): Promise<Partial<User>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        addresses: {
          orderBy: { isDefault: 'desc' },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return this.sanitizeUser(user);
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: { name?: string; email?: string; avatarUrl?: string }
  ): Promise<Partial<User>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updateData: { name?: string; email?: string | null; avatarUrl?: string | null } = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email || null;
    if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl || null;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    this.logInfo('Profile updated', { userId });

    return this.sanitizeUser(updatedUser);
  }

  /**
   * Logout - invalidate refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { token: refreshToken },
      data: { revokedAt: new Date() },
    });
    this.logInfo('User logged out');
  }

  /**
   * Validate access token and get user (middleware helper)
   */
  validateAccessToken(token: string): JwtPayload | null {
    try {
      const payload = jwt.verify(token, envConfig.JWT_SECRET) as JwtPayload;
      return payload;
    } catch {
      return null;
    }
  }

  // ── Private Methods ─────────────────────────────────────────

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private async findOrCreateUserByPhone(phone: string, tenantId: string): Promise<{
    user: User;
    isNewUser: boolean;
  }> {
    await this.ensureTenantExists(tenantId);

    let user = await prisma.user.findFirst({
      where: { tenantId, phone },
    });

    let isNewUser = false;

    if (!user) {
      user = await prisma.user.create({
        data: {
          tenantId,
          phone,
          isVerified: true,
          lastLoginAt: new Date(),
        },
      });
      isNewUser = true;
      this.logInfo('New user created', { userId: user.id });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date(), isVerified: true },
      });
    }

    return { user, isNewUser };
  }

  private async ensureTenantExists(tenantId: string | null | undefined): Promise<void> {
    const resolvedTenantId = tenantId?.trim() || process.env['TENANT_ID'] || DEFAULT_TENANT_ID;
    const existingTenant = await prisma.tenant.findUnique({
      where: { id: resolvedTenantId },
      select: { id: true },
    });

    if (existingTenant) {
      return;
    }

    const tenant = resolveTenant(resolvedTenantId);
    const toInputJson = (value: unknown): Prisma.InputJsonValue =>
      value as Prisma.InputJsonValue;
    const tenantData = {
      slug: tenant.slug,
      name: tenant.branding.appName,
      appName: tenant.branding.appName,
      tagline: tenant.branding.tagline,
      logoUrl: tenant.branding.logo.light,
      colors: toInputJson(tenant.colors),
      typography: toInputJson(tenant.typography),
      features: toInputJson(tenant.features),
      currency: tenant.locale.defaultCurrency,
      currencySymbol: tenant.locale.currencySymbol,
      language: tenant.locale.defaultLanguage,
      phonePrefix: tenant.locale.phonePrefix,
      isActive: true,
    };

    await prisma.tenant.upsert({
      where: { id: tenant.tenantId },
      update: tenantData,
      create: {
        id: tenant.tenantId,
        ...tenantData,
      },
    });
  }

  private async consumeOtp(phone: string, otp: string): Promise<void> {
    const record = await prisma.otpVerification.findFirst({
      where: {
        phone,
        verified: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestError('OTP not found. Please request a new one.');
    }

    if (record.expiresAt < new Date()) {
      await prisma.otpVerification.delete({ where: { id: record.id } });
      throw new BadRequestError('OTP has expired. Please request a new one.');
    }

    if (record.attempts >= this.MAX_OTP_ATTEMPTS) {
      await prisma.otpVerification.delete({ where: { id: record.id } });
      throw new BadRequestError('Too many failed attempts. Please request a new OTP.');
    }

    if (record.otp !== otp) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { attempts: record.attempts + 1 },
      });
      throw new BadRequestError(`Invalid OTP. ${this.MAX_OTP_ATTEMPTS - record.attempts - 1} attempts remaining.`);
    }

    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { verified: true },
    });

    await prisma.otpVerification.deleteMany({
      where: { phone },
    });
  }

  private async validateOtpRecord(phone: string, otp: string): Promise<void> {
    const record = await prisma.otpVerification.findFirst({
      where: {
        phone,
        verified: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestError('OTP not found. Please request a new one.');
    }

    if (record.expiresAt < new Date()) {
      await prisma.otpVerification.delete({ where: { id: record.id } });
      throw new BadRequestError('OTP has expired. Please request a new one.');
    }

    if (record.attempts >= this.MAX_OTP_ATTEMPTS) {
      await prisma.otpVerification.delete({ where: { id: record.id } });
      throw new BadRequestError('Too many failed attempts. Please request a new OTP.');
    }

    if (record.otp !== otp) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { attempts: record.attempts + 1 },
      });
      throw new BadRequestError(`Invalid OTP. ${this.MAX_OTP_ATTEMPTS - record.attempts - 1} attempts remaining.`);
    }
  }

  private async generateUniqueRestaurantSlug(tenantId: string, value: string): Promise<string> {
    const baseSlug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'restaurant';

    let slug = baseSlug;
    let suffix = 1;

    while (await prisma.restaurant.findUnique({ where: { tenantId_slug: { tenantId, slug } } })) {
      suffix += 1;
      slug = `${baseSlug.slice(0, Math.max(1, 47 - String(suffix).length))}-${suffix}`;
    }

    return slug;
  }

  private generateAccessToken(user: User): string {
    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      tenantId: user.tenantId,
      restaurantId: user.restaurantId,
    };

    return jwt.sign(payload, envConfig.JWT_SECRET, {
      expiresIn: this.ACCESS_TOKEN_EXPIRY,
    });
  }

  private async generateRefreshToken(user: User): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + this.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    return token;
  }

  private sanitizeUser(user: User & { addresses?: unknown[] }): Partial<User> & { addresses?: unknown[] } {
    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: user.role,
      restaurantId: user.restaurantId,
      isActive: user.isActive,
      isVerified: user.isVerified,
      isGoldMember: user.isGoldMember,
      goldMembershipSource: user.goldMembershipSource,
      goldMembershipActivatedAt: user.goldMembershipActivatedAt,
      goldMembershipExpiresAt: user.goldMembershipExpiresAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      ...(user.addresses && { addresses: user.addresses }),
    };
  }

  private maskPhone(phone: string): string {
    if (phone.length <= 4) return '****';
    return phone.slice(0, -4).replace(/./g, '*') + phone.slice(-4);
  }
}

export const authService = new AuthService();
