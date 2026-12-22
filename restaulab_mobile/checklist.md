# Customer Mobile App Checklist

> Flutter / Dart 3.9 / Material 3
> Last Updated: February 7, 2026

---

## 🏗️ Project Setup

### Infrastructure
- [x] Flutter project structure cleanup
- [x] Environment configuration (dev/staging/prod)
- [x] White-label tenant configuration
- [ ] Flavor setup for multiple brands
- [ ] Deep linking configuration
- [ ] Push notification setup (FCM)
- [ ] Analytics integration (Firebase/Mixpanel)
- [ ] Crash reporting (Crashlytics)
- [ ] CI/CD pipeline (Codemagic/Fastlane)

### Core Architecture
- [x] State management setup (Riverpod/BLoC)
- [x] Dependency injection (get_it/injectable)
- [x] API client with interceptors (Dio)
- [x] Local storage (Hive/SharedPreferences)
- [x] Secure storage for tokens
- [x] Network connectivity handler
- [x] Error handling & logging
- [ ] Localization setup (l10n)

### Design System
- [x] Theme configuration (colors, typography)
- [x] Custom Material 3 components
- [x] Reusable widget library
- [ ] Animation utilities
- [x] Responsive breakpoints

---

## 🚀 Onboarding & Auth Screens

### Onboarding
- [x] `OnboardingScreen` - Welcome slides
  - [x] Page view with 3-4 slides
  - [x] Slide content (image, title, description)
  - [x] Pagination dots
  - [x] Skip button
  - [x] Next/Get Started button
  - [x] Persist "seen onboarding" flag

### Authentication
- [x] `LoginScreen` - Phone number entry
  - [x] Country code picker
  - [x] Phone number input with validation
  - [x] Terms & Privacy links
  - [x] Continue/Get OTP button
  - [ ] Social login options (optional)
- [x] `OtpVerificationScreen` - OTP entry
  - [x] OTP input fields (4-6 digits)
  - [ ] Auto-read OTP (SMS Retriever)
  - [x] Resend OTP timer
  - [x] Resend OTP button
  - [x] Verify button
  - [x] Back to phone number
- [x] `ProfileSetupScreen` - New user profile
  - [x] Name input
  - [x] Email input (optional)
  - [ ] Profile photo upload
  - [x] Save & Continue

---

## 🏠 Home & Discovery Screens

### Home Screen
- [x] `HomeScreen` - Main home page
  - [x] Location bar (tap to change)
  - [x] Search bar
  - [x] Promotional banners carousel
  - [x] Category quick filters (Pills)
  - [x] Restaurant cards list
  - [x] Pull-to-refresh
  - [ ] Infinite scroll pagination
  - [x] Skeleton loading states

### Location Management
- [x] `LocationSelectionScreen` - Choose delivery location
  - [x] Current location detection
  - [x] Map with draggable pin
  - [x] Search address input
  - [x] Saved addresses list
  - [x] Add new address option
  - [x] Confirm location button
- [x] `AddEditAddressScreen` - Address form
  - [x] Map with pin
  - [x] Address line 1 & 2
  - [x] Landmark input
  - [x] Address type (Home/Work/Other)
  - [x] Receiver name & phone
  - [x] Set as default toggle
  - [x] Save address button
- [x] `SavedAddressesScreen` - Manage addresses
  - [x] List of saved addresses
  - [x] Edit address action
  - [x] Delete address action
  - [x] Set default action

### Search & Filters
- [x] `SearchScreen` - Search interface
  - [x] Search input with auto-focus
  - [x] Recent searches list
  - [x] Search suggestions
  - [x] Search results (restaurants/items)
  - [x] Clear search history
- [x] `FiltersBottomSheet` - Filter options
  - [x] Sort by (Relevance, Rating, Distance, Price)
  - [x] Cuisine type multi-select
  - [x] Veg/Non-veg filter
  - [x] Price range slider
  - [x] Rating filter
  - [ ] Offers filter
  - [x] Apply & Clear buttons

---

## 🍕 Restaurant & Menu Screens

### Restaurant Detail
- [x] `RestaurantDetailScreen` - Restaurant page
  - [x] Restaurant banner image
  - [x] Restaurant info (name, rating, cuisine, distance)
  - [x] Delivery time & fee info
  - [x] Offers banner
  - [x] Category tabs (sticky)
  - [x] Menu items list by category
  - [x] Scroll-to-category on tab tap
  - [x] Floating cart button
  - [x] Search within menu
  - [x] Info bottom sheet (hours, address)

### Menu Item
- [x] `MenuItemCard` - Item in list
  - [x] Item image (optional)
  - [x] Veg/Non-veg indicator
  - [x] Item name & description
  - [x] Price display
  - [x] Rating & order count
  - [x] Customizable badge
  - [x] Add button / Quantity stepper
