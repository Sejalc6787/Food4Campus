/// API Endpoints configuration
/// Centralized place for all API routes
abstract class ApiEndpoints {
  // Backend API. Override at build time with:
  // --dart-define=API_BASE_URL=https://your-api-domain.com/api/v1
  static const String productionApiBaseUrl = 'https://api.dharfar.com/api/v1';
  static const String productionAdminPanelUrl =
      'https://restaurant.dharfar.com';

  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: productionApiBaseUrl,
  );

  static const String adminPanelUrl = String.fromEnvironment(
    'ADMIN_PANEL_URL',
    defaultValue: productionAdminPanelUrl,
  );

  // ── Auth ──────────────────────────────────────────────────
  static const String sendOtp = '/auth/send-otp';
  static const String validateOtp = '/auth/validate-otp';
  static const String verifyOtp = '/auth/verify-otp';
  static const String customerLogin = '/auth/customer-login';
  static const String refreshToken = '/auth/refresh';
  static const String logout = '/auth/logout';
  static const String me = '/auth/me';

  // ── User ──────────────────────────────────────────────────
  static const String profile = '/user/profile';
  static const String updateProfile = '/user/profile';
  static const String uploadAvatar = '/media/upload';
  static const String deleteAccount = '/user/account';

  // ── Addresses ─────────────────────────────────────────────
  static const String addresses = '/user/addresses';
  static String addressById(String id) => '/user/addresses/$id';
  static String setDefaultAddress(String id) => '/user/addresses/$id/default';

  // ── Restaurants ───────────────────────────────────────────
  static const String restaurants = '/restaurants';
  static const String nearbyRestaurants = '/restaurants/nearby';
  static const String searchRestaurants = '/restaurants/search';
  static String restaurantById(String id) => '/restaurants/$id';
  static String restaurantMenu(String id) => '/restaurants/$id/menu';
  static String restaurantReviews(String id) => '/restaurants/$id/reviews';

  // ── Cart ──────────────────────────────────────────────────
  static const String cart = '/cart';
  static const String cartItems = '/cart/items';
  static String cartItemById(String id) => '/cart/items/$id';
  static const String validateCart = '/cart/validate';

  // ── Checkout ──────────────────────────────────────────────
  static const String calculateCheckout = '/checkout/calculate';
  static const String applyCoupon = '/checkout/apply-coupon';
  static const String removeCoupon = '/checkout/coupon';
  static const String createOrder = '/checkout/create-order';
  static const String paymentIntent = '/checkout/payment-intent';

  // ── Orders ────────────────────────────────────────────────
  static const String orders = '/orders';
  static String orderById(String id) => '/orders/$id';
  static String verifyPayment(String id) => '/orders/$id/verify-payment';
  static String trackOrder(String id) => '/orders/$id/track';
  static String cancelOrder(String id) => '/orders/$id/cancel';
  static String requestRefund(String id) => '/orders/$id/refund-request';
  static String reorder(String id) => '/orders/$id/reorder';
  static String reviewOrder(String id) => '/orders/$id/review';

  // ── Favorites ─────────────────────────────────────────────
  static const String favoriteRestaurants = '/user/favorites/restaurants';
  static String favoriteRestaurantById(String id) =>
      '/user/favorites/restaurants/$id';
  static const String favoriteItems = '/user/favorites/items';
  static String favoriteItemById(String id) => '/user/favorites/items/$id';

  // ── Coupons & Promotions ──────────────────────────────────
  static const String promotions = '/promotions';
  static const String coupons = '/coupons';
  static const String availableCoupons = '/coupons/available';
  static const String validateCoupon = '/coupons/validate';

  // ── Notifications ─────────────────────────────────────────
  static const String notifications = '/notifications';
  static String notificationById(String id) => '/notifications/$id';
  static const String readAllNotifications = '/notifications/read-all';
  static const String registerDevice = '/users/devices';
  static String unregisterDevice(String id) => '/users/devices/$id';

  // ── Payment Methods ───────────────────────────────────────
  static const String paymentMethods = '/payment-methods';
  static String paymentMethodById(String id) => '/payment-methods/$id';
  static const String payments = '/payments';

  // ── Reviews ───────────────────────────────────────────────
  static const String reviews = '/reviews';
  static const String myReviews = '/reviews/my';
  static String reviewById(String id) => '/reviews/$id';
  static String reviewsForRestaurant(String id) => '/reviews/restaurant/$id';
  static String reviewStatsForRestaurant(String id) =>
      '/reviews/restaurant/$id/stats';

  // ── Favorites ─────────────────────────────────────────────
  static const String favorites = '/favorites';

  // ── Tenant ────────────────────────────────────────────────
  static const String tenant = '/tenant';
  static String appSettings(String section) => '/app-settings/$section';

  // ── Geo Services ──────────────────────────────────────────
  static const String reverseGeocode = '/geo/reverse';
  static const String addressAutocomplete = '/geo/autocomplete';
  static const String validateDelivery = '/geo/validate-delivery';

  // ── Upload ────────────────────────────────────────────────
  static const String uploadImage = '/media/upload';
}
