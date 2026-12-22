import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../models/cart_models.dart';
import '../models/address_model.dart';

/// Cart Repository Provider
final cartRepositoryProvider = Provider<CartRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return CartRepository(dioClient: dioClient);
});

/// Repository for cart and checkout operations
class CartRepository {
  final DioClient _dioClient;

  CartRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get current cart from backend
  Future<CartState> getCart() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.cart);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        // If cart doesn't exist yet, return empty state
        return const CartState();
      }

      return CartState.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch cart', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch cart', e, st);
      rethrow;
    }
  }

  /// Get available coupons
  Future<List<Coupon>> getAvailableCoupons({
    String? restaurantId,
    double? subtotal,
    List<String>? itemIds,
  }) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.availableCoupons,
        queryParameters: {
          if (restaurantId != null) 'restaurantId': restaurantId,
          if (subtotal != null && subtotal > 0) 'subtotal': subtotal,
          if (itemIds != null && itemIds.isNotEmpty)
            'itemIds': itemIds.join(','),
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is List) {
        return data
            .map((e) => Coupon.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch coupons', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch coupons', e, st);
      rethrow;
    }
  }

  /// Validate and apply coupon — returns computed discount amount
  Future<double> applyCoupon({
    required String couponCode,
    required double subtotal,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.applyCoupon,
        data: {'couponCode': couponCode, 'subtotal': subtotal},
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data as Map<String, dynamic>;
      return (data['discount'] as num?)?.toDouble() ?? 0.0;
    } on DioException catch (e) {
      AppLogger.error('Failed to apply coupon', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to apply coupon', e, st);
      rethrow;
    }
  }

  /// Calculate checkout totals
  Future<CheckoutCalculation> calculateCheckout({
    required List<CartItem> items,
    String? addressId,
    String? couponCode,
    bool isGoldMember = false,
    double? goldDiscountPercent,
    double? goldMaxDiscount,
    bool? goldFreeDelivery,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.calculateCheckout,
        data: {
          'items': items.map((e) => e.toJson()).toList(),
          if (addressId != null) 'addressId': addressId,
          if (couponCode != null) 'couponCode': couponCode,
          'isGoldMember': isGoldMember,
          if (goldDiscountPercent != null)
            'goldDiscountPercent': goldDiscountPercent,
          if (goldMaxDiscount != null) 'goldMaxDiscount': goldMaxDiscount,
          if (goldFreeDelivery != null) 'goldFreeDelivery': goldFreeDelivery,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return CheckoutCalculation.fromJson(
        apiResponse.data as Map<String, dynamic>,
      );
    } on DioException catch (e) {
      AppLogger.error('Failed to calculate checkout', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to calculate checkout', e, st);
      rethrow;
    }
  }

  /// Create order
  Future<Map<String, dynamic>> createOrder({
    required String restaurantId,
    required List<CartItem> items,
    String? addressId,
    required String paymentMethod,
    String? couponCode,
    String? specialInstructions,
    bool isGoldMember = false,
    double? goldDiscountPercent,
    double? goldMaxDiscount,
    bool? goldFreeDelivery,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.createOrder,
        data: {
          'restaurantId': restaurantId,
          'items': items.map((e) => e.toJson()).toList(),
          if (addressId != null) 'addressId': addressId,
          'paymentMethod': paymentMethod,
          if (couponCode != null) 'couponCode': couponCode,
          if (specialInstructions != null)
            'specialInstructions': specialInstructions,
          'isGoldMember': isGoldMember,
          if (goldDiscountPercent != null)
            'goldDiscountPercent': goldDiscountPercent,
          if (goldMaxDiscount != null) 'goldMaxDiscount': goldMaxDiscount,
          if (goldFreeDelivery != null) 'goldFreeDelivery': goldFreeDelivery,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return apiResponse.data as Map<String, dynamic>;
    } on DioException catch (e) {
      AppLogger.error('Failed to create order', e, e.stackTrace);
      AppLogger.error(
        'Request Info: ${e.requestOptions.method} ${e.requestOptions.uri}',
      );
      AppLogger.error('Request Headers: ${e.requestOptions.headers}');
      AppLogger.error('Response Data: ${e.response?.data}');
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to create order', e, st);
      rethrow;
    }
  }

  /// Verify Razorpay payment
  Future<Map<String, dynamic>> verifyPayment({
    required String orderId,
    String? razorpayPaymentId,
    String? razorpayOrderId,
    String? razorpaySignature,
    String? cashfreeOrderId,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.verifyPayment(orderId),
        data: {
          if (cashfreeOrderId != null) 'cashfreeOrderId': cashfreeOrderId,
          if (razorpayPaymentId != null) 'razorpayPaymentId': razorpayPaymentId,
          if (razorpayOrderId != null) 'razorpayOrderId': razorpayOrderId,
          if (razorpaySignature != null) 'razorpaySignature': razorpaySignature,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return apiResponse.data as Map<String, dynamic>;
    } on DioException catch (e) {
      AppLogger.error('Failed to verify payment', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to verify payment', e, st);
      rethrow;
    }
  }

  /// Get user addresses
  Future<List<Address>> getAddresses() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.addresses);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is List) {
        return data
            .map((e) => Address.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch addresses', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch addresses', e, st);
      rethrow;
    }
  }

  /// Add address
  Future<Address> addAddress(Map<String, dynamic> data) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.addresses,
        data: data,
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return Address.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to add address', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to add address', e, st);
      rethrow;
    }
  }

  /// Get platform payment methods configuration
  Future<Map<String, dynamic>> getPlatformPaymentSettings() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.paymentMethods);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is Map<String, dynamic>) {
        return data;
      }
      return {
        'razorpay': true,
        'cashOnDelivery': false,
        'upi': true,
        'cards': true,
      };
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch payment settings', e, e.stackTrace);
      return {
        'razorpay': true,
        'cashOnDelivery': false,
        'upi': true,
        'cards': true,
      };
    } catch (e, st) {
      AppLogger.error('Failed to fetch payment settings', e, st);
      return {
        'razorpay': true,
        'cashOnDelivery': false,
        'upi': true,
        'cards': true,
      };
    }
  }

  Future<List<PaymentMethod>> getPaymentMethods() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.paymentMethods);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is List) {
        return data
            .map((e) => PaymentMethod.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch payment methods', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch payment methods', e, st);
      rethrow;
    }
  }

  /// Add a new payment method (card)
  Future<void> addPaymentMethod({
    required String cardNumber,
    required String expiryMonth,
    required String expiryYear,
    required String cvv,
    required String cardHolderName,
    String? brand,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.paymentMethods,
        data: {
          'cardNumber': cardNumber.replaceAll(' ', ''),
          'expiryMonth': expiryMonth,
          'expiryYear': expiryYear,
          'cvv': cvv,
          'cardHolderName': cardHolderName,
          'brand': brand,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to add payment method', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to add payment method', e, st);
      rethrow;
    }
  }

  /// Delete a payment method
  Future<void> deletePaymentMethod(String id) async {
    try {
      final response = await _dioClient.delete(
        ApiEndpoints.paymentMethodById(id),
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to delete payment method', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to delete payment method', e, st);
      rethrow;
    }
  }

  /// Handle Dio errors
  Exception _handleDioError(DioException e) {
    final statusCode = e.response?.statusCode;
    final responseData = e.response?.data;
    if (responseData is Map<String, dynamic>) {
      final message = responseData['message'] as String?;
      if (message != null) return Exception(message);
    }
    switch (statusCode) {
      case 400:
        return Exception('Invalid request. Please check your input.');
      case 401:
        return Exception('Please login again.');
      case 422:
        return Exception('Validation failed.');
      case 500:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
