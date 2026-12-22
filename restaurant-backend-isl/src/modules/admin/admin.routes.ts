import { Router } from 'express';
import { authMiddleware, requireRole } from '../auth/auth.middleware.js';
import * as controller from './admin.controller.js';

const router = Router();
const adminRoles = ['ADMIN', 'SUPER_ADMIN'];
const adminOrOutletRoles = [
  'ADMIN',
  'SUPER_ADMIN',
  'RESTAURANT_OWNER',
  'RESTAURANT_MANAGER',
  'KITCHEN_STAFF',
];

// All admin routes require authentication. Outlet routes below are scoped in
// controllers by req.user.restaurantId; platform-only routes stay admin-only.
router.use(authMiddleware);

// Dashboard and order management are shared by admin and restaurant panels.
router.get('/dashboard', requireRole(adminOrOutletRoles), controller.getDashboard);
router.get('/orders', requireRole(adminOrOutletRoles), controller.listAdminOrders);
router.get('/orders/:id', requireRole(adminOrOutletRoles), controller.getAdminOrderDetails);
router.patch('/orders/:id/status', requireRole(adminOrOutletRoles), controller.updateAdminOrderStatus);
router.get('/reports', requireRole(adminOrOutletRoles), controller.getReportSummary);
router.get('/finance/overview', requireRole(adminOrOutletRoles), controller.getFinanceOverview);

// Menu management is shared by platform admins and restaurant owners. Controller
// methods scope outlet users to req.user.restaurantId.
router.get('/menu', requireRole(adminOrOutletRoles), controller.getAdminMenu);
router.get('/menu/categories', requireRole(adminOrOutletRoles), controller.listAdminCategories);
router.post('/menu/categories', requireRole(adminOrOutletRoles), controller.createAdminCategory);
router.patch('/menu/categories/:id', requireRole(adminOrOutletRoles), controller.updateAdminCategory);
router.delete('/menu/categories/:id', requireRole(adminOrOutletRoles), controller.deleteAdminCategory);
router.get('/menu/items', requireRole(adminOrOutletRoles), controller.listAdminMenuItems);
router.post('/menu/items', requireRole(adminOrOutletRoles), controller.createAdminMenuItem);
router.patch('/menu/items/:id', requireRole(adminOrOutletRoles), controller.updateAdminMenuItem);
router.patch('/menu/items/:id/availability', requireRole(adminOrOutletRoles), controller.toggleAdminItemAvailability);
router.delete('/menu/items/:id', requireRole(adminOrOutletRoles), controller.deleteAdminMenuItem);
router.get('/menu/items/:id/addons', requireRole(adminOrOutletRoles), controller.listItemAddons);
router.post('/menu/items/:id/addons', requireRole(adminOrOutletRoles), controller.createItemAddon);
router.patch('/menu/addons/:id', requireRole(adminOrOutletRoles), controller.updateItemAddon);
router.delete('/menu/addons/:id', requireRole(adminOrOutletRoles), controller.deleteItemAddon);

// Remaining admin routes require platform admin role.
router.use(requireRole(adminRoles));

// Dashboard
router.get('/dashboard', controller.getDashboard);
router.get('/activity', controller.getRecentActivity);

// Notifications
router.get('/notifications', controller.getNotifications);
router.put('/notifications/:id/read', controller.markNotificationAsRead);

// User management
router.get('/users', controller.listUsers);
router.post('/users', controller.createUser);
router.get('/users/:id', controller.getUserDetails);
router.put('/users/:id', controller.updateUserDetails);
router.patch('/users/:id/status', controller.updateUserStatus);
router.patch('/users/:id/role', controller.updateUserRole);
router.patch('/users/:id/gold', controller.updateUserGoldMembership);
router.post('/users/:id/reset-password', controller.resetUserPassword);

// Restaurant management
router.get('/restaurants', controller.listRestaurants);
router.post('/restaurants', controller.createRestaurant);
router.get('/restaurants/:id', controller.getRestaurantDetails);
router.put('/restaurants/:id', controller.updateRestaurantDetails);
router.patch('/restaurants/:id/status', controller.updateRestaurantStatus);
router.get('/restaurants/:id/zones', controller.listRestaurantZones);
router.post('/restaurants/:id/zones', controller.createRestaurantZone);
router.put('/restaurants/:id/zones/:zoneId', controller.updateRestaurantZone);
router.delete('/restaurants/:id/zones/:zoneId', controller.deleteRestaurantZone);

// Partner applications and KYC
router.get('/applications/restaurants', controller.listRestaurantApplications);
router.get('/applications/deliverymen', controller.listDeliverymanApplications);
router.post('/applications/restaurants', controller.createRestaurantApplication);
router.post('/applications/deliverymen', controller.createDeliverymanApplication);
router.patch('/applications/:id/review', controller.reviewPartnerApplication);

