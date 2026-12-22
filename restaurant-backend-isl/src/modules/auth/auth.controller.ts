import { type Request, type Response } from 'express';
import { BaseController } from '../../shared/base/base.controller.js';
import { authService } from './auth.service.js';
import { sendOtpSchema, verifyOtpSchema, loginSchema, customerPasswordLoginSchema, refreshTokenSchema, updateProfileSchema, outletOnboardingSchema } from './auth.dto.js';
import type { TenantConfig } from '../../config/whitelabel.types.js';
import jwt from 'jsonwebtoken';
import { envConfig } from '../../config/env.js';
import { DEFAULT_TENANT_ID, getTenantIdFromRequest } from '../../config/tenant.resolver.js';

// Extend Request type for tenant
interface TenantRequest extends Request {
  tenant?: TenantConfig;
  user?: { id: string; phone: string; role: string; tenantId: string };
}

// ── DEMO LOGIN ──────────────────────────────────────────────────────────────
// In DEMO_MODE all phones get the demo bypass (no SMS needed).
// Default: ON in local development, OFF in production.
const DEMO_MODE = process.env['DEMO_MODE'] === undefined
  ? envConfig.NODE_ENV !== 'production'
  : process.env['DEMO_MODE'] !== 'false';
const DEMO_PHONE   = process.env['DEMO_PHONE']  ?? '+910000000000';
const DEMO_OTP     = process.env['DEMO_OTP']    ?? '123456';
const isDemoPhone  = (phone: string) => DEMO_MODE || (DEMO_PHONE !== '' && phone === DEMO_PHONE);
const isDemoOtp = (phone: string, otp: string) => otp === DEMO_OTP && isDemoPhone(phone);
const shouldBypassOtpSend = (phone: string) => envConfig.SMS_PROVIDER !== 'godspeed' && isDemoPhone(phone);
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Auth Controller
 * Handles authentication endpoints
 */
class AuthController extends BaseController {
  constructor() {
    super('AuthController');
  }