- [x] `ItemCustomizationSheet` - Customization modal
  - [x] Item image header
  - [x] Portion/Size selection (required)
  - [x] Add-on groups (optional/required)
  - [x] Add-on items with prices
  - [x] Spice level selector
  - [x] Special instructions input
  - [x] Quantity selector
  - [x] Total price display
  - [x] Add to Cart button

---

## 🛒 Cart & Checkout Screens

### Cart
- [x] `CartScreen` - Shopping cart
  - [x] Restaurant info header
  - [x] Cart items list
  - [x] Item customization summary
  - [x] Quantity update (+/-)
  - [x] Remove item action
  - [x] Add more items link
  - [x] Coupon input field
  - [x] Applied coupon display
  - [x] Bill summary section
    - [x] Item total
    - [x] Delivery fee
    - [x] Taxes & charges
    - [x] Discount (if coupon)
    - [x] Grand total
  - [x] Delivery instructions input
  - [x] Proceed to checkout button
- [x] `CouponListScreen` - Available coupons
  - [x] Coupon cards list
  - [x] Coupon code input
  - [x] Apply button
  - [x] Coupon details (min order, validity)

### Checkout
- [x] `CheckoutScreen` - Order confirmation
  - [x] Delivery address card (tap to change)
  - [x] Delivery time selector
  - [x] Order summary (collapsed)
  - [x] Payment method selection
  - [x] Tip selection (optional)
  - [x] Total amount display
  - [x] Place Order button
- [x] `PaymentMethodsScreen` - Payment options
  - [x] Saved cards list
  - [x] UPI options
  - [x] Net banking
  - [x] Cash on delivery
  - [x] Wallets (Paytm, PhonePe, etc.)
  - [x] Add new card option
- [x] `AddCardScreen` - Add payment card
  - [x] Card number input
  - [x] Expiry date input
  - [x] CVV input
  - [x] Cardholder name
  - [x] Save card toggle
  - [x] Add card button

---

## 📦 Order Tracking Screens

### Order Confirmation
- [x] `OrderSuccessScreen` - Order placed
  - [x] Success animation
  - [x] Order ID display
  - [x] Estimated delivery time
  - [x] Track Order button
  - [x] Back to Home button

### Order Tracking
- [x] `OrderTrackingScreen` - Live tracking
  - [x] Order status stepper
    - [x] Order Placed
    - [x] Confirmed
    - [x] Preparing
    - [x] Out for Delivery (if applicable)
    - [x] Delivered
  - [ ] Live map (delivery orders)
  - [x] Estimated time display
  - [x] Restaurant contact button
  - [x] Cancel order button (if allowed)
  - [x] Order details accordion
  - [x] Delivery partner info (when assigned)
  - [x] Call delivery partner button
  - [ ] Real-time status updates (WebSocket)

### Order History
- [x] `OrdersHistoryScreen` - Past orders
  - [x] Orders list (paginated)
  - [x] Active orders section
  - [x] Past orders section
  - [x] Order card (restaurant, items, total, status)
  - [ ] Filter by date range
  - [ ] Search orders
- [x] `OrderDetailScreen` - Order details
  - [x] Order status banner
  - [x] Restaurant info
  - [x] Order items list
  - [x] Bill details
  - [x] Delivery address
  - [x] Payment info
  - [x] Reorder button
  - [x] Rate order button (if delivered)
  - [x] Help/Support button
  - [ ] Download invoice

---

## ⭐ Reviews & Favorites

### Reviews
- [x] `RateOrderScreen` - Post-order rating
  - [x] Star rating selector
  - [x] Review text input
  - [x] Food quality rating
  - [x] Delivery rating (if applicable)
  - [ ] Photo upload option
  - [x] Submit review button
  - [x] Skip option
- [x] `MyReviewsScreen` - User's reviews
  - [x] Reviews list
  - [x] Edit review action
  - [x] Delete review action

### Favorites
- [x] `FavoritesScreen` - Favorite restaurants
  - [x] Favorites tab bar (Restaurants / Items)
  - [x] Restaurant cards list
  - [x] Remove from favorites
  - [x] Empty state
- [x] Favorite toggle on restaurant/item cards

---

## 👤 Profile & Settings

### Profile
- [x] `ProfileScreen` - User profile
  - [x] Profile header (photo, name, phone)
  - [x] Edit profile button
  - [x] Menu items list:
    - [x] My Orders
    - [x] Saved Addresses
    - [x] Payment Methods
    - [x] Favorites
    - [x] Notifications
    - [x] Help & Support
    - [x] About
    - [x] Logout
- [x] `EditProfileScreen` - Edit profile
  - [ ] Profile photo change
  - [x] Name edit
  - [x] Email edit
  - [x] Save button

### Settings & Support
- [x] `NotificationsScreen` - Notification settings
  - [x] Push notification toggle
  - [x] Order updates toggle
  - [x] Promotional notifications toggle
