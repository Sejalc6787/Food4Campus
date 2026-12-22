import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import 'core/di/service_locator.dart';
import 'core/router/app_router.dart';
import 'core/services/meta_app_events_service.dart';
import 'core/storage/local_storage.dart';
import 'core/storage/secure_storage.dart';
import 'core/theme/app_theme.dart';
import 'core/utils/logger.dart';
import 'features/tenant/presentation/providers/tenant_providers.dart';
import 'features/auth/presentation/providers/auth_providers.dart';

void main() {
  runZonedGuarded(
    () async {
      WidgetsFlutterBinding.ensureInitialized();

      FlutterError.onError = (details) {
        FlutterError.presentError(details);
        AppLogger.error(
          'Flutter framework error',
          details.exception,
          details.stack,
        );
      };

      try {
        // Initialize services
        await ServiceLocator.init();
        await MetaAppEventsService.init();

        // Set preferred orientations
        await SystemChrome.setPreferredOrientations([
          DeviceOrientation.portraitUp,
          DeviceOrientation.portraitDown,
        ]);

        // Set system UI overlay style
        SystemChrome.setSystemUIOverlayStyle(
          const SystemUiOverlayStyle(
            statusBarColor: Colors.transparent,
            statusBarIconBrightness: Brightness.dark,
            statusBarBrightness: Brightness.light,
          ),
        );

        AppLogger.info('Food4Campus starting...');

        runApp(
          ProviderScope(
            overrides: [
              // Override the storage providers with initialized instances
              localStorageServiceProvider.overrideWithValue(
                ServiceLocator.localStorageService,
              ),
              secureStorageServiceProvider.overrideWithValue(
                ServiceLocator.secureStorageService,
              ),
            ],
            child: const DharfarApp(),
          ),
        );
      } catch (error, stackTrace) {
        AppLogger.fatal('Failed to start Food4Campus', error, stackTrace);
        runApp(_StartupErrorApp(error: error.toString()));
      }
    },
    (error, stackTrace) {
      AppLogger.fatal('Uncaught app error', error, stackTrace);
    },
  );
}

class DharfarApp extends ConsumerWidget {
  const DharfarApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tenantAsync = ref.watch(tenantConfigProvider);
    final router = ref.watch(appRouterProvider);
    ref.watch(socketInitProvider); // Keep socket connection alive

    return ScreenUtilInit(
      designSize: const Size(375, 812), // iPhone 13/14 design size
      minTextAdapt: true,
      splitScreenMode: true,
      builder: (context, child) {
        return tenantAsync.when(
          data: (tenant) => MaterialApp.router(
            title: tenant.name,
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light(tenant),
            themeMode: ThemeMode.light,
            routerConfig: router,
          ),
          loading: () => MaterialApp(
            debugShowCheckedModeBanner: false,
            home: const _SplashLoading(),
            theme: ThemeData.light(useMaterial3: true),
          ),
          error: (error, stack) => MaterialApp(
            debugShowCheckedModeBanner: false,
            home: _ErrorScreen(error: error.toString()),
            theme: ThemeData.light(useMaterial3: true),
          ),
        );
      },
    );
  }
}

class _SplashLoading extends StatelessWidget {
  const _SplashLoading();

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

class _ErrorScreen extends StatelessWidget {
  final String error;

  const _ErrorScreen({required this.error});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              Text(
                'Failed to load configuration',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 8),
              Text(error, textAlign: TextAlign.center),
            ],
          ),
        ),
      ),
    );
  }
}

class _StartupErrorApp extends StatelessWidget {
  final String error;

  const _StartupErrorApp({required this.error});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.light(useMaterial3: true),
      home: _ErrorScreen(error: error),
    );
  }
}
