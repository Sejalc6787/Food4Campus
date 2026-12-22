# IsoftwareLab Restaurant White Label Template Guide

This comprehensive guide details the necessary steps to white-label the entire platform (Mobile Apps, Backend, and Web Dashboard) for a new restaurant brand.

The platform consists of four main components:
1. **Customer Mobile App** (`restaulab_mobile`) - Flutter
2. **Delivery Partner App** (`restaulab_delivery_app`) - Flutter
3. **Backend API** (`restaurant-backend-isl`) - Node.js
4. **Web Admin Dashboard** (`restaurant-web-isl`) - Next.js

---

## 1. Customer Mobile App (`restaulab_mobile`)

### A. App Name & Bundle Identifiers
To change the app's display name and internal package names across Android and iOS:

**Android:**
1. **Display Name**: Update `android:label` in `restaulab_mobile/android/app/src/main/AndroidManifest.xml`.
2. **Package Name**: Update `applicationId` and `namespace` in `restaulab_mobile/android/app/build.gradle` (or `build.gradle.kts`).
3. **Kotlin/Java Path**: Rename the directory structure under `restaulab_mobile/android/app/src/main/kotlin/com/isl/restaulab_mobile` to match your new package name (e.g., `com/yourbrand/app`).

**iOS:**
1. **Display Name**: Update `CFBundleDisplayName` in `restaulab_mobile/ios/Runner/Info.plist`.
2. **Bundle ID**: Search and replace `com.isl.restaulabMobile` with your new bundle ID (e.g., `com.yourbrand.app`) in `restaulab_mobile/ios/Runner.xcodeproj/project.pbxproj`.

### B. Deep Linking & URL Schemes
1. Update `appScheme` and `appHost` in `restaulab_mobile/lib/core/services/deep_link_service.dart`.
   - Use client-specific values such as Scheme=`yourclient`, Host=`your-client-domain.com`.
2. Update the scheme in `restaulab_mobile/ios/Runner/Info.plist` under `CFBundleURLTypes`.
3. Update the data scheme and host in `restaulab_mobile/android/app/src/main/AndroidManifest.xml`.

### C. Branding & Tenant Defaults
Update the fallback tenant configuration and API settings:
1. **Tenant Details**: Update `restaulab_mobile/lib/config/default_tenant.dart`.
   - Change `tenantId`, `slug`, `appName`, and `apiBaseUrl`.
2. **API Base URL**: Update the default API and Admin URLs in `restaulab_mobile/lib/core/network/api_endpoints.dart`.
3. **App Icons & Splash Screen**:
   - Replace assets in `restaulab_mobile/assets/branding/`.
   - Use `flutter_launcher_icons` and `flutter_native_splash` to regenerate native assets (or manually replace Android `mipmap` and iOS `Assets.xcassets`).
4. **Hardcoded Strings**: Search for the previous/default brand name across `lib/` and replace it with your client's equivalent or move it into tenant/localized copy.

---

## 2. Delivery Partner App (`restaulab_delivery_app`)

Follow similar steps as the customer app:

### A. App Name & Bundle Identifiers
1. **Android**: Update `android:label` in `AndroidManifest.xml` and the `applicationId` / `namespace` in `build.gradle.kts` (currently `com.yourclient.restaulab_delivery_app`).
2. **iOS**: Update `CFBundleDisplayName` to your delivery app name in `Info.plist` and update the bundle ID (currently `com.yourclient.restaulabDeliveryApp`) in `project.pbxproj`.

### B. API Configuration
1. Update the default API URL in `restaulab_delivery_app/lib/src/core/config/app_config.dart`.

### C. Branding
1. Replace login logos in `lib/src/features/auth/presentation/login_screen.dart` (currently using `assets/branding/client_icon.png`).
2. Regenerate app icons for Android and iOS using the new brand's delivery icon.

---

## 3. Backend API (`restaurant-backend-isl`)

### A. API Documentation & Branding
1. **Swagger/OpenAPI**: Update the API title and description in `restaurant-backend-isl/src/index.ts`.

### B. Deep Links & Redirects
1. **Order/Item Links**: Update the hardcoded deep link URL schemes (e.g., `` yourclient://item/${...} ``) in `src/index.ts` to match your customer app's new scheme.

### C. System Logs & Demo Data
1. **Logger**: Update the service name in `src/shared/utils/logger.ts` (currently `restaurant-template-api`).
2. **Seed/Demo Data**: Update default email addresses, welcome messages, restaurant names, and coupon codes in `src/config/demo-data.ts`, `prisma/seed.ts`, and related seed files.

### D. Environment Variables
1. Ensure `.env` files are updated with new database credentials, cloud storage buckets, and payment gateway keys associated with the new brand.

---

## 4. Web Admin Dashboard (`restaurant-web-isl`)

### A. Title & Metadata
1. Update `layout.tsx` or `layout.jsx` under `restaurant-web-isl/app/` to change the `<title>` and `<meta name="description">`.

### B. Static Assets
1. Replace `favicon.ico`, `logo.png`, or `logo.svg` inside the `restaurant-web-isl/public/` directory.

### C. Hardcoded Support Contacts
1. Update hardcoded emails (e.g., `support@yourclient.com`) in pages like `app/admin/settings/page.tsx`.

### D. Styling & Themes
1. Update the primary brand colors in `tailwind.config.ts` or in your global CSS variables (`globals.css`) to match the new brand identity.

---

## General Search & Replace Checklist
To ensure no hardcoded branding remains, perform a global search (case-insensitive) across the entire workspace for:
- `IsoftwareLab Restaurant White Label Template`
- `isoftwarelab-template`
- `your-client-domain.com`
- `old-domain.com`
- `com.yourclient`
- `com.isl`

*Note: Always test the builds for all platforms (iOS, Android, Web, and Backend) after performing a search and replace to catch any compilation errors.*
