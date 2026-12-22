import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../di/service_locator.dart';
import '../network/dio_client.dart';
import '../network/api_endpoints.dart';
import '../utils/logger.dart';

/// Base API Service with common functionality
abstract class BaseApiService {
  final DioClient _client = ServiceLocator.dioClient;
  
  DioClient get client => _client;
  
  /// Handle API response with error handling
  Future<T> handleResponse<T>(
    Future<T> Function() apiCall, {
    String? errorMessage,
  }) async {
    try {
      return await apiCall();
    } catch (e) {
      AppLogger.error(errorMessage ?? 'API Error', e);
      rethrow;
    }
  }
}

/// Auth API Service
class AuthApiService extends BaseApiService {
  /// Send OTP to phone
  Future<Map<String, dynamic>> sendOtp(String phone) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.sendOtp,
        data: {'phone': phone},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to send OTP');
  }
  
  /// Verify OTP
  Future<Map<String, dynamic>> verifyOtp(String phone, String otp) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.verifyOtp,
        data: {'phone': phone, 'otp': otp},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to verify OTP');
  }
  
  /// Refresh token
  Future<Map<String, dynamic>> refreshToken(String refreshToken) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.refreshToken,
        data: {'refreshToken': refreshToken},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to refresh token');
  }
  
  /// Get user profile
  Future<Map<String, dynamic>> getProfile() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.profile);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get profile');
  }
  
  /// Update profile
  Future<Map<String, dynamic>> updateProfile({
    String? name,
    String? email,
    String? avatar,
  }) async {
    return handleResponse(() async {
      final response = await client.patch(
        ApiEndpoints.profile,
        data: {
          if (name != null) 'name': name,
          if (email != null) 'email': email,
          if (avatar != null) 'avatar': avatar,
        },
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to update profile');
  }
  
  /// Logout
  Future<void> logout() async {
    return handleResponse(() async {
      await client.post(ApiEndpoints.logout);
    }, errorMessage: 'Failed to logout');
  }
}

/// Restaurant API Service
class RestaurantApiService extends BaseApiService {
  /// Get restaurants list
  Future<Map<String, dynamic>> getRestaurants({
    int page = 1,
    int limit = 20,
    String? search,
    String? cuisine,
    String? sortBy,
    double? lat,
    double? lng,
  }) async {
    return handleResponse(() async {
      final response = await client.get(
        ApiEndpoints.restaurants,
        queryParameters: {
          'page': page,
          'limit': limit,
          if (search != null) 'search': search,
          if (cuisine != null) 'cuisine': cuisine,
          if (sortBy != null) 'sortBy': sortBy,
          if (lat != null) 'lat': lat,
          if (lng != null) 'lng': lng,
        },
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get restaurants');
  }
  
  /// Get restaurant details
  Future<Map<String, dynamic>> getRestaurantDetails(String id) async {
    return handleResponse(() async {
      final response = await client.get('${ApiEndpoints.restaurants}/$id');
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get restaurant details');
  }
  
  /// Get restaurant menu
  Future<Map<String, dynamic>> getRestaurantMenu(String restaurantId) async {
    return handleResponse(() async {
      final response = await client.get(
        '${ApiEndpoints.restaurants}/$restaurantId/menu',
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get menu');
  }
  
  /// Search restaurants
  Future<Map<String, dynamic>> searchRestaurants(String query) async {
    return handleResponse(() async {
      final response = await client.get(
        '${ApiEndpoints.restaurants}/search',
        queryParameters: {'q': query},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to search restaurants');
  }
}

/// Order API Service
class OrderApiService extends BaseApiService {
  /// Create order
  Future<Map<String, dynamic>> createOrder(Map<String, dynamic> orderData) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.orders,
        data: orderData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to create order');
  }
  
  /// Get order details
  Future<Map<String, dynamic>> getOrderDetails(String orderId) async {
    return handleResponse(() async {
      final response = await client.get('${ApiEndpoints.orders}/$orderId');
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get order details');
  }
  
  /// Get order history
  Future<Map<String, dynamic>> getOrderHistory({
    int page = 1,
    int limit = 20,
  }) async {
    return handleResponse(() async {
      final response = await client.get(
        ApiEndpoints.orders,
        queryParameters: {'page': page, 'limit': limit},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get order history');
  }
  
  /// Cancel order
  Future<Map<String, dynamic>> cancelOrder(String orderId) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.orders}/$orderId/cancel',
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to cancel order');
  }
  
  /// Rate order
  Future<Map<String, dynamic>> rateOrder(
    String orderId,
    Map<String, dynamic> ratingData,
  ) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.orders}/$orderId/rate',
        data: ratingData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to rate order');
  }
}

/// Cart API Service
class CartApiService extends BaseApiService {
  /// Get cart
  Future<Map<String, dynamic>> getCart() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.cart);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get cart');
  }
  
  /// Add to cart
  Future<Map<String, dynamic>> addToCart(Map<String, dynamic> itemData) async {
    return handleResponse(() async {
      final response = await client.post(ApiEndpoints.cart, data: itemData);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to add to cart');
  }
  
  /// Update cart item
  Future<Map<String, dynamic>> updateCartItem(
    String itemId,
    int quantity,
  ) async {
    return handleResponse(() async {
      final response = await client.patch(
        '${ApiEndpoints.cart}/$itemId',
        data: {'quantity': quantity},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to update cart');
  }
  
  /// Remove from cart
  Future<void> removeFromCart(String itemId) async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.cart}/$itemId');
    }, errorMessage: 'Failed to remove from cart');
  }
  
  /// Clear cart
  Future<void> clearCart() async {
    return handleResponse(() async {
      await client.delete(ApiEndpoints.cart);
    }, errorMessage: 'Failed to clear cart');
  }
  
  /// Apply coupon
  Future<Map<String, dynamic>> applyCoupon(String code) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.cart}/coupon',
        data: {'code': code},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to apply coupon');
  }
  
  /// Remove coupon
  Future<void> removeCoupon() async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.cart}/coupon');
    }, errorMessage: 'Failed to remove coupon');
  }
}

/// Address API Service
class AddressApiService extends BaseApiService {
  /// Get all addresses
  Future<Map<String, dynamic>> getAddresses() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.addresses);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get addresses');
  }
  
  /// Add address
  Future<Map<String, dynamic>> addAddress(Map<String, dynamic> addressData) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.addresses,
        data: addressData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to add address');
  }
  
  /// Update address
  Future<Map<String, dynamic>> updateAddress(
    String addressId,
    Map<String, dynamic> addressData,
  ) async {
    return handleResponse(() async {
      final response = await client.patch(
        '${ApiEndpoints.addresses}/$addressId',
        data: addressData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to update address');
  }
  
  /// Delete address
  Future<void> deleteAddress(String addressId) async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.addresses}/$addressId');
    }, errorMessage: 'Failed to delete address');
  }
  
  /// Set default address
  Future<void> setDefaultAddress(String addressId) async {
    return handleResponse(() async {
      await client.patch('${ApiEndpoints.addresses}/$addressId/default');
    }, errorMessage: 'Failed to set default address');
  }
}

/// Payment API Service
class PaymentApiService extends BaseApiService {
  /// Get saved payment methods
  Future<Map<String, dynamic>> getPaymentMethods() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.paymentMethods);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get payment methods');
  }
  
  /// Add payment method
  Future<Map<String, dynamic>> addPaymentMethod(
    Map<String, dynamic> paymentData,
  ) async {
    return handleResponse(() async {
      final response = await client.post(
        ApiEndpoints.paymentMethods,
        data: paymentData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to add payment method');
  }
  
  /// Delete payment method
  Future<void> deletePaymentMethod(String id) async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.paymentMethods}/$id');
    }, errorMessage: 'Failed to delete payment method');
  }
  
  /// Initiate payment
  Future<Map<String, dynamic>> initiatePayment(
    Map<String, dynamic> paymentData,
  ) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.payments}/initiate',
        data: paymentData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to initiate payment');
  }
  
  /// Verify payment
  Future<Map<String, dynamic>> verifyPayment(String paymentId) async {
    return handleResponse(() async {
      final response = await client.get(
        '${ApiEndpoints.payments}/$paymentId/verify',
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to verify payment');
  }
}

/// Coupon API Service
class CouponApiService extends BaseApiService {
  /// Get available coupons
  Future<Map<String, dynamic>> getCoupons() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.coupons);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get coupons');
  }
  
  /// Validate coupon
  Future<Map<String, dynamic>> validateCoupon(
    String code,
    double cartTotal,
  ) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.coupons}/validate',
        data: {'code': code, 'cartTotal': cartTotal},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to validate coupon');
  }
}

