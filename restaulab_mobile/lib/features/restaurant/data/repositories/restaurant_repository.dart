import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../models/menu_item_model.dart';

/// Restaurant Repository Provider
final restaurantRepositoryProvider = Provider<RestaurantRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return RestaurantRepository(dioClient: dioClient);
});

/// Restaurant Repository
class RestaurantRepository {
  final DioClient _dioClient;

  RestaurantRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get menu items for a restaurant
  Future<List<MenuItem>> getMenuItems(String restaurantId) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.restaurantMenu(restaurantId),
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
            .map((e) => MenuItem.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      if (data is Map<String, dynamic> && data['items'] is List) {
        return (data['items'] as List)
            .map((e) => MenuItem.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch menu items', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch menu items', e, st);
      rethrow;
    }
  }

  /// Search menu items in a restaurant
  Future<List<MenuItem>> searchMenuItems(String restaurantId, String query) async {
    try {
      final response = await _dioClient.get(
        '${ApiEndpoints.restaurants}/$restaurantId/menu-items/search',
        queryParameters: {'q': query},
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
            .map((e) => MenuItem.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to search menu items', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to search menu items', e, st);
      rethrow;
    }
  }

  /// Get restaurant reviews
  Future<List<Map<String, dynamic>>> getRestaurantReviews(
    String restaurantId, {
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.restaurantReviews(restaurantId),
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
        return data.cast<Map<String, dynamic>>();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch reviews', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch reviews', e, st);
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
        return Exception('Restaurant not found.');
      case 500:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
