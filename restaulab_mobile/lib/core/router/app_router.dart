import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/providers/auth_providers.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/auth/presentation/screens/otp_screen.dart';
import '../../features/auth/presentation/screens/profile_setup_screen.dart';
import '../../features/onboarding/presentation/screens/onboarding_screen.dart';
import '../../features/home/presentation/screens/home_screen.dart';
import '../../features/home/presentation/screens/search_screen.dart';
import '../../features/home/presentation/screens/all_categories_screen.dart';
import '../../features/home/presentation/screens/category_items_screen.dart';
import '../../features/home/presentation/screens/notifications_screen.dart';
import '../../features/home/presentation/screens/location_selection_screen.dart';
import '../../features/home/presentation/screens/add_edit_address_screen.dart';
import '../../features/home/presentation/screens/service_unavailable_screen.dart';
import '../../features/restaurant/presentation/screens/restaurant_detail_screen.dart';
import '../../features/restaurant/presentation/screens/restaurant_search_screen.dart';
import '../../features/cart/presentation/screens/cart_screen.dart';
import '../../features/cart/presentation/screens/checkout_screen.dart';
import '../../features/cart/presentation/screens/coupon_list_screen.dart';
import '../../features/cart/presentation/screens/payment_methods_screen.dart';
import '../../features/cart/presentation/screens/add_card_screen.dart';
import '../../features/cart/presentation/screens/order_success_screen.dart';
import '../../features/cart/presentation/screens/payment_failed_screen.dart';
import '../../features/cart/presentation/providers/cart_providers.dart';
import '../../features/orders/presentation/screens/order_tracking_screen.dart';
import '../../features/orders/presentation/screens/order_history_screen.dart';
import '../../features/orders/presentation/screens/order_detail_screen.dart';
import '../../features/profile/presentation/screens/profile_screen.dart';
import '../../features/profile/presentation/screens/edit_profile_screen.dart';
import '../../features/profile/presentation/screens/addresses_screen.dart';
import '../../features/profile/presentation/screens/help_support_screen.dart';
import '../../features/profile/presentation/screens/about_screen.dart';
import '../../features/profile/presentation/screens/notification_settings_screen.dart';
import '../../features/reviews/presentation/screens/rate_order_screen.dart';
import '../../features/reviews/presentation/screens/my_reviews_screen.dart';
import '../../features/favorites/presentation/screens/favorites_screen.dart';
import '../../features/profile/presentation/screens/terms_screen.dart';
import '../../features/profile/presentation/screens/privacy_policy_screen.dart';
import '../../features/profile/presentation/screens/contact_screen.dart';
import '../../core/services/location_service.dart';
import '../utils/logger.dart';

// Route Names
abstract class RouteNames {
  static const splash = 'splash';
  static const onboarding = 'onboarding';
  static const login = 'login';
  static const otp = 'otp';
  static const profileSetup = 'profileSetup';
  static const home = 'home';
  static const search = 'search';
  static const locationSelection = 'locationSelection';
  static const allCategories = 'allCategories';
  static const categoryItems = 'categoryItems';
  static const restaurant = 'restaurant';
  static const restaurantSearch = 'restaurantSearch';
  static const menuItem = 'menuItem';
  static const cart = 'cart';
  static const checkout = 'checkout';
  static const coupons = 'coupons';
  static const paymentMethods = 'paymentMethods';
  static const addCard = 'addCard';
  static const orderSuccess = 'orderSuccess';
  static const paymentFailed = 'paymentFailed';
  static const orderTracking = 'orderTracking';
  static const orderHistory = 'orderHistory';
  static const orderDetails = 'orderDetails';
  static const rateOrder = 'rateOrder';
  static const profile = 'profile';
  static const editProfile = 'editProfile';
  static const addresses = 'addresses';
  static const addAddress = 'addAddress';
  static const editAddress = 'editAddress';
  static const favorites = 'favorites';
  static const myReviews = 'myReviews';
  static const notifications = 'notifications';
  static const notificationSettings = 'notificationSettings';
  static const help = 'help';
  static const about = 'about';
  static const terms = 'terms';
  static const privacy = 'privacy';
  static const contact = 'contact';
  static const serviceUnavailable = 'serviceUnavailable';
}