/// Review API Service
class ReviewApiService extends BaseApiService {
  /// Get restaurant reviews
  Future<Map<String, dynamic>> getRestaurantReviews(
    String restaurantId, {
    int page = 1,
    int limit = 20,
  }) async {
    return handleResponse(() async {
      final response = await client.get(
        '${ApiEndpoints.restaurants}/$restaurantId/reviews',
        queryParameters: {'page': page, 'limit': limit},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get reviews');
  }
  
  /// Add review
  Future<Map<String, dynamic>> addReview(
    String restaurantId,
    Map<String, dynamic> reviewData,
  ) async {
    return handleResponse(() async {
      final response = await client.post(
        '${ApiEndpoints.restaurants}/$restaurantId/reviews',
        data: reviewData,
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to add review');
  }
  
  /// Get my reviews
  Future<Map<String, dynamic>> getMyReviews({
    int page = 1,
    int limit = 20,
  }) async {
    return handleResponse(() async {
      final response = await client.get(
        ApiEndpoints.myReviews,
        queryParameters: {'page': page, 'limit': limit},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get my reviews');
  }
  
  /// Delete review
  Future<void> deleteReview(String reviewId) async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.reviews}/$reviewId');
    }, errorMessage: 'Failed to delete review');
  }
}

/// Notification API Service
class NotificationApiService extends BaseApiService {
  /// Get notifications
  Future<Map<String, dynamic>> getNotifications({
    int page = 1,
    int limit = 20,
  }) async {
    return handleResponse(() async {
      final response = await client.get(
        ApiEndpoints.notifications,
        queryParameters: {'page': page, 'limit': limit},
      );
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get notifications');
  }
  
  /// Mark notification as read
  Future<void> markAsRead(String notificationId) async {
    return handleResponse(() async {
      await client.patch('${ApiEndpoints.notifications}/$notificationId/read');
    }, errorMessage: 'Failed to mark as read');
  }
  
  /// Mark all as read
  Future<void> markAllAsRead() async {
    return handleResponse(() async {
      await client.patch('${ApiEndpoints.notifications}/read-all');
    }, errorMessage: 'Failed to mark all as read');
  }
  
  /// Register FCM token
  Future<void> registerFcmToken(String token) async {
    return handleResponse(() async {
      await client.post(
        '${ApiEndpoints.notifications}/token',
        data: {'token': token},
      );
    }, errorMessage: 'Failed to register FCM token');
  }
}

/// Favorites API Service
class FavoritesApiService extends BaseApiService {
  /// Get favorite restaurants
  Future<Map<String, dynamic>> getFavoriteRestaurants() async {
    return handleResponse(() async {
      final response = await client.get(ApiEndpoints.favorites);
      return response.data as Map<String, dynamic>;
    }, errorMessage: 'Failed to get favorites');
  }
  
  /// Add to favorites
  Future<void> addToFavorites(String restaurantId) async {
    return handleResponse(() async {
      await client.post(
        ApiEndpoints.favorites,
        data: {'restaurantId': restaurantId},
      );
    }, errorMessage: 'Failed to add to favorites');
  }
  
  /// Remove from favorites
  Future<void> removeFromFavorites(String restaurantId) async {
    return handleResponse(() async {
      await client.delete('${ApiEndpoints.favorites}/$restaurantId');
    }, errorMessage: 'Failed to remove from favorites');
  }
}

// Riverpod Providers for Services
final authApiServiceProvider = Provider<AuthApiService>((ref) => AuthApiService());
final restaurantApiServiceProvider = Provider<RestaurantApiService>((ref) => RestaurantApiService());
final orderApiServiceProvider = Provider<OrderApiService>((ref) => OrderApiService());
final cartApiServiceProvider = Provider<CartApiService>((ref) => CartApiService());
final addressApiServiceProvider = Provider<AddressApiService>((ref) => AddressApiService());
final paymentApiServiceProvider = Provider<PaymentApiService>((ref) => PaymentApiService());
final couponApiServiceProvider = Provider<CouponApiService>((ref) => CouponApiService());
final reviewApiServiceProvider = Provider<ReviewApiService>((ref) => ReviewApiService());
final notificationApiServiceProvider = Provider<NotificationApiService>((ref) => NotificationApiService());
final favoritesApiServiceProvider = Provider<FavoritesApiService>((ref) => FavoritesApiService());
