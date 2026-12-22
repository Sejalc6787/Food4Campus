import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_endpoints.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/utils/logger.dart';
import '../../domain/models/tenant_config.dart';

/// Tenant Repository Provider
final tenantRepositoryProvider = Provider<TenantRepository>((ref) {
  final dioClient = ref.read(dioClientProvider);
  return TenantRepository(dioClient: dioClient);
});

/// Repository for tenant configuration operations
class TenantRepository {
  final DioClient _dioClient;

  TenantRepository({required DioClient dioClient}) : _dioClient = dioClient;

  /// Get tenant configuration from API
  Future<TenantConfig?> getTenantConfig(String tenantId) async {
    try {
      final response = await _dioClient.get(
        '${ApiEndpoints.tenant}/$tenantId',
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        AppLogger.warning('Tenant config not found, using defaults');
        return TenantConfig.defaultTenant;
      }

      return TenantConfig.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch tenant config', e, e.stackTrace);
      // Fall back to defaults on network error
      return TenantConfig.defaultTenant;
    } catch (e, st) {
      AppLogger.error('Failed to fetch tenant config', e, st);
      return TenantConfig.defaultTenant;
    }
  }

  /// Get tenant by subdomain (for web)
  Future<TenantConfig?> getTenantBySubdomain(String subdomain) async {
    try {
      final response = await _dioClient.get(
        '${ApiEndpoints.tenant}/by-subdomain/$subdomain',
      );

      final apiResponse = ApiResponse.fromJson(
        response.data as Map<String, dynamic>,
        null,
      );

      if (!apiResponse.success || apiResponse.data == null) {
        return TenantConfig.defaultTenant;
      }

      return TenantConfig.fromJson(apiResponse.data as Map<String, dynamic>);
    } on DioException catch (e) {
      AppLogger.error('Failed to fetch tenant by subdomain', e, e.stackTrace);
      return TenantConfig.defaultTenant;
    } catch (e, st) {
      AppLogger.error('Failed to fetch tenant by subdomain', e, st);
      return TenantConfig.defaultTenant;
    }
  }
}
