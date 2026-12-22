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
    primary: '#2563eb',
    primaryDark: '#1d4ed8',
    primaryLight: '#60a5fa',
    secondary: '#111827',
    accent: '#10b981',
    success: '#22c55e',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#2563eb',
    backgroundLight: '#f8fafc',
    backgroundDark: '#0f172a',
    surfaceLight: '#ffffff',
    surfaceDark: '#111827',
    textPrimary: '#111827',
    textSecondary: '#64748b',
    borderLight: '#e2e8f0',
    borderDark: '#334155',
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