// Route Paths
abstract class RoutePaths {
  static const splash = '/';
  static const onboarding = '/onboarding';
  static const login = '/login';
  static const otp = '/otp';
  static const profileSetup = '/profile-setup';
  static const home = '/home';
  static const search = '/search';
  static const locationSelection = '/location';
  static const serviceUnavailable = '/service-unavailable';
  static const allCategories = '/categories';
  static const categoryItems = '/categories/:id/items';
  static const restaurant = '/restaurant/:id';
  static const restaurantSearch = '/restaurant/:id/search';
  static const menuItem = '/restaurant/:restaurantId/item/:itemId';
  static const cart = '/cart';
  static const checkout = '/checkout';
  static const coupons = '/coupons';
  static const paymentMethods = '/payment-methods';
  static const addCard = '/add-card';
  static const orderSuccess = '/order-success/:orderId';
  static const paymentFailed = '/payment-failed';
  static const orderTracking = '/order/:orderId/track';
  static const orderHistory = '/orders';
  static const orderDetails = '/order/:orderId';
  static const rateOrder = '/order/:orderId/rate';
  static const profile = '/profile';
  static const editProfile = '/profile/edit';
  static const addresses = '/addresses';
  static const addAddress = '/addresses/add';
  static const editAddress = '/addresses/:id/edit';
  static const favorites = '/favorites';
  static const myReviews = '/reviews';
  static const notifications = '/notifications';
  static const notificationSettings = '/notification-settings';
  static const help = '/help';
  static const about = '/about';
  static const terms = '/terms';
  static const privacy = '/privacy';
  static const contact = '/contact';
}

/// Listenable that notifies GoRouter to re-evaluate its redirect.
/// We fire this only when the authentication status *actually* changes
/// (logged-in ↔ logged-out), NOT on every intermediate state update
/// (like setting phoneNumber or isLoading).
class _AuthRefreshNotifier extends ChangeNotifier {
  bool _couldUseApp = false;

  void forceRefresh() => notifyListeners();

  void update(AuthState authState) {
    final canUseApp = authState.isAuthenticated || authState.isGuest;
    if (canUseApp != _couldUseApp) {
      _couldUseApp = canUseApp;
      notifyListeners();
    }
  }
}

