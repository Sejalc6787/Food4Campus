// ============================================================
// Default Tenant Config - Dharfar
// ============================================================

import type { TenantConfig } from "./types";

export const defaultTenant: TenantConfig = {
  tenantId: "dharfar",
  slug: "dharfar",

  branding: {
    appName: "Food4Campus",
    tagline: "Campus food ordering and restaurant operations, built for speed.",
    logo: {
      light: "/branding/food4campus-admin-logo.png",
      dark: "/branding/food4campus-admin-logo.png",
      favicon: "/favicon.ico",
    },
    icon: "restaurant_menu",
  },

  colors: {
    primary: "#1645d8",
    primaryDark: "#101b4d",
    primaryLight: "#3b66f0",
    secondary: "#101b4d",
    accent: "#ff8a3d",
    success: "#22c55e",
    danger: "#ef4444",
    warning: "#f59e0b",
    info: "#1645d8",
    backgroundLight: "#f4f6ff",
    backgroundDark: "#101b4d",
    surfaceLight: "#ffffff",
    surfaceDark: "#18255e",
    textPrimary: "#101b4d",
    textSecondary: "#5b6485",
    borderLight: "#dce2f7",
    borderDark: "#2a397a",
  },

  typography: {
    fontFamily: "Plus Jakarta Sans",
    fontFamilySecondary: "Noto Sans",
    fontWeights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
    borderRadius: {
      sm: "0.25rem",
      md: "0.5rem",
      lg: "1rem",
      xl: "1.5rem",
      full: "9999px",
    },
  },

  features: {
    auth: { otpLogin: true, biometricLogin: true, guestCheckout: true, socialLogin: false },
    customer: { liveTracking: true, reviews: true, loyalty: true, wallet: false, reorder: true, wishlist: false },
    kitchen: { kotPrinting: true, busyMode: true, allergyAlerts: true, dailyInsights: true, stockManagement: true },
    admin: { geoFencing: true, promotionEngine: true, feedbackModeration: true, financialAnalytics: true, multiRestaurant: true, rbac: true },
    ordering: { dineIn: true, delivery: true, takeout: true, scheduling: false },
    payment: { upi: true, cards: true, wallets: true, cod: true },
  },

  locale: {
    defaultCurrency: "INR",
    currencySymbol: "₹",
    defaultLanguage: "en",
    supportedLanguages: ["en", "hi"],
    dateFormat: "DD/MM/YYYY",
    timeFormat: "hh:mm A",
    countryCode: "IN",
    phonePrefix: "+91",
  },

  apiBaseUrl: "https://api.dharfar.com/api/v1",
  webBaseUrl: "https://restaurant.dharfar.com",
};
