import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_client.dart';
import '../../../core/storage/session_store.dart';
import '../../compliance/presentation/compliance_screen.dart';
import '../../dashboard/presentation/home_screen.dart';
import 'login_screen.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});
  static const route = '/';

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Future<void>(() async {
      final token = await ref.read(sessionStoreProvider).readToken();
      if (!mounted) return;
      if (token == null) {
        context.go(LoginScreen.route);
        return;
      }
      try {
        final response = await ref
            .read(apiClientProvider)
            .getJson('/delivery/profile');
        final partner = _map(_map(response['data'])['partner']);
        if (!mounted) return;
        context.go(
          partner['isActive'] == true && partner['isVerified'] == true
              ? HomeScreen.route
              : ComplianceScreen.route,
        );
      } catch (_) {
        await ref.read(sessionStoreProvider).clear();
        if (!mounted) return;
        context.go(LoginScreen.route);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(body: Center(child: CircularProgressIndicator()));
  }
}

Map<String, dynamic> _map(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : {};