/// App Router Provider
final appRouterProvider = Provider<GoRouter>((ref) {
  final refreshNotifier = _AuthRefreshNotifier();

  // Listen (not watch!) to auth changes — only trigger redirect on login/logout
  ref.listen<AuthState>(authNotifierProvider, (_, next) {
    refreshNotifier.update(next);
  });

  // Also listen to the bootstrap provider for initial auth check
  ref.listen<AsyncValue<AuthState>>(authStateProvider, (_, next) {
    final s = next.valueOrNull;
    if (s != null) refreshNotifier.update(s);
  });

  return GoRouter(
    initialLocation: RoutePaths.splash,
    debugLogDiagnostics: true,
    observers: [_RouterObserver()],
    refreshListenable: refreshNotifier,

    // Redirect logic
    redirect: (context, state) {
      // READ (not watch) the current state at redirect time
      final liveAuthState = ref.read(authNotifierProvider);
      final isLoggedIn = liveAuthState.isAuthenticated;
      final isGuest = liveAuthState.isGuest;
      final canUseApp = isLoggedIn || isGuest;

      final loggingIn =
          state.matchedLocation == RoutePaths.login ||
          state.matchedLocation == RoutePaths.otp;
      final onSplash = state.matchedLocation == RoutePaths.splash;
      final onProfileSetup = state.matchedLocation == RoutePaths.profileSetup;
      final route = state.matchedLocation;
      final guestBlocked =
          route == RoutePaths.checkout ||
          route == RoutePaths.paymentMethods ||
          route == RoutePaths.addCard ||
          route == RoutePaths.orderHistory ||
          route.startsWith('/order/') ||
          route == RoutePaths.profile ||
          route == RoutePaths.editProfile ||
          route == RoutePaths.addresses ||
          route == RoutePaths.addAddress ||
          route.startsWith('/addresses/') ||
          route == RoutePaths.favorites ||
          route == RoutePaths.myReviews ||
          route == RoutePaths.notifications ||
          route == RoutePaths.notificationSettings;

      // Don't redirect from splash until we know state
      if (onSplash) return null;

      // Don't redirect during profile setup (new user flow)
      if (onProfileSetup && isLoggedIn) return null;

      if (isGuest && guestBlocked) {
        return RoutePaths.login;
      }

      // Not logged in and not on login/otp
      if (!canUseApp && !loggingIn) {
        return RoutePaths.login;
      }

      // Logged in and trying to go to login
      if (isLoggedIn && loggingIn) {
        return RoutePaths.home;
      }

      return null;
    },

    routes: [
      // Splash
      GoRoute(
        path: RoutePaths.splash,
        name: RouteNames.splash,
        builder: (context, state) => const _SplashScreen(),
      ),

      // Onboarding
      GoRoute(
        path: RoutePaths.onboarding,
        name: RouteNames.onboarding,
        builder: (context, state) => const OnboardingScreen(),
      ),

      // Auth
      GoRoute(
        path: RoutePaths.login,
        name: RouteNames.login,
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: RoutePaths.otp,
        name: RouteNames.otp,
        builder: (context, state) {
          final phone = state.extra as String? ?? '';
          return OtpScreen(phoneNumber: phone);
        },
      ),

      // Profile Setup (after OTP verification for new users)
      GoRoute(
        path: RoutePaths.profileSetup,
        name: RouteNames.profileSetup,
        builder: (context, state) => const ProfileSetupScreen(),
      ),

      // Location Selection
      GoRoute(
        path: RoutePaths.locationSelection,
        name: RouteNames.locationSelection,
        builder: (context, state) => const LocationSelectionScreen(),
      ),

      // Main App (Shell route for bottom nav)
      ShellRoute(
        builder: (context, state, child) {
          return _MainShell(child: child);
        },
        routes: [
          GoRoute(
            path: RoutePaths.home,
            name: RouteNames.home,
            builder: (context, state) => const HomeScreen(),
          ),
          GoRoute(
            path: RoutePaths.search,
            name: RouteNames.search,
            builder: (context, state) => const SearchScreen(),
          ),
          GoRoute(
            path: RoutePaths.allCategories,
            name: RouteNames.allCategories,
            builder: (context, state) => const AllCategoriesScreen(),
          ),
          GoRoute(
            path: RoutePaths.categoryItems,
            name: RouteNames.categoryItems,
            builder: (context, state) {
              final id = state.pathParameters['id']!;
              final name = state.uri.queryParameters['name'] ?? id;
              return CategoryItemsScreen(categoryId: id, categoryName: name);
            },
          ),
          GoRoute(
            path: RoutePaths.orderHistory,
            name: RouteNames.orderHistory,
            builder: (context, state) => const OrderHistoryScreen(),
          ),
          GoRoute(
            path: RoutePaths.cart,
            name: RouteNames.cart,
            builder: (context, state) => const CartScreen(),
          ),
          GoRoute(
            path: RoutePaths.profile,
            name: RouteNames.profile,
            builder: (context, state) => const ProfileScreen(),
          ),
        ],
      ),

      // Restaurant
      GoRoute(
        path: RoutePaths.restaurant,
        name: RouteNames.restaurant,
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return RestaurantDetailScreen(restaurantId: id);
        },
      ),

      // Restaurant Search
      GoRoute(
        path: RoutePaths.restaurantSearch,
        name: RouteNames.restaurantSearch,
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return RestaurantSearchScreen(restaurantId: id);
        },
      ),

      // Menu Item
      GoRoute(
        path: RoutePaths.menuItem,
        name: RouteNames.menuItem,
        builder: (context, state) {
          final restaurantId = state.pathParameters['restaurantId']!;
          return RestaurantDetailScreen(restaurantId: restaurantId);
        },
      ),

      // Checkout
      GoRoute(
        path: RoutePaths.checkout,
        name: RouteNames.checkout,
        builder: (context, state) => const CheckoutScreen(),
      ),

      // Coupons
      GoRoute(
        path: RoutePaths.coupons,
        name: RouteNames.coupons,
        builder: (context, state) => const CouponListScreen(),
      ),

      // Payment Methods
      GoRoute(
        path: RoutePaths.paymentMethods,
        name: RouteNames.paymentMethods,
        builder: (context, state) => const PaymentMethodsScreen(),
      ),

      // Add Card
      GoRoute(
        path: RoutePaths.addCard,
        name: RouteNames.addCard,
        builder: (context, state) => const AddCardScreen(),
      ),

      // Order Success
      GoRoute(
        path: RoutePaths.orderSuccess,
        name: RouteNames.orderSuccess,
        builder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          final extra = state.extra as Map<String, dynamic>?;
          return OrderSuccessScreen(
            orderId: orderId,
            orderNumber: extra?['orderNumber'] as String?,
            restaurantName:
                extra?['restaurantName'] as String? ?? 'Food4Campus Restaurant',
            orderItemsLabel: extra?['orderItemsLabel'] as String?,
          );
        },
      ),

      // Payment Failed
      GoRoute(
        path: RoutePaths.paymentFailed,
        name: RouteNames.paymentFailed,
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>?;
          return PaymentFailedScreen(
            amount: (extra?['amount'] as num?)?.toDouble() ?? 0.0,
            orderId: extra?['orderId'] as String? ?? '',
            reason: extra?['reason'] as String?,
          );
        },
      ),

      // Order Tracking
      GoRoute(
        path: RoutePaths.orderTracking,
        name: RouteNames.orderTracking,
        builder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          return OrderTrackingScreen(orderId: orderId);
        },
      ),

      // Order Details
      GoRoute(
        path: RoutePaths.orderDetails,
        name: RouteNames.orderDetails,
        builder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          return OrderDetailScreen(orderId: orderId);
        },
      ),

      // Rate Order
      GoRoute(
        path: RoutePaths.rateOrder,
        name: RouteNames.rateOrder,
        builder: (context, state) {
          final orderId = state.pathParameters['orderId']!;
          return RateOrderScreen(orderId: orderId);
        },
      ),

      // Profile Edit
      GoRoute(
        path: RoutePaths.editProfile,
        name: RouteNames.editProfile,
        builder: (context, state) => const EditProfileScreen(),
      ),

      // Addresses
      GoRoute(
        path: RoutePaths.addresses,
        name: RouteNames.addresses,
        builder: (context, state) => const AddressesScreen(),
      ),
      GoRoute(
        path: RoutePaths.addAddress,
        name: RouteNames.addAddress,
        builder: (context, state) {
          final location = state.extra as LocationData?;
          return AddEditAddressScreen(initialLocation: location);
        },
      ),
      GoRoute(
        path: RoutePaths.editAddress,
        name: RouteNames.editAddress,
        builder: (context, state) {
          final id = state.pathParameters['id']!;
          return AddEditAddressScreen(addressId: id);
        },
      ),

      // Favorites
      GoRoute(
        path: RoutePaths.favorites,
        name: RouteNames.favorites,
        builder: (context, state) => const FavoritesScreen(),
      ),

      // My Reviews
      GoRoute(
        path: RoutePaths.myReviews,
        name: RouteNames.myReviews,
        builder: (context, state) => const MyReviewsScreen(),
      ),

      // Notifications
      GoRoute(
        path: RoutePaths.notifications,
        name: RouteNames.notifications,
        builder: (context, state) => const NotificationsScreen(),
      ),

      // Notification Settings
      GoRoute(
        path: RoutePaths.notificationSettings,
        name: RouteNames.notificationSettings,
        builder: (context, state) => const NotificationSettingsScreen(),
      ),

      // Help
      GoRoute(
        path: RoutePaths.help,
        name: RouteNames.help,
        builder: (context, state) => const HelpSupportScreen(),
      ),

      // About
      GoRoute(
        path: RoutePaths.about,
        name: RouteNames.about,
        builder: (context, state) => const AboutScreen(),
      ),
      GoRoute(
        path: RoutePaths.terms,
        name: RouteNames.terms,
        builder: (context, state) => const TermsScreen(),
      ),
      GoRoute(
        path: RoutePaths.privacy,
        name: RouteNames.privacy,
        builder: (context, state) => const PrivacyPolicyScreen(),
      ),
      GoRoute(
        path: RoutePaths.contact,
        name: RouteNames.contact,
        builder: (context, state) => const ContactScreen(),
      ),
      GoRoute(
        path: RoutePaths.serviceUnavailable,
        name: RouteNames.serviceUnavailable,
        builder: (context, state) => const ServiceUnavailableScreen(),
      ),
    ],

    errorBuilder: (context, state) => _ErrorScreen(error: state.error),
  );
});

