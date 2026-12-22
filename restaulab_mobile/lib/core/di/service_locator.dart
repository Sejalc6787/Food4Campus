import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../network/dio_client.dart';
import '../storage/secure_storage.dart';
import '../storage/local_storage.dart';
import '../utils/logger.dart';

/// Service Locator for dependency injection
/// Initializes all core services before app starts
class ServiceLocator {
  ServiceLocator._();

  static late final SharedPreferences _prefs;
  static late final FlutterSecureStorage _secureStorage;
  static late final DioClient _dioClient;
  static late final SecureStorageService _secureStorageService;
  static late final LocalStorageService _localStorageService;

  static SharedPreferences get prefs => _prefs;
  static FlutterSecureStorage get secureStorage => _secureStorage;
  static DioClient get dioClient => _dioClient;
  static SecureStorageService get secureStorageService => _secureStorageService;
  static LocalStorageService get localStorageService => _localStorageService;

  /// Initialize all services
  static Future<void> init() async {
    AppLogger.info('Initializing services...');

    // Initialize Hive
    await Hive.initFlutter();
    // Open persisted boxes upfront so providers can read them synchronously
    await Hive.openBox('cart_box');
    AppLogger.debug('Hive initialized (cart_box opened)');

    // Initialize SharedPreferences
    _prefs = await SharedPreferences.getInstance();
    AppLogger.debug('SharedPreferences initialized');

    // Initialize Secure Storage
    _secureStorage = const FlutterSecureStorage(
      aOptions: AndroidOptions(encryptedSharedPreferences: true),
      iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock),
    );
    _secureStorageService = SecureStorageService(_secureStorage);
    AppLogger.debug('Secure storage initialized');

    // Initialize Local Storage
    _localStorageService = LocalStorageService(_prefs);
    AppLogger.debug('Local storage initialized');

    // Initialize Dio Client
    _dioClient = DioClient(secureStorageService: _secureStorageService);
    AppLogger.debug('Dio client initialized');

    AppLogger.info('All services initialized successfully');
  }

  /// Clean up resources
  static Future<void> dispose() async {
    await Hive.close();
  }
}

// ── Riverpod Providers ────────────────────────────────────────

/// Dio Client Provider
final dioClientProvider = Provider<DioClient>((ref) {
  return ServiceLocator.dioClient;
});

/// Secure Storage Service Provider (also exported from secure_storage.dart)
final secureStorageProvider = Provider<SecureStorageService>((ref) {
  return ServiceLocator.secureStorageService;
});

/// Local Storage Service Provider (also exported from local_storage.dart)
final localStorageProvider = Provider<LocalStorageService>((ref) {
  return ServiceLocator.localStorageService;
});