// Delivery partners and dispatch
router.get('/deliverymen', controller.listDeliverymen);
router.post('/deliverymen', controller.createDeliveryman);
router.patch('/deliverymen/:id/status', controller.updateDeliverymanStatus);
router.get('/deliverymen/:id/documents', controller.listOwnerDocuments);
router.post('/deliverymen/:id/documents', controller.createDeliverymanDocument);
router.patch('/deliverymen/:id/documents/:documentId', controller.reviewOwnerDocument);
router.get('/deliverymen/:id/vehicle', controller.getDeliverymanVehicle);
router.put('/deliverymen/:id/vehicle', controller.upsertDeliverymanVehicle);
router.patch('/deliverymen/:id/zone', controller.updateDeliverymanZone);
router.get('/dispatch/orders', controller.listDispatchOrders);
router.post('/dispatch/auto-assign', controller.autoAssignDispatchOrders);
router.patch('/dispatch/orders/:id/assign', controller.assignDeliveryman);

// Finance and refunds
router.get('/refunds', controller.listRefundOrders);
router.patch('/refunds/:id', controller.updateRefundOrder);
router.get('/wallets', controller.listWallets);
router.get('/wallet-transactions', controller.listWalletTransactions);
router.post('/wallet-transactions', controller.createWalletAdjustment);
router.get('/withdraw-requests', controller.listWithdrawRequests);
router.post('/withdraw-requests', controller.createWithdrawRequest);
router.patch('/withdraw-requests/:id', controller.reviewWithdrawRequest);
router.get('/cash-collections', controller.listCashCollections);
router.post('/cash-collections', controller.createCashCollection);
router.patch('/cash-collections/:id', controller.updateCashCollection);
router.get('/payouts', controller.listPayoutAttempts);
router.post('/payouts/razorpayx/contact', controller.createRazorpayXContact);
router.post('/payouts/razorpayx/fund-account', controller.createRazorpayXFundAccount);
router.post('/payouts/:id/process', controller.processPayout);
router.get('/refund-requests', controller.listRefundRequests);
router.post('/refund-requests', controller.createRefundRequest);
router.patch('/refund-requests/:id', controller.updateRefundRequest);
router.get('/cancellation-reasons', controller.listCancellationReasons);
router.post('/cancellation-reasons', controller.createCancellationReason);
router.patch('/cancellation-reasons/:id', controller.updateCancellationReason);
router.delete('/cancellation-reasons/:id', controller.deleteCancellationReason);
router.get('/loyalty', controller.getLoyaltyOverview);
router.post('/loyalty/transactions', controller.createLoyaltyTransaction);
router.get('/referrals', controller.listReferrals);
router.patch('/referrals/:id', controller.updateReferral);
router.get('/notification-templates', controller.listNotificationTemplates);
router.post('/notification-templates', controller.upsertNotificationTemplate);
router.patch('/notification-templates/:id', controller.updateNotificationTemplate);

// Reviews (admin view)
router.get('/reviews', controller.listAdminReviews);
router.patch('/reviews/:id/visibility', controller.updateAdminReviewVisibility);
router.delete('/reviews/:id', controller.deleteAdminReview);

// Analytics
router.get('/analytics/orders', controller.getOrderAnalytics);
router.get('/analytics/top-restaurants', controller.getTopRestaurants);
router.get('/analytics/export', controller.exportAnalytics);

// Reports
router.post('/reports/generate', controller.generateReport);
router.get('/reports/export', controller.exportReport);

// Coupon management
router.get('/coupons', controller.listCoupons);
router.post('/coupons', controller.createCoupon);
router.patch('/coupons/:id', controller.updateCoupon);
router.delete('/coupons/:id', controller.deleteCoupon);

// Promotions (real DB-backed)
router.get('/promotions', controller.listPromotions);
router.post('/promotions', controller.createPromotion);
router.put('/promotions/:id', controller.updatePromotion);
router.patch('/promotions/:id/status', controller.updatePromotionStatus);
router.delete('/promotions/:id', controller.deletePromotion);

// Platform settings (real DB-backed)
router.get('/settings/:section', controller.getSettings);
router.put('/settings/:section', controller.saveSettings);

// Geo-fencing (real DB-backed service zones)
router.get('/geo-fencing', controller.listGeoFencing);
router.post('/geo-fencing', controller.createGeoFencing);
router.put('/geo-fencing/:id', controller.updateGeoFencing);
router.patch('/geo-fencing/:id/status', controller.updateGeoFencingStatus);
router.delete('/geo-fencing/:id', controller.deleteGeoFencing);

// Roles and permissions
router.get('/roles', controller.listRoles);
router.post('/roles', controller.createRole);
router.put('/roles/:id', controller.updateRole);
router.delete('/roles/:id', controller.deleteRole);
router.get('/permissions', controller.listPermissions);
router.get('/roles/:id/permissions', controller.listRolePermissions);
router.put('/roles/:id/permissions', controller.saveRolePermissions);

export { router as adminRoutes };