/// Router observer for logging
class _RouterObserver extends NavigatorObserver {
  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    AppLogger.info('ROUTE: Push ${route.settings.name}');
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    AppLogger.info('ROUTE: Pop ${route.settings.name}');
  }
}

/// Main shell with bottom navigation
class _MainShell extends ConsumerWidget {
  final Widget child;

  const _MainShell({required this.child});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cartItems = ref.watch(cartItemCountProvider);
    final authState = ref.watch(authNotifierProvider);

    return Scaffold(
      body: child,
      bottomNavigationBar: BottomNavigationBar(
        backgroundColor: Colors.white,
        currentIndex: _calculateSelectedIndex(context),
        onTap: (index) => _onItemTapped(context, index, authState),
        type: BottomNavigationBarType.fixed,
        selectedItemColor: Colors.orange.shade600,
        unselectedItemColor: Colors.grey.shade400,
        showUnselectedLabels: true,
        selectedLabelStyle: const TextStyle(fontWeight: FontWeight.w800),
        unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w700),
        items: [
          const BottomNavigationBarItem(
            icon: Icon(Icons.home_outlined),
            activeIcon: Icon(Icons.home),
            label: 'Home',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.search_outlined),
            activeIcon: Icon(Icons.search),
            label: 'Search',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.receipt_long_outlined),
            activeIcon: Icon(Icons.receipt_long),
            label: 'Orders',
          ),
          BottomNavigationBarItem(
            icon: _CartNavIcon(
              icon: Icons.shopping_cart_outlined,
              count: cartItems,
            ),
            activeIcon: _CartNavIcon(
              icon: Icons.shopping_cart,
              count: cartItems,
            ),
            label: 'Cart',
          ),
          const BottomNavigationBarItem(
            icon: Icon(Icons.settings_outlined),
            activeIcon: Icon(Icons.settings),
            label: 'Account',
          ),
        ],
      ),
    );
  }

  int _calculateSelectedIndex(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    if (location.startsWith('/home')) return 0;
    if (location.startsWith('/search')) return 1;
    if (location.startsWith('/orders')) return 2;
    if (location.startsWith('/cart')) return 3;
    if (location.startsWith('/profile')) return 4;
    return 0;
  }

  void _onItemTapped(BuildContext context, int index, AuthState authState) {
    switch (index) {
      case 0:
        context.goNamed(RouteNames.home);
        break;
      case 1:
        context.goNamed(RouteNames.search);
        break;
      case 2:
        if (!authState.isAuthenticated) {
          _showLoginRequired(context);
          return;
        }
        context.goNamed(RouteNames.orderHistory);
        break;
      case 3:
        context.goNamed(RouteNames.cart);
        break;
      case 4:
        if (!authState.isAuthenticated) {
          _showLoginRequired(context);
          return;
        }
        context.goNamed(RouteNames.profile);
        break;
    }
  }

  void _showLoginRequired(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('You need to login to the app first')),
    );
    context.goNamed(RouteNames.login);
  }
}

