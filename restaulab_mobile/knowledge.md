# Customer Mobile App — Knowledge Base

## Overview

Flutter mobile app for the **Restaulab** white-label restaurant platform.
Serves the **Customer** persona — restaurant discovery, menu browsing, cart & checkout, live order tracking, reviews, and loyalty.

The entire UI is driven by `TenantConfig` fetched from the backend (with a hardcoded fallback), so a single codebase produces differently branded builds.

| Stack          | Version  |
| -------------- | -------- |
| Flutter        | 3.x      |
| Dart SDK       | ≥ 3.9.2  |
| Material 3     | ✅        |
| Platforms       | Android, iOS |

---

## Folder Structure

```
restaulab_mobile/
├── lib/
│   ├── main.dart                       # App entry — TenantProvider + MaterialApp
│   └── config/
│       ├── tenant_config.dart          # All config model classes + fromJson()
│       ├── default_tenant.dart         # Default "Elato" hardcoded config
│       ├── app_theme.dart              # buildAppTheme() — TenantConfig → ThemeData
│       └── tenant_provider.dart        # InheritedWidget for tree-wide access
├── android/                            # Android platform files
├── ios/                                # iOS platform files
├── test/
│   └── widget_test.dart
├── pubspec.yaml
└── analysis_options.yaml
```

---

## White-Label Architecture

### Config Model — `TenantConfig`

Defined in `lib/config/tenant_config.dart`. Mirrors the backend `TenantConfig` type exactly.

| Class              | Fields                                                       |
| ------------------ | ------------------------------------------------------------ |
| `TenantConfig`     | tenantId, slug, branding, colors, features, locale, apiBaseUrl |
| `TenantBranding`   | appName, tagline, logoLight, logoDark, favicon, icon          |
| `TenantColors`     | 17 semantic hex-color strings (primary → borderDark)          |
| `TenantFeatures`   | auth, customer, kitchen, ordering, payment (sub-classes)      |
| `TenantLocale`     | currency, language, date/time format, phone prefix            |
| `AuthFeatures`     | otpLogin, biometricLogin, guestCheckout, socialLogin          |
| `CustomerFeatures` | liveTracking, reviews, loyalty, wallet, reorder, wishlist     |
| `KitchenFeatures`  | kotPrinting, busyMode, allergyAlerts, dailyInsights, stockManagement |
| `OrderingFeatures` | dineIn, delivery, takeout, scheduling                        |
| `PaymentFeatures`  | upi, cards, wallets, cod                                     |

Every class has a `fromJson()` factory so the config can be fetched from `GET /api/v1/tenant/config`.

### Default Tenant

`lib/config/default_tenant.dart` — hardcoded "Elato" config used as fallback.
Uses `const` constructor for compile-time optimisation.

### Theme Generation — `buildAppTheme()`

`lib/config/app_theme.dart` converts a `TenantConfig` into a full Material 3 `ThemeData`:

- **`hexToColor()`** — parses hex string → `Color`
- **`buildAppTheme(tenant, brightness)`** — generates:
  - `ColorScheme` from tenant colors
  - `AppBarTheme` — flat, branded
  - `ElevatedButtonTheme` — primary color, rounded
  - `OutlinedButtonTheme` — border color from tenant
  - `InputDecorationTheme` — filled, rounded, branded focus color
  - `CardTheme` — rounded, elevated
  - `BottomNavigationBarTheme` — branded selection
  - `ChipThemeData` — primary tint
  - `TextTheme` — Plus Jakarta Sans family

Both **light** and **dark** themes are generated:

```dart
theme: buildAppTheme(tenant, brightness: Brightness.light),
darkTheme: buildAppTheme(tenant, brightness: Brightness.dark),
themeMode: ThemeMode.system,
```

### Tenant Provider — `InheritedWidget`

`lib/config/tenant_provider.dart` makes `TenantConfig` available anywhere:

```dart
// Access in any widget:
final tenant = TenantProvider.of(context);
Text(tenant.branding.appName);   // "Elato"
tenant.features.ordering.delivery  // true
```

Falls back to `defaultTenant` if no provider is found in the tree.

---

## Screen Mapping (from HTML mockups)

### Customer App Screens