- [x] `HelpSupportScreen` - Help center
  - [x] FAQ accordion
  - [x] Contact support options
  - [ ] Chat support (optional)
  - [x] Email support
  - [x] Phone support
- [x] `AboutScreen` - App info
  - [x] App version
  - [x] Terms of Service link
  - [x] Privacy Policy link
  - [ ] Open source licenses

---

## 🔔 Notifications

### Notification Handling
- [ ] Push notification permission request
- [ ] Notification channel setup (Android)
- [ ] Foreground notification display
- [ ] Background notification handling
- [ ] Notification tap routing
- [ ] In-app notification banner

### Notification Screens
- [x] `NotificationsListScreen` - All notifications
  - [x] Notification cards
  - [x] Read/unread indicators
  - [x] Mark all as read
  - [x] Notification detail on tap

---

## 🧩 Shared Widgets

### Navigation
- [x] `AppBottomNavBar` - Bottom navigation
- [ ] `AppDrawer` - Side drawer (optional)
- [x] `AppBar` variants

### Inputs
- [x] `AppTextField` - Styled text field
- [x] `AppButton` - Primary/Secondary buttons
- [ ] `AppDropdown` - Dropdown selector
- [x] `QuantityStepper` - +/- stepper
- [x] `RatingStars` - Star rating display/input
- [x] `SearchBar` - Search input

### Display
- [x] `RestaurantCard` - Restaurant list item
- [x] `MenuItemCard` - Menu item card
- [x] `OrderCard` - Order summary card
- [x] `AddressCard` - Address display
- [x] `CouponCard` - Coupon display
- [x] `StatusStepper` - Order status progress
- [x] `PriceDisplay` - Formatted price

### Feedback
- [x] `LoadingOverlay` - Full screen loader
- [x] `ShimmerLoader` - Skeleton loading
- [x] `EmptyState` - No data placeholder
- [x] `ErrorState` - Error display
- [x] `SnackBar` variants
- [x] `BottomSheet` base
- [ ] `Dialog` variants

### Maps
- [x] `LocationPicker` - Map with pin
- [x] `DeliveryMap` - Live tracking map
- [x] `StaticMap` - Address preview

---

## 🔌 Services & Providers

### API Services
- [x] `AuthService` - Authentication APIs
- [x] `UserService` - User profile APIs
- [x] `RestaurantService` - Restaurant/Menu APIs
- [x] `CartService` - Cart management APIs
- [x] `OrderService` - Order APIs
- [x] `PaymentService` - Payment APIs
- [x] `CouponService` - Coupon APIs
- [x] `ReviewService` - Review APIs
- [x] `NotificationService` - Notification APIs

### Local Services
- [x] `StorageService` - Local storage
- [x] `LocationService` - GPS/Location
- [x] `PermissionService` - Runtime permissions
- [x] `ConnectivityService` - Network status
- [x] `DeepLinkService` - Deep link handling

### State Providers
- [x] `AuthProvider` - Auth state
- [x] `UserProvider` - User profile state
- [x] `CartProvider` - Cart state
- [x] `LocationProvider` - Selected location
- [x] `ThemeProvider` - Theme/white-label

---

## 🧪 Testing

### Unit Tests
- [ ] Service tests
- [ ] Provider/BLoC tests
- [ ] Utility function tests
- [ ] Model serialization tests

### Widget Tests
- [ ] Custom widget tests
- [ ] Screen render tests
- [ ] Form validation tests

### Integration Tests
- [ ] Auth flow test
- [ ] Order flow test
- [ ] Cart management test

---

## 📱 Platform Specific

### Android
- [ ] App icon & adaptive icon
- [ ] Splash screen (Android 12+)
- [ ] ProGuard rules
- [ ] Signing configuration
- [ ] Play Store listing assets

### iOS
- [ ] App icon (all sizes)
- [ ] Launch screen
- [ ] Info.plist permissions
- [ ] Signing & capabilities
- [ ] App Store Connect assets

---

## 📝 Progress Summary

| Category | Total | Completed | Percentage |
|----------|-------|-----------|------------|
| Project Setup | 22 | 13 | 59% |
| Onboarding & Auth | 22 | 19 | 86% |
| Home & Discovery | 33 | 31 | 94% |
| Restaurant & Menu | 22 | 22 | 100% |
| Cart & Checkout | 30 | 30 | 100% |
| Order Tracking | 22 | 18 | 82% |
| Reviews & Favorites | 16 | 15 | 94% |
| Profile & Settings | 19 | 16 | 84% |
| Notifications | 10 | 5 | 50% |
| Shared Widgets | 28 | 24 | 86% |
| Services & Providers | 19 | 19 | 100% |
| Testing | 10 | 0 | 0% |
| Platform Specific | 10 | 0 | 0% |
| **TOTAL** | **263** | **212** | **81%** |