  /**
   * POST /auth/send-otp
   * Send OTP to phone number
   */
  sendOtp = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'sendOtp');

    // ── DEMO LOGIN: skip DB for the demo phone number ──
    const phone = req.body?.phone;
    if (phone && shouldBypassOtpSend(phone)) {
      return this.success(res, { sent: true, message: 'OTP sent successfully', expiresIn: 300 }, 'OTP sent successfully');
    }
    // ───────────────────────────────────────────────────

    const data = sendOtpSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const result = await authService.sendOtp(data.phone, tenantId);

    return this.success(res, result, 'OTP sent successfully');
  };

  /**
   * POST /auth/verify-otp
   * Verify OTP and get tokens
   */
  verifyOtp = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'verifyOtp');

    // ── DEMO LOGIN: accept fixed OTP for demo phone, return a valid JWT ──
    const phone = req.body?.phone;
    const otp = req.body?.otp;
    if (phone && otp && isDemoOtp(phone, otp)) {
      const tenantId = getTenantIdFromRequest(req);
      const result = await authService.loginWithDemoOtp(phone, tenantId, req.body?.password);
      console.log(`[DEMO LOGIN] Demo user logged in with resolved role ${result.user.role ?? 'CUSTOMER'}`);
      return this.success(res, result, result.isNewUser ? 'Welcome! Account created.' : 'Login successful');
    }
    // ─────────────────────────────────────────────────────────────────────

    const data = verifyOtpSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const result = await authService.verifyOtp(data.phone, data.otp, tenantId, data.password);

    return this.success(res, result, result.isNewUser ? 'Welcome! Account created.' : 'Login successful');
  };

  /**
   * POST /auth/validate-otp
   * Validate customer OTP before asking for password.
   */
  validateOtp = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'validateOtp');

    const phone = req.body?.phone;
    const otp = req.body?.otp;
    if (phone && otp && isDemoOtp(phone, otp)) {
      return this.success(res, { verified: true }, 'OTP verified successfully');
    }

    const data = verifyOtpSchema.pick({ phone: true, otp: true }).parse(req.body);
    const result = await authService.validateOtp(data.phone, data.otp);

    return this.success(res, result, 'OTP verified successfully');
  };

  /**
   * POST /auth/delivery/verify-otp
   * Delivery app onboarding login: any phone can enter fixed demo OTP and then
   * complete compliance before admin approval.
   */
  verifyDeliveryOtp = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'verifyDeliveryOtp');

    const data = verifyOtpSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const shouldUseRealOtp = envConfig.NODE_ENV === 'production'
      && envConfig.SMS_PROVIDER === 'godspeed'
      && !isDemoPhone(data.phone);

    if (shouldUseRealOtp) {
      const result = await authService.verifyDeliveryPartnerOtp(data.phone, data.otp, tenantId, data.name);
      return this.success(
        res,
        result,
        result.user.isActive && result.user.isVerified
          ? 'Login successful'
          : 'Compliance verification required',
      );
    }

    if (data.otp !== DEMO_OTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.',
      });
    }

    const result = await authService.loginDeliveryPartnerWithOtp(data.phone, tenantId, data.name);

    return this.success(
      res,
      result,
      result.user.isActive && result.user.isVerified
        ? 'Login successful'
        : 'Compliance verification required',
    );
  };

  /**
   * POST /auth/login
   * Email/password login for admin, owner, manager, and kitchen panels
   */
  login = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'login');

    const data = loginSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const result = await authService.loginWithPassword(data.email, data.password, tenantId);

    return this.success(res, result, 'Login successful');
  };

  /**
   * POST /auth/customer-login
   * Phone/password login for verified customer app users
   */
  customerLogin = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'customerLogin');

    const data = customerPasswordLoginSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const result = await authService.loginCustomerWithPassword(data.phone, data.password, tenantId);

    return this.success(res, result, 'Login successful');
  };

  /**
   * POST /auth/outlet-onboard
   * Verify OTP and onboard a restaurant outlet owner
   */
  outletOnboard = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'outletOnboard');

    const data = outletOnboardingSchema.parse(req.body);
    const tenantId = getTenantIdFromRequest(req);
    const result = await authService.onboardRestaurantOwner(tenantId, data);

    return this.success(res, result, 'Restaurant outlet onboarded successfully');
  };

  /**
   * POST /auth/refresh
   * Refresh access token
   */
  refreshToken = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'refreshToken');
    
    const data = refreshTokenSchema.parse(req.body);

    // ── DEMO: bypass real refresh for demo tokens ──
    if (data.refreshToken.startsWith('demo-refresh-')) {
      const demoUserId  = `demo-user-910000000000`;
      const demoPhone   = DEMO_PHONE || '+910000000000';
      const payload = { sub: demoUserId, phone: demoPhone, role: 'CUSTOMER', tenantId: DEFAULT_TENANT_ID };
      const newAccessToken = jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: '24h' });
      const newRefreshToken = `demo-refresh-${demoUserId}-${Date.now()}`;
      return this.success(res, { accessToken: newAccessToken, refreshToken: newRefreshToken }, 'Token refreshed');
    }
    // ───────────────────────────────────────────────

    const result = await authService.refreshToken(data.refreshToken);
    
    return this.success(res, result, 'Token refreshed');

  };

  /**
   * GET /auth/me
   * Get current user profile
   */
  getProfile = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'getProfile');
    
    const userId = req.user?.id;
    if (!userId) {
      return this.unauthorized(res, 'Not authenticated');
    }

    // ── DEMO: return mock profile for demo users ──
    if (userId.startsWith('demo-')) {
      return this.success(res, {
        id: userId,
        phone: req.user?.phone ?? '+910000000000',
        name: 'Demo User',
        email: 'demo@restaulab.com',
        avatarUrl: null,
        role: 'CUSTOMER',
        isVerified: true,
        isGoldMember: false,
        goldMembershipSource: null,
        goldMembershipActivatedAt: null,
        goldMembershipExpiresAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        addresses: [],
      });
    }
    // ──────────────────────────────────────────────

    const user = await authService.getProfile(userId);
    return this.success(res, user);
  };

  /**
   * PUT /auth/me
   * Update user profile
   */
  updateProfile = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'updateProfile');
    
    const userId = req.user?.id;
    if (!userId) {
      return this.unauthorized(res, 'Not authenticated');
    }

    // ── DEMO: return mock updated profile ──
    if (userId.startsWith('demo-')) {
      return this.success(res, {
        id: userId,
        phone: req.user?.phone ?? '+910000000000',
        name: req.body.name ?? 'Demo User',
        email: req.body.email ?? 'demo@restaulab.com',
        avatarUrl: req.body.avatar ?? null,
        role: 'CUSTOMER',
        isVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, 'Profile updated');
    }
    // ──────────────────────────────────────────

    const data = updateProfileSchema.parse(req.body);
    const user = await authService.updateProfile(userId, {
      ...(data.name && { name: data.name }),
      ...(data.email && { email: data.email }),
      ...(data.avatar && { avatarUrl: data.avatar }),
    });
    
    return this.success(res, user, 'Profile updated');
  };

  /**
   * POST /auth/logout
   * Logout user
   */
  logout = async (req: TenantRequest, res: Response) => {
    this.logAction(req, 'logout');
    
    const { refreshToken } = req.body;
    if (refreshToken) {
      await authService.logout(refreshToken);
    }
    
    return this.success(res, null, 'Logged out successfully');
  };
}

export const authController = new AuthController();
