import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../models/order_model.dart';

/// Orders Repository Provider
final ordersRepositoryProvider = Provider<OrdersRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return OrdersRepository(dioClient: dioClient);
});

/// Repository for order operations
class OrdersRepository {
  final DioClient _dioClient;

  OrdersRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get order history
  Future<List<Order>> getOrders({int page = 1, int limit = 20}) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.orders,
        queryParameters: {'page': page, 'limit': limit},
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
            .map((e) => Order.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      if (data is Map<String, dynamic> && data['orders'] is List) {
        return (data['orders'] as List)
            .map((e) => Order.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch orders', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch orders', e, st);
      rethrow;
    }
  }

  /// Get order by ID
  Future<Order> getOrderById(String orderId) async {
    try {
      final response = await _dioClient.get(ApiEndpoints.orderById(orderId));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return Order.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch order detail', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch order detail', e, st);
      rethrow;
    }
  }

  /// Track order
  Future<OrderTracking> trackOrder(String orderId) async {
    try {
      final response = await _dioClient.get(ApiEndpoints.trackOrder(orderId));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return OrderTracking.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to track order', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to track order', e, st);
      rethrow;
    }
  }

  /// Cancel order
  Future<Order> cancelOrder(String orderId, {String? reason}) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.cancelOrder(orderId),
        data: reason != null ? {'reason': reason} : null,
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return Order.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to cancel order', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to cancel order', e, st);
      rethrow;
    }
  }

  /// Reorder (clone previous order into cart)
  Future<void> reorder(String orderId) async {
    try {
      final response = await _dioClient.post(ApiEndpoints.reorder(orderId));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to reorder', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to reorder', e, st);
      rethrow;
    }
  }

  Future<void> requestRefund(String orderId, {String? reason}) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.requestRefund(orderId),
        data: {'reason': reason ?? 'Customer requested refund from app'},
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to request refund', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to request refund', e, st);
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
      case 401:
        return Exception('Please login again.');
      case 404:
        return Exception('Order not found.');
      case 500:
      case 502:
      case 503:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
