import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../../../cart/data/models/address_model.dart';

/// Profile Repository Provider
final profileRepositoryProvider = Provider<ProfileRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return ProfileRepository(dioClient: dioClient);
});

/// Repository for profile/user operations
class ProfileRepository {
  final DioClient _dioClient;

  ProfileRepository({required DioClient dioClient}) : _dioClient = dioClient;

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

  /// Add new address
  Future<Address> addAddress({
    required String label,
    required String address,
    required String city,
    required String state,
    required String pincode,
    String? landmark,
    double? latitude,
    double? longitude,
    bool isDefault = false,
  }) async {
    try {
      final response = await _dioClient.post(
        ApiEndpoints.addresses,
        data: {
          'label': label,
          'addressLine1': address,
          'city': city,
          'state': state,
          'postalCode': pincode,
          if (landmark != null) 'landmark': landmark,
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
          'isDefault': isDefault,
        },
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

  /// Update address
  Future<Address> updateAddress(String id, Map<String, dynamic> data) async {
    try {
      final response = await _dioClient.put(
        ApiEndpoints.addressById(id),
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
      AppLogger.error('Failed to update address', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to update address', e, st);
      rethrow;
    }
  }

  /// Delete address
  Future<void> deleteAddress(String id) async {
    try {
      final response = await _dioClient.delete(ApiEndpoints.addressById(id));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to delete address', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to delete address', e, st);
      rethrow;
    }
  }

  /// Set default address
  Future<void> setDefaultAddress(String id) async {
    try {
      final response = await _dioClient.put(ApiEndpoints.setDefaultAddress(id));

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to set default address', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to set default address', e, st);
      rethrow;
    }
  }

  /// Upload avatar
  Future<String> uploadAvatar(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'file': await MultipartFile.fromFile(filePath),
      });

      final response = await _dioClient.upload(
        ApiEndpoints.uploadAvatar,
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
      AppLogger.error('Failed to upload avatar', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to upload avatar', e, st);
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

  /// Delete account
  Future<void> deleteAccount() async {
    try {
      final response = await _dioClient.delete(ApiEndpoints.deleteAccount);

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success) {
        throw Exception(apiResponse.message);
      }
    } on DioException catch (e) {
      AppLogger.error('Failed to delete account', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to delete account', e, st);
      rethrow;
    }
  }

  /// Get notifications
  Future<List<Map<String, dynamic>>> getNotifications() async {
    try {
      final response = await _dioClient.get(ApiEndpoints.notifications);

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
      AppLogger.error('Failed to fetch notifications', e, e.stackTrace);
      throw _handleDioError(e);
    } catch (e, st) {
      AppLogger.error('Failed to fetch notifications', e, st);
      rethrow;
    }
  }

  /// Mark all notifications as read
  Future<void> markAllNotificationsRead() async {
    try {
      await _dioClient.put(ApiEndpoints.readAllNotifications);
    } on DioException catch (e) {
      AppLogger.error('Failed to mark notifications read', e, e.stackTrace);
    } catch (e, st) {
      AppLogger.error('Failed to mark notifications read', e, st);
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
