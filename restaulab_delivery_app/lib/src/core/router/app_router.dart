import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';
import '../../features/compliance/presentation/compliance_screen.dart';
import '../../features/dashboard/presentation/home_screen.dart';
import '../../features/earnings/presentation/earnings_screen.dart';
import '../../features/orders/presentation/order_detail_screen.dart';
import '../../features/orders/presentation/orders_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import 'delivery_shell.dart';

final appRouter = GoRouter(
  initialLocation: SplashScreen.route,
  routes: [
    GoRoute(
      path: SplashScreen.route,
      builder: (context, state) => const SplashScreen(),
    ),
    GoRoute(
      path: LoginScreen.route,
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: ComplianceScreen.route,
      builder: (context, state) => const ComplianceScreen(),
    ),
    ShellRoute(
      builder: (context, state, child) => DeliveryShell(child: child),
      routes: [
        GoRoute(
          path: HomeScreen.route,
          builder: (context, state) => const HomeScreen(),
        ),
        GoRoute(
          path: OrdersScreen.route,
          builder: (context, state) => const OrdersScreen(),
        ),
        GoRoute(
          path: '${OrdersScreen.route}/:id',
          builder: (context, state) =>
              OrderDetailScreen(orderId: state.pathParameters['id'] ?? ''),
        ),
        GoRoute(
          path: EarningsScreen.route,
          builder: (context, state) => const EarningsScreen(),
        ),
        GoRoute(
          path: ProfileScreen.route,
          builder: (context, state) => const ProfileScreen(),
        ),
      ],
    ),
  ],
);
