import 'package:equatable/equatable.dart';

import '../../../../core/network/api_endpoints.dart';

/// Restaurant Color scheme configuration
class TenantColors extends Equatable {
  final String primary;
  final String primaryDark;
  final String primaryLight;
  final String secondary;
  final String accent;
  final String success;
  final String danger;
  final String warning;
  final String info;
  final String backgroundLight;
  final String backgroundDark;
  final String surfaceLight;
  final String surfaceDark;
  final String textPrimary;
  final String textSecondary;
  final String borderLight;
  final String borderDark;

  const TenantColors({
    required this.primary,
    required this.primaryDark,
    required this.primaryLight,
    required this.secondary,
    required this.accent,
    required this.success,
    required this.danger,
    required this.warning,
    required this.info,
    required this.backgroundLight,
    required this.backgroundDark,
    required this.surfaceLight,
    required this.surfaceDark,
    required this.textPrimary,
    required this.textSecondary,
    required this.borderLight,
    required this.borderDark,
  });

  factory TenantColors.fromJson(Map<String, dynamic> json) {
    return TenantColors(
      primary: json['primary'] as String? ?? '#EE8C2B',
      primaryDark: json['primaryDark'] as String? ?? '#D97A1F',
      primaryLight: json['primaryLight'] as String? ?? '#FFF5EB',
      secondary: json['secondary'] as String? ?? '#221910',
      accent: json['accent'] as String? ?? '#E67E22',
      success: json['success'] as String? ?? '#22C55E',
      danger: json['danger'] as String? ?? '#EF4444',
      warning: json['warning'] as String? ?? '#F59E0B',
      info: json['info'] as String? ?? '#2563EB',
      backgroundLight: json['backgroundLight'] as String? ?? '#F8F7F6',
      backgroundDark: json['backgroundDark'] as String? ?? '#0F0D0C',
      surfaceLight: json['surfaceLight'] as String? ?? '#FFFFFF',
      surfaceDark: json['surfaceDark'] as String? ?? '#1A1614',
      textPrimary: json['textPrimary'] as String? ?? '#181411',
      textSecondary: json['textSecondary'] as String? ?? '#897561',
      borderLight: json['borderLight'] as String? ?? '#E6E0DB',
      borderDark: json['borderDark'] as String? ?? '#2A2520',
    );
  }

  Map<String, dynamic> toJson() => {
    'primary': primary,
    'primaryDark': primaryDark,
    'primaryLight': primaryLight,
    'secondary': secondary,
    'accent': accent,
    'success': success,
    'danger': danger,
    'warning': warning,
    'info': info,
    'backgroundLight': backgroundLight,
    'backgroundDark': backgroundDark,
    'surfaceLight': surfaceLight,
    'surfaceDark': surfaceDark,
    'textPrimary': textPrimary,
    'textSecondary': textSecondary,
    'borderLight': borderLight,
    'borderDark': borderDark,
  };

  /// Default colors (Food4Campus brand palette)
  static const TenantColors defaultColors = TenantColors(
    primary: '#1645D8',
    primaryDark: '#101B4D',
    primaryLight: '#F4F6FF',
    secondary: '#101B4D',
    accent: '#FF8A3D',
    success: '#22C55E',
    danger: '#EF4444',
    warning: '#F59E0B',
    info: '#1645D8',
    backgroundLight: '#F4F6FF',
    backgroundDark: '#101B4D',
    surfaceLight: '#FFFFFF',
    surfaceDark: '#18255E',
    textPrimary: '#101B4D',
    textSecondary: '#5B6485',
    borderLight: '#DCE2F7',
    borderDark: '#2A397A',
  );

  @override
  List<Object?> get props => [
    primary,
    primaryDark,
    primaryLight,
    secondary,
    accent,
    success,
    danger,
    warning,
    info,
    backgroundLight,
    backgroundDark,
    surfaceLight,
    surfaceDark,
    textPrimary,
    textSecondary,
    borderLight,
    borderDark,
  ];
}

