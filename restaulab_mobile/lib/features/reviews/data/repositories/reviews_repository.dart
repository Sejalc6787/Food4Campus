import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../models/review_model.dart';

/// Reviews Repository Provider
final reviewsRepositoryProvider = Provider<ReviewsRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return ReviewsRepository(dioClient: dioClient);
});

/// Repository for review operations
class ReviewsRepository {
  final DioClient _dioClient;

  ReviewsRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get my reviews
  Future<List<Review>> getMyReviews({int page = 1, int limit = 20}) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.myReviews,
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
            .map((e) => Review.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      if (data is Map<String, dynamic> && data['reviews'] is List) {
        return (data['reviews'] as List)
            .map((e) => Review.fromJson(e as Map<String, dynamic>))
            .toList();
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

  /// Get restaurant reviews
  Future<List<Review>> getRestaurantReviews(
    String restaurantId, {
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.reviewsForRestaurant(restaurantId),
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
            .map((e) => Review.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      if (data is Map<String, dynamic> && data['reviews'] is List) {
        return (data['reviews'] as List)
            .map((e) => Review.fromJson(e as Map<String, dynamic>))
            .toList();
      }
      return [];
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch restaurant reviews', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch restaurant reviews', e, st);
      rethrow;
    }
  }

  /// Get restaurant review stats
  Future<Map<String, dynamic>> getRestaurantReviewStats(
    String restaurantId,
  ) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.reviewStatsForRestaurant(restaurantId),
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }

      return apiResponse.data as Map<String, dynamic>;
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch review stats', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch review stats', e, st);
      rethrow;
    }
  }

  /// Submit a review for an order
  Future<Review> submitReview({
    required String orderId,
    required int rating,
    String? menuItemId,
    String? comment,
    List<String>? photoUrls,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.reviewOrder(orderId),
        data: {
          'rating': rating,
          if (menuItemId != null) 'menuItemId': menuItemId,
          if (comment != null) 'comment': comment,
          if (photoUrls != null && photoUrls.isNotEmpty) 'photos': photoUrls,
        },
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      return Review.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to submit review', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to submit review', e, st);
      rethrow;
    }
  }

  /// Delete a review
  Future<void> deleteReview(String reviewId) async {
    try {
      final response = await _dioClient.delete(
        ApiEndpoints.reviewById(reviewId),
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to delete review', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to delete review', e, st);
      rethrow;
    }
  }

  /// Upload review photo
  Future<String> uploadPhoto(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'file': await MultipartFile.fromFile(filePath),
      });

      final response = await _dioClient.upload(
        ApiEndpoints.uploadImage,
        formData: formData,
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        throw Exception(apiResponse.message);
      }

      final data = apiResponse.data as Map<String, dynamic>;
      return _absoluteUploadUrl(data['url'] as String?);
    } on DioException catch (e) {
      AppLogger.error('Failed to upload photo', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to upload photo', e, st);
      rethrow;
    }
  }

  String _absoluteUploadUrl(String? url) {
    if (url == null || url.isEmpty) {
      throw Exception('Upload completed but no image URL was returned.');
    }

    final parsed = Uri.tryParse(url);
    if (parsed != null && parsed.hasScheme) {
      return url;
    }

    final baseUri = Uri.parse(ApiEndpoints.baseUrl);
    return '${baseUri.scheme}://${baseUri.authority}$url';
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
        return Exception('Review not found.');
      case 409:
        return Exception('You have already reviewed this order.');
      case 500:
        return Exception('Server error. Please try again later.');
      default:
        return Exception('Something went wrong. Please try again.');
    }
  }
}
