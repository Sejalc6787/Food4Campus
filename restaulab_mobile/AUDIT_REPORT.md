# Flutter Mobile App — Comprehensive Audit Report

**Date**: June 2025  
**Scope**: `restaulab_mobile/lib/` — All 10 feature modules + core infrastructure  
**Type**: READ-ONLY audit (no code modifications)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Tech Stack & Architecture Overview](#2-tech-stack--architecture-overview)
3. [Core Infrastructure Audit](#3-core-infrastructure-audit)
4. [Feature Module Audits](#4-feature-module-audits)
   - [4.1 Auth](#41-auth)
   - [4.2 Onboarding](#42-onboarding)
   - [4.3 Tenant](#43-tenant)
   - [4.4 Home](#44-home)
   - [4.5 Restaurant](#45-restaurant)
   - [4.6 Cart](#46-cart)
   - [4.7 Orders](#47-orders)
   - [4.8 Profile](#48-profile)
   - [4.9 Reviews](#49-reviews)
   - [4.10 Favorites](#410-favorites)
5. [Cross-Cutting Issues](#5-cross-cutting-issues)
6. [Missing Features & Integrations](#6-missing-features--integrations)
7. [Issue Summary Table](#7-issue-summary-table)
8. [Priority Recommendations](#8-priority-recommendations)

---

## 1. Executive Summary

The Flutter mobile app follows a **feature-based architecture** with clear separation into `data/` (models, repositories) and `presentation/` (providers, screens, widgets) layers. Most feature modules have **real Dio-based API integration** in their repositories. However, several screens **bypass their repositories**, using hardcoded mock data or `Future.delayed` stubs instead. Navigation has multiple dead-end TODOs, and several core services (location, permissions, push notifications, deep links) are **stub implementations** with no real platform integration.

### Scorecard

| Category | Status |
|---|---|
| **API Integration (Repositories)** | ✅ 9/10 modules have real API repos |
| **API Integration (Screens wiring)** | ⚠️ ~6 screens bypass their repos with mocks |
| **Navigation (go_router)** | ⚠️ ~8 dead-end TODO taps, 1 route mismatch, 1 placeholder route |
| **Riverpod Provider Chains** | ✅ Generally well-structured; 2 key gaps |
| **Core Services** | ❌ 4/6 services are stubs (location, notifications, deep links, permissions) |
| **ScreenUtil Usage** | ✅ Consistent across all screens |

---

## 2. Tech Stack & Architecture Overview

| Dependency | Version |
|---|---|
| Flutter SDK | ^3.9.2 |
| flutter_riverpod | ^2.6.1 |
| go_router | ^14.6.2 |
| dio | ^5.7.0 |
| flutter_screenutil | ^5.9.3 (design: 375×812) |
| flutter_secure_storage | ^9.2.4 |
| shared_preferences | ^2.5.3 |
| hive / hive_flutter | ^4.0.0 / ^1.1.0 |
| cached_network_image | ^3.4.1 |
| connectivity_plus | ^6.1.4 |

**Architecture**: Feature-based modules (`auth`, `onboarding`, `tenant`, `home`, `restaurant`, `cart`, `orders`, `profile`, `reviews`, `favorites`), each with:
- `data/models/` — Dart model classes with `fromJson`/`toJson`
- `data/repositories/` — Dio-based API repositories
- `presentation/providers/` — Riverpod `StateNotifier`/`FutureProvider` providers
- `presentation/screens/` — ConsumerStatefulWidget screens
- `presentation/widgets/` — Reusable UI components

**DI**: `service_locator.dart` initializes Hive, SharedPreferences, FlutterSecureStorage, and DioClient, exposed via Riverpod providers.

**Networking**: `DioClient` with `_AuthInterceptor` (auto-injects Bearer token, handles 401 refresh) and `_ErrorInterceptor`. Base URL: `http://localhost:3000/api/v1`.

**Routing**: `go_router` with `ShellRoute` for bottom navigation (Home, Search, Orders, Profile). Auth redirect logic on `refreshListenable`.

---

## 3. Core Infrastructure Audit

### 3.1 DioClient (`lib/core/network/dio_client.dart`)
- ✅ Auth interceptor injects token on every request
- ✅ 401 handling: queues requests, refreshes token, retries
- ✅ Error interceptor with user-friendly messages
- ✅ Multi-tenant header support (`x-tenant-id`)
- ℹ️ Base URL is `http://localhost:3000/api/v1` — needs environment config for production

### 3.2 API Endpoints (`lib/core/network/api_endpoints.dart`)
- ✅ Complete — covers auth, users, addresses, restaurants, cart, checkout, orders, favorites, coupons, notifications, payments, reviews, tenant, geo, upload

### 3.3 Router (`lib/core/router/app_router.dart` — 571 lines)
- ✅ Auth redirect logic works (checks `authProvider`, redirects unauthenticated users)
- ✅ ShellRoute with `BottomNavigationBar` for 4 tabs
- ⚠️ **`menuItem` route (line ~239) uses `_PlaceholderScreen`** — not a real screen
- ⚠️ `_MainShell` bottom nav does NOT use screenutil extensions for sizing/spacing
- ℹ️ Route for favorites exists (`/favorites`) and points to `FavoritesScreen`

### 3.4 Service Locator (`lib/core/di/service_locator.dart`)
- ✅ Properly initializes Hive, SharedPreferences, FlutterSecureStorage, DioClient
- ✅ Exposes `dioClientProvider`, `secureStorageProvider`, `localStorageProvider`

### 3.5 Core Services

| Service | File | Status | Issue |
|---|---|---|---|
| **ConnectivityService** | `core/services/connectivity_service.dart` | ✅ Real | Uses `connectivity_plus`, streams connectivity changes |
| **LocationService** | `core/services/location_service.dart` | ❌ Stub | `getCurrentLocation()` returns hardcoded New Delhi coords. `reverseGeocode()` returns "Mock Address". `searchPlaces()` returns 2 hardcoded results. Hand-rolled math functions instead of `dart:math`. Missing `geolocator` and `geocoding` packages. |
| **NotificationService** | `core/services/notification_service.dart` | ❌ Stub | Every method is a TODO. `getToken()` returns `'mock_fcm_token_...'`. No Firebase Messaging integration. No `flutter_local_notifications`. |
| **DeepLinkService** | `core/services/deep_link_service.dart` | ❌ Stub | `initialize()` is a TODO. URL parsing logic exists but no `uni_links`/`app_links` package integration. |
| **PermissionService** | `core/services/permission_service.dart` | ❌ Stub | All methods return `true` (mock). No `permission_handler` package. |
| **ApiServices** | `core/services/api_services.dart` | ⚠️ Unused | 543-line file with `BaseApiService` + module-specific service classes. These **duplicate** the feature repositories and appear **unused** — actual screens use per-feature repositories, not these centralized services. |

### 3.6 Core Widgets
- **`common_widgets.dart`** (382 lines): `AppButton`, `AppTextField`, `AppCard`, `AppEmptyState`, `AppShimmer` — all use screenutil ✅
- **`shared_widgets.dart`** (578 lines): `StatusStepper`, `RatingStars`, `PriceDisplay`, `QuantitySelector` — all use screenutil ✅
- **`map_widgets.dart`**: Map placeholders (grey containers with icons), no actual map SDK integration ❌

---

## 4. Feature Module Audits

### 4.1 Auth

**Files**: `auth_repository.dart`, `auth_providers.dart`, `user_model.dart`, `auth_tokens_model.dart`, `otp_response_model.dart`, `login_screen.dart`, `otp_screen.dart`, `profile_setup_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `sendOtp`, `verifyOtp`, `refreshToken`, `getProfile`, `updateProfile`, `logout` — all Dio calls |
| Providers → Repo | ✅ Wired | `AuthNotifier` calls repository methods correctly |
| Screens → Providers | ✅ Wired | Login/OTP screens use `authNotifierProvider` |
| ScreenUtil | ✅ Used | All screens use `.w`, `.h`, `.sp`, `.r` extensions |
| Navigation | ⚠️ Issue | OTP screen always navigates to `home` after verification (line ~70). Does **NOT** check `isNewUser` flag to redirect new users to `profileSetup` screen |
| Mock/Hardcoded | ⚠️ Minor | OTP screen displays dev hint "Use OTP 123456" (line ~175) |
| Incomplete | ⚠️ TODO | `profile_setup_screen.dart` lines ~227, ~235: camera capture and gallery picker are TODO stubs |

### 4.2 Onboarding

**Files**: `onboarding_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Data Layer | N/A | Static content, no API needed |
| Screens | ✅ Complete | 3-page PageView with animations, screenutil, saves completion to SharedPreferences |
| Navigation | ✅ Works | Navigates to login on completion |

### 4.3 Tenant

**Files**: `tenant_config.dart`, `tenant_repository.dart`, `tenant_providers.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getTenantConfig`, `getTenantBySubdomain` with graceful fallback to defaults |
| Providers → Repo | ✅ Wired | `tenantConfigProvider`, `tenantColorsProvider`, `tenantFeaturesProvider`, `isFeatureEnabledProvider` |
| Domain Model | ✅ Complete | `TenantConfig` with `TenantColors` (18 color fields) and `TenantFeatures` (14 feature flags) |

### 4.4 Home

**Files**: `home_repository.dart`, `home_providers.dart`, `restaurant_model.dart`, `category_model.dart`, `promotion_model.dart`, `home_screen.dart`, `search_screen.dart`, `location_selection_screen.dart`, `add_edit_address_screen.dart`, `notifications_screen.dart`, `restaurant_card.dart`, `banner_carousel.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getNearbyRestaurants`, `getCategories`, `getPromotions`, `searchRestaurants`, `getRestaurantById` |
| Providers → Repo | ✅ Wired | `nearbyRestaurantsProvider`, `categoriesProvider`, `promotionsProvider`, `searchResultsProvider` |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `home_screen.dart` line ~46 | Location selector tap: `// TODO: Open address selection` — doesn't navigate to `LocationSelectionScreen` | 🔴 High |
| `home_screen.dart` line ~167 | "See All" button: `// TODO: See all` — dead tap | 🟡 Medium |
| `search_screen.dart` lines ~147-148 | Recent Searches and Popular Searches are **hardcoded arrays** in the widget, not from API or local storage | 🟡 Medium |
| `notifications_screen.dart` lines ~30-58 | `notificationsProvider` is a `FutureProvider` returning **3 hardcoded `AppNotification` objects** with `Future.delayed(300ms)`. Does NOT call `profileRepository.getNotifications()` or any API. | 🔴 High |
| `notifications_screen.dart` line ~75 | "Mark all read": `// TODO` — dead tap | 🟡 Medium |
| `notifications_screen.dart` line ~201 | Notification item tap: `// TODO: Handle notification tap` — dead tap | 🟡 Medium |
| `add_edit_address_screen.dart` lines ~64-89 | `_loadAddress()` uses `Future.delayed` + hardcoded mock data instead of API | 🔴 High |
| `add_edit_address_screen.dart` line ~108 | `_saveAddress()`: `// TODO: Implement actual save logic` with `Future.delayed` mock | 🔴 High |
| `add_edit_address_screen.dart` line ~165 | Map section is a **placeholder** (grey container with icon), no real map widget | 🟡 Medium |
| `add_edit_address_screen.dart` line ~419 | Delete address: `// TODO: Implement delete` | 🟡 Medium |
| `location_selection_screen.dart` line ~384 | `_getSavedAddresses()` comment says "Mock saved addresses" — returns hardcoded data | 🟡 Medium |

### 4.5 Restaurant

**Files**: `restaurant_repository.dart`, `restaurant_providers.dart`, `menu_item_model.dart`, `restaurant_detail_screen.dart`, `menu_item_card.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getMenuItems`, `getRestaurantReviews` |
| Providers → Repo | ✅ Wired | `restaurantDetailProvider` (uses `homeRepository.getRestaurantById`), `menuItemsProvider`, `cartItemCountProvider` |
| Screens → Providers | ✅ Wired | Restaurant detail uses API providers, has MenuItemBottomSheet for customization, floating cart button |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `restaurant_detail_screen.dart` line ~67 | Favorite toggle: `// TODO: Toggle favorite` — does not call `favoritesNotifierProvider` | 🟡 Medium |
| `restaurant_detail_screen.dart` line ~73 | Share button: `// TODO: Share` — dead tap | 🟡 Medium |

### 4.6 Cart

**Files**: `cart_repository.dart`, `cart_providers.dart`, `cart_models.dart`, `address_model.dart`, `cart_screen.dart`, `checkout_screen.dart`, `coupon_list_screen.dart`, `payment_methods_screen.dart`, `add_card_screen.dart`, `order_success_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getAvailableCoupons`, `applyCoupon`, `calculateCheckout`, `createOrder`, `getAddresses`, `addAddress`, `getPaymentMethods` |
| Providers → Repo | ⚠️ Partial | `CartNotifier` is **purely local state** — add/remove/update items never hit API. No server-side cart sync. `availableCouponsProvider` ✅ API, `paymentMethodsProvider` ✅ API |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `cart_screen.dart` line ~220 | Coupon apply uses `Future.delayed(500ms)` + calls local `applyCoupon()` on CartNotifier. Does **NOT** call `cartRepository.applyCoupon()` to validate server-side | 🔴 High |
| `cart_screen.dart` line ~238 | Hardcoded coupon suggestions text: `'Try: FIRST50, SAVE20'` | 🟡 Low |
| `checkout_screen.dart` | ✅ Uses real API: `cartRepository.createOrder()`, loads addresses from API | ✅ OK |
| `coupon_list_screen.dart` | ✅ Uses `availableCouponsProvider` (API) | ✅ OK |
| `payment_methods_screen.dart` line ~483 | "Add UPI ID": `// TODO: Add UPI ID` — dead tap | 🟡 Medium |
| `payment_methods_screen.dart` | Navigation to add card uses `context.push('/payment/add-card')` which **does not match** the router path `/payment-methods/add` — will cause a navigation error | 🔴 High |
| `add_card_screen.dart` line ~64 | Card save: `// TODO: Implement card tokenization and save` — uses `Future.delayed` mock | 🔴 High |
| `order_success_screen.dart` | Not a `ConsumerWidget` — doesn't use Riverpod, doesn't fetch real order details | 🟡 Low |

### 4.7 Orders

**Files**: `orders_repository.dart`, `orders_providers.dart`, `order_model.dart`, `order_tracking_screen.dart`, `order_history_screen.dart`, `order_detail_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getOrders` (paginated), `getOrderById`, `trackOrder`, `cancelOrder`, `reorder` |
| Providers → Repo | ✅ Wired | `OrdersNotifier` with pagination, `orderDetailProvider`, `orderTrackingProvider`, `activeOrdersProvider`, `pastOrdersProvider` |
| Screens → Providers | ✅ Wired | All 3 screens use API providers |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `order_history_screen.dart` line ~239 | "Reorder" button: `// TODO: Reorder` — dead tap. Does NOT call `ordersRepository.reorder()` | 🟡 Medium |
| `order_tracking_screen.dart` line ~225 | "Call delivery partner": `// TODO: Call delivery partner` — dead tap. No `url_launcher` integration | 🟡 Medium |
| `order_detail_screen.dart` line ~305 | "Download invoice": `// TODO: Download invoice` — dead tap | 🟡 Medium |

### 4.8 Profile

**Files**: `profile_repository.dart`, `profile_providers.dart`, `profile_screen.dart`, `edit_profile_screen.dart`, `addresses_screen.dart`, `help_support_screen.dart`, `about_screen.dart`, `notification_settings_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getAddresses`, `addAddress`, `updateAddress`, `deleteAddress`, `setDefaultAddress`, `uploadAvatar`, `deleteAccount`, `getNotifications`, `markAllNotificationsRead` |
| Providers → Repo | ✅ Wired | `AddressesNotifier`, `defaultAddressProvider`, `notificationsProvider`, `userProfileDisplayProvider` |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `profile_screen.dart` line ~30 | Settings gear icon: `// TODO: Settings` — dead tap | 🟡 Medium |
| `profile_screen.dart` line ~105 | "Favorites" menu item: `// TODO: Favorites` — dead tap. Does NOT navigate to `/favorites` | 🔴 High |
| `profile_screen.dart` line ~114 | "Offers & Coupons" menu item: `// TODO: Offers` — dead tap | 🟡 Medium |
| `profile_screen.dart` line ~123 | "Payment Methods" menu item: `// TODO: Payments` — dead tap. Does NOT navigate to `/payment-methods` | 🔴 High |
| `profile_screen.dart` line ~132 | "Help & Support" menu item: `// TODO: Help` — dead tap. Does NOT navigate to `/help` | 🟡 Medium |
| `profile_screen.dart` line ~141 | "About" menu item: `// TODO: About` — dead tap. Does NOT navigate to `/about` | 🟡 Medium |
| `edit_profile_screen.dart` | ✅ Uses `authNotifierProvider.notifier.updateProfile()` (real API) | ✅ OK |
| `addresses_screen.dart` | ✅ Uses `addressesNotifierProvider` (API). ⚠️ Update address just reloads list (comment: "update via API not implemented yet") | 🟡 Medium |
| `notification_settings_screen.dart` | ❌ Purely **local state** — `NotificationSettingsNotifier` with `StateNotifier<Map<String, bool>>`. Changes are NOT persisted to API or local storage. Lost on app restart. | 🔴 High |
| `help_support_screen.dart` lines ~81-124 | 4 contact actions all have TODO: Open chat, Make call, Send email, Go to orders — all dead taps | 🟡 Medium |
| `help_support_screen.dart` lines ~182-203 | 4 link taps all have TODO: Terms, Privacy Policy, Refund Policy, Feedback Form — all dead taps | 🟡 Medium |
| `about_screen.dart` lines ~83-120 | 4 taps have TODO: Terms, Privacy Policy, Rate App, Share App — all dead taps | 🟡 Medium |

### 4.9 Reviews

**Files**: `reviews_repository.dart`, `reviews_providers.dart`, `review_model.dart`, `rate_order_screen.dart`, `my_reviews_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getMyReviews`, `submitReview`, `deleteReview`, `uploadPhoto` |
| Providers → Repo | ✅ Wired | `ReviewsNotifier` properly calls repository |

**Screen-level issues:**

| Screen | Issue | Severity |
|---|---|---|
| `rate_order_screen.dart` line ~46 | Submit review: `// TODO: Implement API call` — uses `Future.delayed(800ms)` mock. Does **NOT** call `reviewsNotifierProvider.notifier.submitReview()` despite the provider existing and being correct | 🔴 High |
| `rate_order_screen.dart` line ~164 | "Add Photos": `// TODO: Implement photo upload` — dead tap. Does NOT call `reviewsRepository.uploadPhoto()` | 🟡 Medium |
| `my_reviews_screen.dart` | ✅ Uses `reviewsNotifierProvider` correctly (API) | ✅ OK |

### 4.10 Favorites

**Files**: `favorites_repository.dart`, `favorites_providers.dart`, `favorite_model.dart`, `favorites_screen.dart`

| Aspect | Status | Details |
|---|---|---|
| Repository → API | ✅ Real | `getFavoriteRestaurants`, `addFavoriteRestaurant`, `removeFavoriteRestaurant`, `getFavoriteItems`, `addFavoriteItem`, `removeFavoriteItem` |
| Providers → Repo | ✅ Wired | `FavoritesNotifier` with `loadFavorites`, `toggleRestaurantFavorite`, `toggleItemFavorite`. `isRestaurantFavoritedProvider` family provider. |
| Screen → Providers | ✅ Wired | `FavoritesScreen` uses `favoritesNotifierProvider`, calls `loadFavorites()` on init, supports pull-to-refresh |
| ScreenUtil | ✅ Used | All widgets use screenutil extensions |

**Issues:**

| Issue | Severity |
|---|---|
| `FavoriteItem` model in `favorite_model.dart` exists but is **not used** — `FavoritesNotifier` returns `List<Map<String, dynamic>>` for items instead of `List<FavoriteItem>` | 🟡 Low |
| `_FavoriteRestaurantCard` shows a grey placeholder icon instead of loading actual restaurant images via `CachedNetworkImage` | 🟡 Low |
| Favorite toggle on restaurant detail screen (4.5) is a TODO — so users can only unfavorite from this screen, never add from restaurant detail | 🟡 Medium |

---

## 5. Cross-Cutting Issues

### 5.1 Duplicate API Layer
`core/services/api_services.dart` (543 lines) contains `AuthApiService`, `RestaurantApiService`, `OrderApiService`, `CartApiService`, `ReviewApiService`, `FavoriteApiService` — all of which **duplicate** the per-feature repositories. Screens use the feature repositories, making this file **dead code**.

### 5.2 Cart Has No Server Sync
`CartNotifier` in `cart_providers.dart` manages cart state **entirely in memory**. Adding/removing items never calls an API. The cart is lost on app restart. The `cartRepository` has API methods for checkout/coupon but nothing for cart CRUD.

### 5.3 Map Integration Missing
All map-related widgets (`map_widgets.dart`, `add_edit_address_screen.dart`) use grey placeholder containers. No `google_maps_flutter` or equivalent package is in `pubspec.yaml`.

### 5.4 Image Loading Inconsistency
Some widgets (e.g., `restaurant_card.dart`, `banner_carousel.dart`, `menu_item_card.dart`) use `CachedNetworkImage` correctly. Others (`_FavoriteRestaurantCard`, `_FavoriteItemCard`) show grey placeholder icons instead of loading real images.

### 5.5 Error Handling Gaps
- `DioClient` error interceptor is solid, but many screens swallow errors silently or only show a SnackBar
- No global error boundary or retry mechanism for failed API calls on screens
- `ConnectivityService` is initialized but not used by screens to show offline banners

### 5.6 No Offline/Cache Strategy
Despite having Hive in `pubspec.yaml`, no feature module uses it for caching API responses. All data is fetched fresh on every screen visit.

---

## 6. Missing Features & Integrations

| Feature | Status | What's Needed |
|---|---|---|
| **Real GPS Location** | ❌ Missing | Add `geolocator` package, implement `LocationService.getCurrentLocation()` |
| **Google Maps** | ❌ Missing | Add `google_maps_flutter`, replace map placeholders in address screens |
| **Push Notifications (FCM)** | ❌ Missing | Add `firebase_messaging` + `flutter_local_notifications`, implement `NotificationService` |
| **Deep Linking** | ❌ Missing | Add `app_links` / `uni_links`, implement `DeepLinkService.initialize()` |
| **Runtime Permissions** | ❌ Missing | Add `permission_handler`, implement `PermissionService` |
| **Image Picker** | ❌ Missing | Add `image_picker` for profile photo, review photo upload |
| **Share Functionality** | ❌ Missing | Add `share_plus` for restaurant sharing, app sharing |
| **Phone Call / Email** | ❌ Missing | Add `url_launcher` for calling delivery partner, support email/phone |
| **Payment Gateway** | ❌ Missing | No Razorpay/Stripe SDK. `add_card_screen.dart` is a stub. |
| **Cart Persistence** | ❌ Missing | Cart state lost on app restart. Need Hive/API sync. |
| **Notification Settings Persistence** | ❌ Missing | Settings lost on app restart. Need API or local storage. |
| **Real-time Order Tracking** | ❌ Missing | No WebSocket/SSE for live order status updates. Screen polls via provider but no auto-refresh. |
| **App Analytics** | ❌ Missing | No Firebase Analytics, Mixpanel, or equivalent. |
| **Crash Reporting** | ❌ Missing | No Firebase Crashlytics or Sentry. |
| **Environment Config** | ❌ Missing | Base URL is hardcoded `localhost:3000`. Need `--dart-define` or `.env` for staging/prod. |

---

## 7. Issue Summary Table

### 🔴 Critical (Blocks core user flows)

| # | Module | File | Line | Issue |
|---|---|---|---|---|
| 1 | Home | `notifications_screen.dart` | ~30-58 | Notification list uses hardcoded mock data, not API |
| 2 | Home | `add_edit_address_screen.dart` | ~64-108 | Load + save address use mock data with `Future.delayed` |
| 3 | Cart | `cart_screen.dart` | ~220 | Coupon apply uses `Future.delayed` mock, not `cartRepository.applyCoupon()` |
| 4 | Cart | `payment_methods_screen.dart` | nav call | Wrong route path `'/payment/add-card'` — doesn't match router's `'/payment-methods/add'` |
| 5 | Cart | `add_card_screen.dart` | ~64 | Card save is TODO with `Future.delayed` mock |
| 6 | Reviews | `rate_order_screen.dart` | ~46 | Submit review is TODO with `Future.delayed` mock, ignores existing `reviewsNotifierProvider` |
| 7 | Profile | `notification_settings_screen.dart` | entire | Local-only state, not persisted to API or storage |
| 8 | Profile | `profile_screen.dart` | ~105, ~123 | Favorites + Payment Methods navigation → dead TODO taps |
| 9 | Auth | `otp_screen.dart` | ~70 | Skips `profileSetup` for new users — always goes to `home` |
| 10 | Core | `location_service.dart` | entire | All methods return hardcoded mock data |
| 11 | Core | `notification_service.dart` | entire | All methods are TODOs returning mocks |

### 🟡 Medium (Degraded UX but not blocking)

| # | Module | File | Line | Issue |
|---|---|---|---|---|
| 12 | Home | `home_screen.dart` | ~46 | Location selector tap is TODO |
| 13 | Home | `home_screen.dart` | ~167 | "See All" tap is TODO |
| 14 | Home | `search_screen.dart` | ~147-148 | Recent/popular searches hardcoded |
| 15 | Home | `notifications_screen.dart` | ~75, ~201 | Mark all read + notification tap are TODOs |
| 16 | Restaurant | `restaurant_detail_screen.dart` | ~67, ~73 | Favorite toggle + Share are TODOs |
| 17 | Cart | `payment_methods_screen.dart` | ~483 | Add UPI ID is TODO |
| 18 | Orders | `order_history_screen.dart` | ~239 | Reorder button is TODO |
| 19 | Orders | `order_tracking_screen.dart` | ~225 | Call delivery partner is TODO |
| 20 | Orders | `order_detail_screen.dart` | ~305 | Download invoice is TODO |
| 21 | Profile | `profile_screen.dart` | ~30, ~114, ~132, ~141 | Settings, Offers, Help, About — all TODO taps |
| 22 | Profile | `addresses_screen.dart` | update | Update address reloads list, not fully wired |
| 23 | Profile | `help_support_screen.dart` | ~81-203 | 8 action taps are all TODOs |
| 24 | Profile | `about_screen.dart` | ~83-120 | 4 action taps are all TODOs |
| 25 | Reviews | `rate_order_screen.dart` | ~164 | Photo upload is TODO |
| 26 | Router | `app_router.dart` | ~239 | `menuItem` route uses `_PlaceholderScreen` |
| 27 | Core | `api_services.dart` | entire | 543 lines of dead code (duplicates feature repos) |
| 28 | Core | `deep_link_service.dart` | entire | Stub implementation |
| 29 | Core | `permission_service.dart` | entire | Stub implementation |

---

## 8. Priority Recommendations

### P0 — Fix Before Any Testing
1. **Wire `rate_order_screen.dart`** to call `reviewsNotifierProvider.notifier.submitReview()` instead of `Future.delayed` mock
2. **Fix payment methods navigation path** from `'/payment/add-card'` to `'/payment-methods/add'` (or update the router)
3. **Wire `notifications_screen.dart`** to call `profileRepository.getNotifications()` instead of hardcoded data
4. **Wire `add_edit_address_screen.dart`** to API for both load and save operations
5. **Fix OTP screen** to check `isNewUser` and redirect to `profileSetup` when appropriate
6. **Wire cart coupon apply** to `cartRepository.applyCoupon()` for server-side validation

### P1 — Wire Existing Code
7. Connect `profile_screen.dart` menu items to their existing routes (favorites, payment-methods, help, about)
8. Wire `restaurant_detail_screen.dart` favorite toggle to `favoritesNotifierProvider.toggleRestaurantFavorite()`
9. Wire `order_history_screen.dart` reorder button to `ordersRepository.reorder()`
10. Persist notification settings to API or local storage
11. Implement `add_card_screen.dart` card save (or remove the screen if payment is handled differently)

### P2 — Add Missing Platform Integrations
12. Integrate `geolocator` + `geocoding` packages for real location
13. Integrate `google_maps_flutter` for address screens
14. Integrate `firebase_messaging` + `flutter_local_notifications` for push notifications
15. Add `image_picker` for profile and review photos
16. Add `url_launcher` for phone calls, emails, external links
17. Add `share_plus` for sharing restaurants and the app
18. Implement environment configuration for staging/production

### P3 — Architecture Improvements
19. Delete or repurpose `core/services/api_services.dart` (dead code)
20. Add Hive-based caching for restaurants, orders, profile (offline support)
21. Add cart persistence (Hive for local, or API sync)
22. Replace `menuItem` placeholder route with real item detail screen
23. Implement `ConnectivityService` usage in screens (offline banner)
24. Add missing `dart:math` imports in `LocationService` (replace hand-rolled math)
25. Add Firebase Crashlytics / Sentry for crash reporting
26. Use `FavoriteItem` model instead of `Map<String, dynamic>` in favorites items

---

*End of Audit Report*