| Screen                              | Route (planned)          | Key Features                                      |
| ----------------------------------- | ------------------------ | ------------------------------------------------- |
| Customer Login & OTP                | `/login`                 | Phone input, OTP verification, skip option         |
| Home — Restaurant Discovery (×7)    | `/home`                  | Search, categories, featured, nearby, filters      |
| Restaurant Menu & Customisation     | `/restaurant/[id]/menu`  | Menu grid, add-ons modal, portion sizes            |
| Cart & Secure Checkout (×5)         | `/cart`, `/checkout`     | Item list, address, payment method, coupon, tip    |
| Live Order Tracking                 | `/orders/[id]/track`     | Step progress, map, ETA, driver info               |

### Feature Flag Usage

```dart
if (tenant.features.ordering.delivery) showDeliveryOption();
if (tenant.features.customer.liveTracking) showTrackingMap();
if (tenant.features.customer.reviews) showReviewSection();
if (tenant.features.customer.loyalty) showLoyaltyBanner();
if (tenant.features.auth.otpLogin) showOtpFlow();
if (tenant.features.payment.upi) showUpiOption();
```

---

## How It Initialises

```
main() → RestaulabApp (StatelessWidget)
  └─ TenantProvider(tenant: defaultTenant)
       └─ MaterialApp
            ├─ title: tenant.branding.appName
            ├─ theme: buildAppTheme(tenant, light)
            ├─ darkTheme: buildAppTheme(tenant, dark)
            └─ home: HomePage()
```

In production, replace `defaultTenant` with an API fetch:

```dart
Future<TenantConfig> fetchTenantConfig() async {
  final res = await http.get(Uri.parse('$apiBaseUrl/tenant/config'),
    headers: {'x-tenant-id': tenantSlug});
  return TenantConfig.fromJson(jsonDecode(res.body)['data']);
}
```

---

## Extending the Mobile App

### Add a new screen

1. Create `lib/screens/<screen_name>.dart`
2. Access tenant via `TenantProvider.of(context)`
3. Use `Theme.of(context)` for all styling — it's already branded
4. Gate features: `if (tenant.features.customer.loyalty) ...`

### Add a new color token

1. Add field to `TenantColors` in `tenant_config.dart`
2. Add `fromJson()` mapping
3. Set default in `default_tenant.dart`
4. Use in `app_theme.dart` where needed
5. Mirror in backend `whitelabel.types.ts` and web `types.ts`

### Add a new feature flag

1. Add bool to the relevant Features class (e.g., `CustomerFeatures`)
2. Update `fromJson()`
3. Set default in `default_tenant.dart`
4. Use conditionally in widgets

### Add a new dependency

```bash
flutter pub add <package_name>
```

### Folder structure for scaling

```
lib/
├── config/          # White-label (existing)
├── screens/         # Full-page screens
├── widgets/         # Reusable UI components
├── services/        # API clients, local storage
├── models/          # Data models (Order, MenuItem, etc.)
├── providers/       # State management (ChangeNotifier, Riverpod, etc.)
├── utils/           # Helpers, formatters, validators
└── routes/          # GoRouter or Navigator 2.0 config
```

---

## API Communication

The mobile app communicates with the backend via REST:

```
Base URL: tenant.apiBaseUrl   (default: http://10.0.2.2:3001/api/v1)
```

> `10.0.2.2` is the Android emulator alias for the host machine's `localhost`.
> For iOS simulator, use `localhost` directly.

All requests should include the `x-tenant-id` header:

```dart
final headers = {
  'Content-Type': 'application/json',
  'x-tenant-id': tenant.tenantId,
};
```

---

## Scripts

```bash
flutter run                     # Run on connected device/emulator
flutter run --release           # Release mode
flutter build apk               # Build Android APK
flutter build ios                # Build iOS
flutter test                     # Run tests
flutter analyze                  # Static analysis
```

---

## Design Principles

- **White-label first** — every color, font, feature comes from TenantConfig
- **Material 3** — use `Theme.of(context)` everywhere, never hardcode colors
- **Const constructors** — use `const` wherever possible for performance
- **Feature-flag driven** — show/hide UI sections via tenant feature booleans
- **Offline-ready architecture** — design services to cache data locally
- **Platform-adaptive** — single codebase, platform-specific feel via Material/Cupertino
