// ============================================================
// Default Tenant - Dharfar
// In production, this is overridden by API response
// ============================================================

import 'tenant_config.dart';

const defaultTenant = TenantConfig(
  tenantId: 'dharfar',
  slug: 'dharfar',
  branding: TenantBranding(
    appName: 'Food4Campus',
    tagline: 'Food ordering and restaurant operations, built for speed.',
    logoLight: 'assets/logo-light.svg',
    logoDark: 'assets/logo-dark.svg',
    favicon: 'assets/favicon.ico',
    icon: 'restaurant_menu',
  ),
  colors: TenantColors(
    primary: '#1645d8',
    primaryDark: '#101b4d',
    primaryLight: '#f4f6ff',
    secondary: '#101b4d',
    accent: '#ff8a3d',
    success: '#22c55e',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#1645d8',
    backgroundLight: '#f4f6ff',
    backgroundDark: '#101b4d',
    surfaceLight: '#ffffff',
    surfaceDark: '#18255e',
    textPrimary: '#101b4d',
    textSecondary: '#5b6485',
    borderLight: '#dce2f7',
    borderDark: '#2a397a',
  ),
  features: TenantFeatures(
    auth: AuthFeatures(
      otpLogin: true,
      biometricLogin: true,
      guestCheckout: true,
      socialLogin: false,
    ),
    customer: CustomerFeatures(
      liveTracking: true,
      reviews: true,
      loyalty: true,
      wallet: false,
      reorder: true,
      wishlist: false,
    ),
    kitchen: KitchenFeatures(
      kotPrinting: true,
      busyMode: true,
      allergyAlerts: true,
      dailyInsights: true,
      stockManagement: true,
    ),
    ordering: OrderingFeatures(
      dineIn: true,
      delivery: true,
      takeout: true,
      scheduling: false,
    ),
    payment: PaymentFeatures(upi: true, cards: true, wallets: true, cod: true),
  ),
  locale: TenantLocale(
    defaultCurrency: 'INR',
    currencySymbol: '₹',
    defaultLanguage: 'en',
    supportedLanguages: ['en', 'hi'],
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    countryCode: 'IN',
    phonePrefix: '+91',
  ),
  apiBaseUrl: 'https://api.dharfar.com/api/v1',
);
