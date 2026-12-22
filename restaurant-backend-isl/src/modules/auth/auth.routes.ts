import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authMiddleware } from './auth.middleware.js';
import { asyncHandler } from '../../shared/middleware/error-handler.middleware.js';

const router = Router();

// Public routes
router.post('/send-otp', asyncHandler(authController.sendOtp));
router.post('/validate-otp', asyncHandler(authController.validateOtp));
router.post('/verify-otp', asyncHandler(authController.verifyOtp));
router.post('/delivery/verify-otp', asyncHandler(authController.verifyDeliveryOtp));
router.post('/login', asyncHandler(authController.login));
router.post('/customer-login', asyncHandler(authController.customerLogin));
router.post('/outlet-onboard', asyncHandler(authController.outletOnboard));
router.post('/refresh', asyncHandler(authController.refreshToken));

// Protected routes
router.get('/me', authMiddleware, asyncHandler(authController.getProfile));
router.put('/me', authMiddleware, asyncHandler(authController.updateProfile));
router.post('/logout', asyncHandler(authController.logout));

export { router as authRoutes };
