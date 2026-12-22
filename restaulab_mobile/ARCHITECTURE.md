# Restaulab Mobile Architecture

## Overview
This document describes the modular, scalable architecture implemented in the Restaulab Flutter mobile app.

## Architecture Principles
- **Separation of Concerns**: UI, Business Logic, and Data layers are clearly separated
- **Riverpod for State Management**: Compile-safe, testable state management
- **ScreenUtil for Responsive Design**: `.w`, `.h`, `.r`, `.sp` extensions for consistent sizing
- **Repository Pattern**: Data access abstraction for testability
- **Dependency Injection**: ServiceLocator + Riverpod providers

## Directory Structure

```
lib/
├── main.dart                    # App entry point with ProviderScope
├── core/                        # Shared infrastructure
│   ├── core.dart               # Barrel export
│   ├── di/
│   │   └── service_locator.dart # Dependency injection setup
│   ├── error/
│   │   ├── app_exception.dart   # Custom exception classes
│   │   └── error_handler.dart   # Centralized error handling
│   ├── network/
│   │   ├── api_endpoints.dart   # API route constants
│   │   └── dio_client.dart      # HTTP client with interceptors
│   ├── router/
│   │   └── app_router.dart      # GoRouter configuration
│   ├── storage/
│   │   ├── local_storage.dart   # SharedPreferences wrapper
│   │   └── secure_storage.dart  # FlutterSecureStorage wrapper
│   ├── theme/
│   │   ├── app_colors.dart      # Color definitions
│   │   ├── app_spacing.dart     # Spacing constants
│   │   ├── app_text_styles.dart # Typography styles
│   │   └── app_theme.dart       # ThemeData generator
│   ├── utils/
│   │   └── logger.dart          # Logging utility
│   └── widgets/
│       └── common_widgets.dart  # Reusable UI components
│
└── features/                    # Feature modules
    ├── auth/
    │   ├── data/
    │   │   └── repositories/
    │   │       └── auth_repository.dart
    │   └── presentation/
    │       └── providers/
    │           └── auth_providers.dart
    │
    └── tenant/
        ├── data/
        │   └── repositories/
        │       └── tenant_repository.dart
        ├── domain/
        │   └── models/
        │       └── tenant_config.dart
        └── presentation/
            └── providers/
                └── tenant_providers.dart
```

## Key Components

### 1. DioClient (`core/network/dio_client.dart`)
HTTP client with interceptors:
- **AuthInterceptor**: Attaches Bearer token, handles 401 and token refresh
- **ErrorInterceptor**: Converts DioExceptions to AppExceptions
- **LoggingInterceptor**: Request/response logging (debug only)

```dart
final dio = ServiceLocator.dioClient;
final response = await dio.get('/restaurants');
```

### 2. Error Handling (`core/error/`)
Hierarchy of exception classes:
- `AppException` (base)
- `NetworkException`, `ServerException`, `AuthException`
- `ValidationException` (with field errors)
- `NoInternetException`, `TimeoutException`

```dart
try {
  await someApiCall();
} catch (e) {
  final exception = ErrorHandler.handleException(e);
  showError(ErrorHandler.getUserMessage(exception));
}
```

### 3. Riverpod Providers

```dart
// Tenant config (async loaded)
final tenantConfigProvider = FutureProvider<TenantConfig>((ref) async {
  final repository = ref.read(tenantRepositoryProvider);
  return await repository.getTenantConfig();
});

// Auth state
final authNotifierProvider = StateNotifierProvider<AuthNotifier, AuthState>(...);

// Feature flags
final isFeatureEnabledProvider = Provider.family<bool, String>((ref, feature) {
  final features = ref.watch(tenantFeaturesProvider);
  return features.isEnabled(feature);
});
```

### 4. ScreenUtil Usage
All sizes use ScreenUtil extensions for responsive design:

```dart
Container(
  width: 100.w,           // Responsive width
  height: 56.h,           // Responsive height
  padding: EdgeInsets.all(16.w),
  child: Text(
    'Hello',
    style: TextStyle(fontSize: 16.sp),  // Responsive font
  ),
  decoration: BoxDecoration(
    borderRadius: BorderRadius.circular(12.r),  // Responsive radius
  ),
)
```

### 5. Theme System
Tenant-aware theming with `AppTheme`:

```dart
// In MaterialApp
theme: AppTheme.light(tenant),
darkTheme: AppTheme.dark(tenant),
```

Use predefined styles:
```dart
Text('Title', style: AppTextStyles.titleLarge())
Text('Body', style: AppTextStyles.bodyMedium(color: Colors.grey))
```

### 6. GoRouter Navigation
Declarative routing with auth guards:

```dart
// Navigate
context.goNamed(RouteNames.restaurant, pathParameters: {'id': '123'});
context.pushNamed(RouteNames.cart);

// With extra data
context.goNamed(RouteNames.otp, extra: phoneNumber);
```

## Feature Module Structure
Each feature follows this pattern:

```
feature_name/
├── data/
│   ├── datasources/        # Remote/local data sources
│   ├── models/             # DTOs, serializable models
│   └── repositories/       # Repository implementations
├── domain/
│   ├── models/             # Domain entities
│   ├── repositories/       # Repository interfaces (optional)
│   └── usecases/           # Business logic (optional)
└── presentation/
    ├── providers/          # Riverpod providers
    ├── screens/            # Page widgets
    └── widgets/            # Feature-specific widgets
```

## Adding a New Feature

1. **Create the directory structure** under `lib/features/`
2. **Define domain models** in `domain/models/`
3. **Create repository** in `data/repositories/`
4. **Create Riverpod providers** in `presentation/providers/`
5. **Add routes** to `core/router/app_router.dart`
6. **Build screens** in `presentation/screens/`

## Common Widgets
Pre-built widgets in `core/widgets/common_widgets.dart`:
- `AppButton` - Primary/outlined buttons with loading state
- `AppTextField` - Styled text input with validation
- `AppCard` - Card with consistent styling
- `AppLoadingIndicator` - Centered loading spinner
- `AppEmptyState` - Empty state with icon, text, action
- `AppErrorWidget` - Error display with retry
- `ShimmerBox` - Loading placeholder

## Dependencies
Key packages used:
- `flutter_riverpod` - State management
- `flutter_screenutil` - Responsive sizing
- `go_router` - Navigation
- `dio` - HTTP client
- `hive` - Local database
- `flutter_secure_storage` - Secure token storage
- `freezed` - Immutable models (optional)
