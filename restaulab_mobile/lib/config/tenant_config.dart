// ============================================================
// White-Label Tenant Configuration Types — Flutter
// Mirrors the backend TenantConfig contract exactly
// ============================================================

class TenantBranding {
  final String appName;
  final String tagline;
  final String logoLight;
  final String logoDark;
  final String favicon;
  final String icon;

  const TenantBranding({
    required this.appName,
    required this.tagline,
    required this.logoLight,
    required this.logoDark,
    required this.favicon,
    required this.icon,
  });

  factory TenantBranding.fromJson(Map<String, dynamic> json) {
    final logo = json['logo'] as Map<String, dynamic>;
    return TenantBranding(
      appName: json['appName'] as String,
      tagline: json['tagline'] as String,
      logoLight: logo['light'] as String,
      logoDark: logo['dark'] as String,
      favicon: logo['favicon'] as String,
      icon: json['icon'] as String,
    );
  }
}

class TenantColors {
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
      primary: json['primary'] as String,
      primaryDark: json['primaryDark'] as String,
      primaryLight: json['primaryLight'] as String,
      secondary: json['secondary'] as String,
      accent: json['accent'] as String,
      success: json['success'] as String,
      danger: json['danger'] as String,
      warning: json['warning'] as String,
      info: json['info'] as String,
      backgroundLight: json['backgroundLight'] as String,
      backgroundDark: json['backgroundDark'] as String,
      surfaceLight: json['surfaceLight'] as String,
      surfaceDark: json['surfaceDark'] as String,
      textPrimary: json['textPrimary'] as String,
      textSecondary: json['textSecondary'] as String,
      borderLight: json['borderLight'] as String,
      borderDark: json['borderDark'] as String,
    );
  }
}

class TenantFeatures {
  final AuthFeatures auth;
  final CustomerFeatures customer;
  final KitchenFeatures kitchen;
  final OrderingFeatures ordering;
  final PaymentFeatures payment;

  const TenantFeatures({
    required this.auth,
    required this.customer,
    required this.kitchen,
    required this.ordering,
    required this.payment,
  });

  factory TenantFeatures.fromJson(Map<String, dynamic> json) {
    return TenantFeatures(
      auth: AuthFeatures.fromJson(json['auth'] as Map<String, dynamic>),
      customer: CustomerFeatures.fromJson(json['customer'] as Map<String, dynamic>),
      kitchen: KitchenFeatures.fromJson(json['kitchen'] as Map<String, dynamic>),
      ordering: OrderingFeatures.fromJson(json['ordering'] as Map<String, dynamic>),
      payment: PaymentFeatures.fromJson(json['payment'] as Map<String, dynamic>),
    );
  }
}

class AuthFeatures {
  final bool otpLogin;
  final bool biometricLogin;
  final bool guestCheckout;
  final bool socialLogin;

  const AuthFeatures({
    required this.otpLogin,
    required this.biometricLogin,
    required this.guestCheckout,
    required this.socialLogin,
  });

  factory AuthFeatures.fromJson(Map<String, dynamic> json) {
    return AuthFeatures(
      otpLogin: json['otpLogin'] as bool,
      biometricLogin: json['biometricLogin'] as bool,
      guestCheckout: json['guestCheckout'] as bool,
      socialLogin: json['socialLogin'] as bool,
    );
  }
}

class CustomerFeatures {
  final bool liveTracking;
  final bool reviews;
  final bool loyalty;
  final bool wallet;
  final bool reorder;
  final bool wishlist;

  const CustomerFeatures({
    required this.liveTracking,
    required this.reviews,
    required this.loyalty,
    required this.wallet,
    required this.reorder,
    required this.wishlist,
  });

  factory CustomerFeatures.fromJson(Map<String, dynamic> json) {
    return CustomerFeatures(
      liveTracking: json['liveTracking'] as bool,
      reviews: json['reviews'] as bool,
      loyalty: json['loyalty'] as bool,
      wallet: json['wallet'] as bool,
      reorder: json['reorder'] as bool,
      wishlist: json['wishlist'] as bool,
    );
  }
}

