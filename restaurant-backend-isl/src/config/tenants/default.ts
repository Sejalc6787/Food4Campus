// ============================================================
// Default Tenant Configuration - Dharfar
// Clone this file and modify for each new white-label client.
// ============================================================

import type { TenantConfig } from '../whitelabel.types.js';

export const defaultTenant: TenantConfig = {
  tenantId: 'dharfar',
  slug: 'dharfar',

  branding: {
    appName: 'Food4Campus',
    tagline: 'Food ordering and restaurant operations, built for speed.',
    logo: {
      light: '/assets/logo-light.svg',
      dark: '/assets/logo-dark.svg',
      favicon: '/assets/favicon.ico',
    },
    icon: 'restaurant_menu',
  },

  colors: {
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
  },

  typography: {
    fontFamily: 'Plus Jakarta Sans',
    fontFamilySecondary: 'Noto Sans',
    fontWeights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
    borderRadius: {
      sm: '0.25rem',
      md: '0.5rem',
      lg: '1rem',
      xl: '1.5rem',
      full: '9999px',
    },
  },

  features: {
    auth: {
      otpLogin: true,
      biometricLogin: true,
      guestCheckout: true,
      socialLogin: false,
    },
    customer: {
      liveTracking: true,
      reviews: true,
      loyalty: true,
      wallet: false,
      reorder: true,
      wishlist: false,
    },
    kitchen: {
      kotPrinting: true,
      busyMode: true,
      allergyAlerts: true,
      dailyInsights: true,
      stockManagement: true,
    },
    admin: {
      geoFencing: true,
      promotionEngine: true,
      feedbackModeration: true,
      financialAnalytics: true,
      multiRestaurant: true,
      rbac: true,
    },
    ordering: {
      dineIn: true,
      delivery: true,
      takeout: true,
      scheduling: false,
    },
    payment: {
      upi: true,
      cards: true,
      wallets: true,
      cod: true,
    },
  },

  locale: {
    defaultCurrency: 'INR',
    currencySymbol: '₹',
    defaultLanguage: 'en',
    supportedLanguages: ['en', 'hi'],
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    countryCode: 'IN',
    phonePrefix: '+91',
  },

  apiBaseUrl: 'http://localhost:3001/api/v1',
  webBaseUrl: 'http://localhost:3000',
};
