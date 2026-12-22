import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../models/restaurant_model.dart';
import '../models/category_model.dart';
import '../models/promotion_model.dart';

/// Home Repository Provider
final homeRepositoryProvider = Provider<HomeRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return HomeRepository(dioClient: dioClient);
});

/// Home Repository
class HomeRepository {
  final DioClient _dioClient;

  HomeRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get nearby restaurants
  Future<List<Restaurant>> getNearbyRestaurants({
    double? latitude,
    double? longitude,
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.nearbyRestaurants,
        queryParameters: {
          'page': page,
          'limit': limit,
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      return _parseRestaurantList(apiResponse.data);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch nearby restaurants', e, e.stackTrace);
      return _getRestaurantsFallback(latitude: latitude, longitude: longitude);
    } catch (e, st) {
      AppLogger.error('Failed to fetch nearby restaurants', e, st);
      return _getRestaurantsFallback(latitude: latitude, longitude: longitude);
    }
  }

  Future<List<Restaurant>> _getRestaurantsFallback({
    double? latitude,
    double? longitude,
  }) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.restaurants,
        queryParameters: {
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
        },
      );
      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) return [];
      return _parseRestaurantList(apiResponse.data);
    } catch (e, st) {
      AppLogger.error('Failed to fetch fallback restaurants', e, st);
      return [];
    }
  }

  List<Restaurant> _parseRestaurantList(dynamic data) {
    if (data is List) {
      return data
          .whereType<Map<String, dynamic>>()
          .map(Restaurant.fromJson)
          .toList();
    }
    if (data is Map<String, dynamic> && data['restaurants'] is List) {
      return (data['restaurants'] as List)
          .whereType<Map<String, dynamic>>()
          .map(Restaurant.fromJson)
          .toList();
    }
    return [];
  }

  /// Get categories
  Future<List<Category>> getCategories([String? restaurantId]) async {
    try {
      final response = await _dioClient.get(
        '${ApiEndpoints.restaurants}/categories',
        queryParameters: {
          if (restaurantId != null) 'restaurantId': restaurantId,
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
            .map((e) => Category.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch categories', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch categories', e, st);
      rethrow;
    }
  }

  /// Get promotions/banners
  Future<List<Promotion>> getPromotions() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.promotions);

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
            .map((e) => Promotion.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch promotions', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch promotions', e, st);
      rethrow;
    }
  }

  /// Get public app settings for consumer app sections
  Future<Map<String, dynamic>> getAppSettings(String section) async {
    try {
      final response = await _dioClient.get(ApiEndpoints.appSettings(section));
      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is Map<String, dynamic>) return data;
      return {};
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch app settings', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch app settings', e, st);
      rethrow;
    }
  }

  /// Search restaurants
  Future<List<Restaurant>> searchRestaurants(String query) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.searchRestaurants,
        queryParameters: {'search': query},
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
            .map((e) => Restaurant.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      if (data is Map<String, dynamic> && data['restaurants'] is List) {
        return (data['restaurants'] as List)
            .map((e) => Restaurant.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to search restaurants', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to search restaurants', e, st);
      rethrow;
    }
  }

  /// Get restaurant by ID
  Future<Restaurant?> getRestaurantById(String id) async {
    try {
      final response = await _dioClient.get(ApiEndpoints.restaurantById(id));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        return null;
      }

      return Restaurant.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch restaurant', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch restaurant', e, st);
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
        return Exception('Not found.');
      case 500:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