class _CartNavIcon extends StatelessWidget {
  final IconData icon;
  final int count;

  const _CartNavIcon({required this.icon, required this.count});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 30,
      height: 28,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          Icon(icon),
          if (count > 0)
            Positioned(
              top: -3,
              right: -4,
              child: Container(
                constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                padding: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  color: Colors.red.shade600,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: Colors.white, width: 1.5),
                ),
                alignment: Alignment.center,
                child: Text(
                  count > 99 ? '99+' : '$count',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 9,
                    fontWeight: FontWeight.w800,
                    height: 1,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Error screen
class _ErrorScreen extends StatelessWidget {
  final Exception? error;

  const _ErrorScreen({this.error});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.red),
            const SizedBox(height: 16),
            Text(
              'Page not found',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 8),
            Text(error?.toString() ?? 'The requested page does not exist.'),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => context.goNamed(RouteNames.home),
              child: const Text('Go Home'),
            ),
          ],
        ),
      ),
    );
  }
}

/// Splash screen with auto-navigation
class _SplashScreen extends ConsumerStatefulWidget {
  const _SplashScreen();

  @override
  ConsumerState<_SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<_SplashScreen> {
  @override
  void initState() {
    super.initState();
    _navigateAfterDelay();
  }

  Future<void> _navigateAfterDelay() async {
    await Future.delayed(const Duration(seconds: 2));
    if (!mounted) return;

    // Check both providers — authNotifierProvider is live source of truth
    final liveAuth = ref.read(authNotifierProvider);
    final initialAuth = ref.read(authStateProvider);
    // If the notifier has been populated (session restored or login), use it
    final canUseApp =
        liveAuth.isAuthenticated ||
        liveAuth.isGuest ||
        (initialAuth.valueOrNull?.isAuthenticated ?? false) ||
        (initialAuth.valueOrNull?.isGuest ?? false);

    if (!canUseApp) {
      context.goNamed(RouteNames.login);
    } else {
      context.goNamed(RouteNames.home);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F6FF),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Image.asset(
                'assets/branding/food4campus_logo_concept.png',
                width: 108,
                height: 108,
                fit: BoxFit.cover,
              ),
            ),
            const SizedBox(height: 18),
            RichText(
              text: const TextSpan(
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                ),
                children: [
                  TextSpan(
                    text: 'Food',
                    style: TextStyle(color: Color(0xFF101B4D)),
                  ),
                  TextSpan(
                    text: '4',
                    style: TextStyle(color: Color(0xFFFF8A3D)),
                  ),
                  TextSpan(
                    text: 'Campus',
                    style: TextStyle(color: Color(0xFF101B4D)),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
