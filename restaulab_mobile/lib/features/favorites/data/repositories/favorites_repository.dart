import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/storage/local_storage.dart';
import '../../../../core/utils/logger.dart';
import '../../../home/data/models/restaurant_model.dart';
import '../../../restaurant/data/models/menu_item_model.dart';

/// Favorites Repository Provider
final favoritesRepositoryProvider = Provider<FavoritesRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  final localStorage = ref.read(localStorageServiceProvider);
  return FavoritesRepository(dioClient: dioClient, localStorage: localStorage);
});

/// Repository for favorites operations
class FavoritesRepository {
  final DioClient _dioClient;
  final LocalStorageService _localStorage;

  FavoritesRepository({
    required DioClient dioClient,
    required LocalStorageService localStorage,
  }) : _dioClient = dioClient,
       _localStorage = localStorage;

  /// Get favorite restaurants
  Future<List<Restaurant>> getFavoriteRestaurants() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.favoriteRestaurants);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is List) {
        return data.map((e) {
          final json = e as Map<String, dynamic>;
          final restaurantJson =
              json['restaurant'] as Map<String, dynamic>? ?? json;
          return Restaurant.fromJson(_normalizeRestaurantJson(restaurantJson));
        }).toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch favorite restaurants', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch favorite restaurants', e, st);
      rethrow;
    }
  }

  /// Add restaurant to favorites
  Future<void> addFavoriteRestaurant(String restaurantId) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.favoriteRestaurantById(restaurantId),
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to add favorite', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to add favorite', e, st);
      rethrow;
    }
  }

  /// Remove restaurant from favorites
  Future<void> removeFavoriteRestaurant(String restaurantId) async {
    try {
      final response = await _dioClient.delete(
        ApiEndpoints.favoriteRestaurantById(restaurantId),
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to remove favorite', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to remove favorite', e, st);
      rethrow;
    }
  }

  /// Get favorite menu items
  Future<List<Map<String, dynamic>>> getFavoriteItems() async {
    final localItems = _getLocalFavoriteItems();
    try {
      final response = await _dioClient.get(ApiEndpoints.favoriteItems);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data;
      if (data is List) {
        return data.map((e) {
          final json = e as Map<String, dynamic>;
          final itemJson =
              json['item'] as Map<String, dynamic>? ??
              json['menuItem'] as Map<String, dynamic>? ??
              json;
          return itemJson;
        }).toList();
      }
      return localItems;
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch favorite items', e, e.stackTrace);
      return localItems;
    } catch (e, st) {
      AppLogger.error('Failed to fetch favorite items', e, st);
      return localItems;
    }
  }

  /// Add menu item to favorites
  Future<void> addFavoriteItem(MenuItem item, {String? restaurantId}) async {
    await _saveLocalFavoriteItem(item, restaurantId: restaurantId);
    try {
      await _dioClient.post(
        ApiEndpoints.favoriteItems,
        data: {'itemId': item.id},
      );
    } on DioException catch (e) {
      AppLogger.error('Failed to add favorite item', e, e.stackTrace);
    } catch (e, st) {
      AppLogger.error('Failed to add favorite item', e, st);
    }
  }

  /// Remove menu item from favorites
  Future<void> removeFavoriteItem(String itemId) async {
    await _removeLocalFavoriteItem(itemId);
    try {
      await _dioClient.delete(ApiEndpoints.favoriteItemById(itemId));
    } on DioException catch (e) {
      AppLogger.error('Failed to remove favorite item', e, e.stackTrace);
    } catch (e, st) {
      AppLogger.error('Failed to remove favorite item', e, st);
    }
  }

  List<Map<String, dynamic>> _getLocalFavoriteItems() {
    return _localStorage.favoriteItems
        .map((encoded) {
          try {
            return jsonDecode(encoded) as Map<String, dynamic>;
          } catch (_) {
            return null;
          }
        })
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<void> _saveLocalFavoriteItem(
    MenuItem item, {
    String? restaurantId,
  }) async {
    final items = _getLocalFavoriteItems()
        .where((favorite) => favorite['id'] != item.id)
        .toList();
    final json = item.toJson()
      ..['restaurantId'] = item.restaurantId ?? restaurantId
      ..['addedAt'] = DateTime.now().toIso8601String();
    items.insert(0, json);
    await _localStorage.setFavoriteItems(
      items.map((favorite) => jsonEncode(favorite)).toList(),
    );
  }

  Future<void> _removeLocalFavoriteItem(String itemId) async {
    final items = _getLocalFavoriteItems()
        .where((favorite) => favorite['id'] != itemId)
        .toList();
    await _localStorage.setFavoriteItems(
      items.map((favorite) => jsonEncode(favorite)).toList(),
    );
  }

  Map<String, dynamic> _normalizeRestaurantJson(Map<String, dynamic> json) {
    final cuisineTypes = json['cuisineTypes'];
    final cuisines = cuisineTypes is List
        ? cuisineTypes.map((value) => value.toString()).toList()
        : const <String>[];

    return {
      ...json,
      'cuisine':
          json['cuisine'] as String? ??
          (cuisines.isNotEmpty ? cuisines.join(', ') : 'Restaurant'),
      'reviewCount': json['reviewCount'] as int? ?? 0,
      'deliveryTime':
          json['deliveryTime'] as String? ??
          '${(json['prepTimeMinutes'] as num?)?.toInt() ?? 30} min',
      'minOrder': json['minOrder'] as num? ?? 0,
      'distance': json['distance']?.toString() ?? '',
      'imageUrl':
          json['imageUrl'] as String? ??
          json['coverImageUrl'] as String? ??
          json['logoUrl'] as String? ??
          '',
      'isOpen': json['isOpen'] as bool? ?? true,
      'isFavorite': true,
      'tags': json['tags'] as List<dynamic>? ?? cuisines,
    };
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
        return Exception('Item not found.');
      case 500:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