/// Feature flags for tenant
class TenantFeatures extends Equatable {
  final bool enableDineIn;
  final bool enableDelivery;
  final bool enablePickup;
  final bool enableTableReservation;
  final bool enableSplitBill;
  final bool enableLoyaltyProgram;
  final bool enableCoupons;
  final bool enableItemCustomization;
  final bool enableMultipleAddresses;
  final bool enableRatingsReviews;
  final bool enableOrderTracking;
  final bool enablePushNotifications;
  final bool enableSocialLogin;
  final bool enableGuestCheckout;

  const TenantFeatures({
    this.enableDineIn = true,
    this.enableDelivery = true,
    this.enablePickup = true,
    this.enableTableReservation = false,
    this.enableSplitBill = false,
    this.enableLoyaltyProgram = false,
    this.enableCoupons = true,
    this.enableItemCustomization = true,
    this.enableMultipleAddresses = true,
    this.enableRatingsReviews = true,
    this.enableOrderTracking = true,
    this.enablePushNotifications = true,
    this.enableSocialLogin = false,
    this.enableGuestCheckout = false,
  });

  factory TenantFeatures.fromJson(Map<String, dynamic> json) {
    return TenantFeatures(
      enableDineIn: json['enableDineIn'] as bool? ?? true,
      enableDelivery: json['enableDelivery'] as bool? ?? true,
      enablePickup: json['enablePickup'] as bool? ?? true,
      enableTableReservation: json['enableTableReservation'] as bool? ?? false,
      enableSplitBill: json['enableSplitBill'] as bool? ?? false,
      enableLoyaltyProgram: json['enableLoyaltyProgram'] as bool? ?? false,
      enableCoupons: json['enableCoupons'] as bool? ?? true,
      enableItemCustomization: json['enableItemCustomization'] as bool? ?? true,
      enableMultipleAddresses: json['enableMultipleAddresses'] as bool? ?? true,
      enableRatingsReviews: json['enableRatingsReviews'] as bool? ?? true,
      enableOrderTracking: json['enableOrderTracking'] as bool? ?? true,
      enablePushNotifications: json['enablePushNotifications'] as bool? ?? true,
      enableSocialLogin: json['enableSocialLogin'] as bool? ?? false,
      enableGuestCheckout: json['enableGuestCheckout'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
    'enableDineIn': enableDineIn,
    'enableDelivery': enableDelivery,
    'enablePickup': enablePickup,
    'enableTableReservation': enableTableReservation,
    'enableSplitBill': enableSplitBill,
    'enableLoyaltyProgram': enableLoyaltyProgram,
    'enableCoupons': enableCoupons,
    'enableItemCustomization': enableItemCustomization,
    'enableMultipleAddresses': enableMultipleAddresses,
    'enableRatingsReviews': enableRatingsReviews,
    'enableOrderTracking': enableOrderTracking,
    'enablePushNotifications': enablePushNotifications,
    'enableSocialLogin': enableSocialLogin,
    'enableGuestCheckout': enableGuestCheckout,
  };

  static const TenantFeatures defaultFeatures = TenantFeatures();

  @override
  List<Object?> get props => [
    enableDineIn,
    enableDelivery,
    enablePickup,
    enableTableReservation,
    enableSplitBill,
    enableLoyaltyProgram,
    enableCoupons,
    enableItemCustomization,
    enableMultipleAddresses,
    enableRatingsReviews,
    enableOrderTracking,
    enablePushNotifications,
    enableSocialLogin,
    enableGuestCheckout,
  ];
}

/// Tenant Business Info
class TenantBusinessInfo extends Equatable {
  final String phone;
  final String email;
  final String address;
  final String currency;
  final String currencySymbol;
  final String timezone;
  final String locale;

  const TenantBusinessInfo({
    required this.phone,
    required this.email,
    required this.address,
    this.currency = 'INR',
    this.currencySymbol = '₹',
    this.timezone = 'Asia/Kolkata',
    this.locale = 'en_IN',
  });

  factory TenantBusinessInfo.fromJson(Map<String, dynamic> json) {
    return TenantBusinessInfo(
      phone: json['phone'] as String? ?? '',
      email: json['email'] as String? ?? '',
      address: json['address'] as String? ?? '',
      currency: json['currency'] as String? ?? 'INR',
      currencySymbol: json['currencySymbol'] as String? ?? '₹',
      timezone: json['timezone'] as String? ?? 'Asia/Kolkata',
      locale: json['locale'] as String? ?? 'en_IN',
    );
  }

  Map<String, dynamic> toJson() => {
    'phone': phone,
    'email': email,
    'address': address,
    'currency': currency,
    'currencySymbol': currencySymbol,
    'timezone': timezone,
    'locale': locale,
  };

  @override
  List<Object?> get props => [
    phone,
    email,
    address,
    currency,
    currencySymbol,
    timezone,
    locale,
  ];
}

/// Complete Tenant Configuration
class TenantConfig extends Equatable {
  final String id;
  final String name;
  final String tagline;
  final String logoUrl;
  final String? bannerUrl;
  final String? faviconUrl;
  final TenantColors colors;
  final TenantFeatures features;
  final TenantBusinessInfo businessInfo;
  final String apiBaseUrl;

  const TenantConfig({
    required this.id,
    required this.name,
    required this.tagline,
    required this.logoUrl,
    this.bannerUrl,
    this.faviconUrl,
    required this.colors,
    required this.features,
    required this.businessInfo,
    required this.apiBaseUrl,
  });

  factory TenantConfig.fromJson(Map<String, dynamic> json) {
    return TenantConfig(
      id: json['id'] as String,
      name: json['name'] as String,
      tagline: json['tagline'] as String? ?? '',
      logoUrl: json['logoUrl'] as String? ?? '',
      bannerUrl: json['bannerUrl'] as String?,
      faviconUrl: json['faviconUrl'] as String?,
      colors: json['colors'] != null
          ? TenantColors.fromJson(json['colors'] as Map<String, dynamic>)
          : TenantColors.defaultColors,
      features: json['features'] != null
          ? TenantFeatures.fromJson(json['features'] as Map<String, dynamic>)
          : TenantFeatures.defaultFeatures,
      businessInfo: json['businessInfo'] != null
          ? TenantBusinessInfo.fromJson(
              json['businessInfo'] as Map<String, dynamic>,
            )
          : const TenantBusinessInfo(phone: '', email: '', address: ''),
      apiBaseUrl: json['apiBaseUrl'] as String? ?? ApiEndpoints.baseUrl,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'tagline': tagline,
    'logoUrl': logoUrl,
    'bannerUrl': bannerUrl,
    'faviconUrl': faviconUrl,
    'colors': colors.toJson(),
    'features': features.toJson(),
    'businessInfo': businessInfo.toJson(),
    'apiBaseUrl': apiBaseUrl,
  };

  /// Default tenant configuration
  static const TenantConfig defaultTenant = TenantConfig(
    id: 'dharfar',
    name: 'Food4Campus',
    tagline: "Cravings? Let's get you fed.",
    logoUrl: '',
    colors: TenantColors.defaultColors,
    features: TenantFeatures.defaultFeatures,
    businessInfo: TenantBusinessInfo(
      phone: '+91 1234567890',
      email: 'support@dharfar.com',
      address: 'Service Area, India',
    ),
    apiBaseUrl: ApiEndpoints.baseUrl,
  );

  @override
  List<Object?> get props => [
    id,
    name,
    tagline,
    logoUrl,
    bannerUrl,
    faviconUrl,
    colors,
    features,
    businessInfo,
    apiBaseUrl,
  ];
}
