import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/models/tenant_config.dart';
import '../../data/repositories/tenant_repository.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/storage/local_storage.dart';
import '../../../../core/utils/logger.dart';

/// Tenant Config State Provider
/// Loads and caches tenant configuration
final tenantConfigProvider = FutureProvider<TenantConfig>((ref) async {
  final repository = ref.read(tenantRepositoryProvider);
  final localStorage = ref.read(localStorageServiceProvider);
  final dioClient = ref.read(dioClientProvider);

  try {
    // Check for saved tenant ID
    final savedTenantId = await localStorage.getTenantId();

    if (savedTenantId != null) {
      // Try to load from API
      final tenant = await repository.getTenantConfig(savedTenantId);
      if (tenant != null) {
        AppLogger.info('Loaded tenant config: ${tenant.name}');
        // Keep API client aligned with the tenant backend config.
        dioClient.setBaseUrl(tenant.apiBaseUrl);
        dioClient.setTenantId(tenant.id);
        return tenant;
      }
    }

    // Fall back to default tenant
    AppLogger.info('Using default tenant config');
    final defaultTenant = TenantConfig.defaultTenant;
    dioClient.setBaseUrl(defaultTenant.apiBaseUrl);
    dioClient.setTenantId(defaultTenant.id);
    return defaultTenant;
  } catch (e, st) {
    AppLogger.error('Failed to load tenant config', e, st);
    return TenantConfig.defaultTenant;
  }
});

/// Convenience provider for tenant colors
final tenantColorsProvider = Provider<TenantColors>((ref) {
  final tenantAsync = ref.watch(tenantConfigProvider);
  return tenantAsync.valueOrNull?.colors ?? TenantColors.defaultColors;
});

/// Convenience provider for tenant features
final tenantFeaturesProvider = Provider<TenantFeatures>((ref) {
  final tenantAsync = ref.watch(tenantConfigProvider);
  return tenantAsync.valueOrNull?.features ?? TenantFeatures.defaultFeatures;
});

/// Convenience provider for checking if a feature is enabled
final isFeatureEnabledProvider = Provider.family<bool, String>((
  ref,
  featureName,
) {
  final features = ref.watch(tenantFeaturesProvider);

  switch (featureName) {
    case 'dineIn':
      return features.enableDineIn;
    case 'delivery':
      return features.enableDelivery;
    case 'pickup':
      return features.enablePickup;
    case 'tableReservation':
      return features.enableTableReservation;
    case 'splitBill':
      return features.enableSplitBill;
    case 'loyaltyProgram':
      return features.enableLoyaltyProgram;
    case 'coupons':
      return features.enableCoupons;
    case 'itemCustomization':
      return features.enableItemCustomization;
    case 'multipleAddresses':
      return features.enableMultipleAddresses;
    case 'ratingsReviews':
      return features.enableRatingsReviews;
    case 'orderTracking':
      return features.enableOrderTracking;
    case 'pushNotifications':
      return features.enablePushNotifications;
    case 'socialLogin':
      return features.enableSocialLogin;
    case 'guestCheckout':
      return features.enableGuestCheckout;
    default:
      return false;
  }
});
