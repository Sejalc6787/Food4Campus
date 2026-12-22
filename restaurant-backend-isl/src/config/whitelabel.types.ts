// ============================================================
// White-Label Tenant Configuration Types
// Shared contract between backend, web, and mobile
// ============================================================

export interface TenantBranding {
  appName: string;
  tagline: string;
  logo: {
    light: string;   // URL or asset path
    dark: string;
    favicon: string;
  };
  icon: string;        // Material icon name (e.g., 'restaurant_menu')
}

export interface TenantColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  secondary: string;
  accent: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  backgroundLight: string;
  backgroundDark: string;
  surfaceLight: string;
  surfaceDark: string;
  textPrimary: string;
  textSecondary: string;
  borderLight: string;
  borderDark: string;
}

export interface TenantTypography {
  fontFamily: string;
  fontFamilySecondary: string;
  fontWeights: {
    regular: number;
    medium: number;
    semibold: number;
    bold: number;
    extrabold: number;
  };
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    full: string;
  };
}

export interface TenantFeatures {
  auth: {
    otpLogin: boolean;
    biometricLogin: boolean;
    guestCheckout: boolean;
    socialLogin: boolean;
  };
  customer: {
    liveTracking: boolean;
    reviews: boolean;
    loyalty: boolean;
    wallet: boolean;
    reorder: boolean;
    wishlist: boolean;
  };
  kitchen: {
    kotPrinting: boolean;
    busyMode: boolean;
    allergyAlerts: boolean;
    dailyInsights: boolean;
    stockManagement: boolean;
  };
  admin: {
    geoFencing: boolean;
    promotionEngine: boolean;
    feedbackModeration: boolean;
    financialAnalytics: boolean;
    multiRestaurant: boolean;
    rbac: boolean;
  };
  ordering: {
    dineIn: boolean;
    delivery: boolean;
    takeout: boolean;
    scheduling: boolean;
  };
  payment: {
    upi: boolean;
    cards: boolean;
    wallets: boolean;
    cod: boolean;
  };
}

export interface TenantLocale {
  defaultCurrency: string;
  currencySymbol: string;
  defaultLanguage: string;
  supportedLanguages: string[];
  dateFormat: string;
  timeFormat: string;
  countryCode: string;
  phonePrefix: string;
}

export interface TenantConfig {
  tenantId: string;
  slug: string;
  branding: TenantBranding;
  colors: TenantColors;
  typography: TenantTypography;
  features: TenantFeatures;
  locale: TenantLocale;
  apiBaseUrl: string;
  webBaseUrl: string;
}