class KitchenFeatures {
  final bool kotPrinting;
  final bool busyMode;
  final bool allergyAlerts;
  final bool dailyInsights;
  final bool stockManagement;

  const KitchenFeatures({
    required this.kotPrinting,
    required this.busyMode,
    required this.allergyAlerts,
    required this.dailyInsights,
    required this.stockManagement,
  });

  factory KitchenFeatures.fromJson(Map<String, dynamic> json) {
    return KitchenFeatures(
      kotPrinting: json['kotPrinting'] as bool,
      busyMode: json['busyMode'] as bool,
      allergyAlerts: json['allergyAlerts'] as bool,
      dailyInsights: json['dailyInsights'] as bool,
      stockManagement: json['stockManagement'] as bool,
    );
  }
}

class OrderingFeatures {
  final bool dineIn;
  final bool delivery;
  final bool takeout;
  final bool scheduling;

  const OrderingFeatures({
    required this.dineIn,
    required this.delivery,
    required this.takeout,
    required this.scheduling,
  });

  factory OrderingFeatures.fromJson(Map<String, dynamic> json) {
    return OrderingFeatures(
      dineIn: json['dineIn'] as bool,
      delivery: json['delivery'] as bool,
      takeout: json['takeout'] as bool,
      scheduling: json['scheduling'] as bool,
    );
  }
}

class PaymentFeatures {
  final bool upi;
  final bool cards;
  final bool wallets;
  final bool cod;

  const PaymentFeatures({
    required this.upi,
    required this.cards,
    required this.wallets,
    required this.cod,
  });

  factory PaymentFeatures.fromJson(Map<String, dynamic> json) {
    return PaymentFeatures(
      upi: json['upi'] as bool,
      cards: json['cards'] as bool,
      wallets: json['wallets'] as bool,
      cod: json['cod'] as bool,
    );
  }
}

class TenantLocale {
  final String defaultCurrency;
  final String currencySymbol;
  final String defaultLanguage;
  final List<String> supportedLanguages;
  final String dateFormat;
  final String timeFormat;
  final String countryCode;
  final String phonePrefix;

  const TenantLocale({
    required this.defaultCurrency,
    required this.currencySymbol,
    required this.defaultLanguage,
    required this.supportedLanguages,
    required this.dateFormat,
    required this.timeFormat,
    required this.countryCode,
    required this.phonePrefix,
  });

  factory TenantLocale.fromJson(Map<String, dynamic> json) {
    return TenantLocale(
      defaultCurrency: json['defaultCurrency'] as String,
      currencySymbol: json['currencySymbol'] as String,
      defaultLanguage: json['defaultLanguage'] as String,
      supportedLanguages: List<String>.from(json['supportedLanguages'] as List),
      dateFormat: json['dateFormat'] as String,
      timeFormat: json['timeFormat'] as String,
      countryCode: json['countryCode'] as String,
      phonePrefix: json['phonePrefix'] as String,
    );
  }
}

class TenantConfig {
  final String tenantId;
  final String slug;
  final TenantBranding branding;
  final TenantColors colors;
  final TenantFeatures features;
  final TenantLocale locale;
  final String apiBaseUrl;

  const TenantConfig({
    required this.tenantId,
    required this.slug,
    required this.branding,
    required this.colors,
    required this.features,
    required this.locale,
    required this.apiBaseUrl,
  });

  factory TenantConfig.fromJson(Map<String, dynamic> json) {
    return TenantConfig(
      tenantId: json['tenantId'] as String,
      slug: json['slug'] as String,
      branding: TenantBranding.fromJson(json['branding'] as Map<String, dynamic>),
      colors: TenantColors.fromJson(json['colors'] as Map<String, dynamic>),
      features: TenantFeatures.fromJson(json['features'] as Map<String, dynamic>),
      locale: TenantLocale.fromJson(json['locale'] as Map<String, dynamic>),
      apiBaseUrl: json['apiBaseUrl'] as String,
    );
  }
}
