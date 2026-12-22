import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Local Storage Service Provider
/// Initialize with ServiceLocator before use
final localStorageServiceProvider = Provider<LocalStorageService>((ref) {
  throw UnimplementedError(
    'LocalStorageService must be overridden in ProviderScope',
  );
});

/// Local storage keys
abstract class LocalStorageKeys {
  static const String hasSeenOnboarding = 'has_seen_onboarding';
  static const String selectedLanguage = 'selected_language';
  static const String lastSelectedAddress = 'last_selected_address';
  static const String recentSearches = 'recent_searches';
  static const String tenantId = 'tenant_id';
  static const String guestMode = 'guest_mode';
  static const String isGoldMember = 'is_gold_member';
  static const String favoriteItems = 'favorite_items';
  static const String signedUpPhones = 'signed_up_phones';
}

/// Local storage service for non-sensitive app data
class LocalStorageService {
  final SharedPreferences _prefs;

  LocalStorageService(this._prefs);

  // ── Onboarding ────────────────────────────────────────────

  bool get hasSeenOnboarding =>
      _prefs.getBool(LocalStorageKeys.hasSeenOnboarding) ?? true;

  Future<void> setHasSeenOnboarding(bool value) =>
      _prefs.setBool(LocalStorageKeys.hasSeenOnboarding, value);

  // ── Language ──────────────────────────────────────────────

  String get selectedLanguage =>
      _prefs.getString(LocalStorageKeys.selectedLanguage) ?? 'en';

  Future<void> setSelectedLanguage(String value) =>
      _prefs.setString(LocalStorageKeys.selectedLanguage, value);

  // ── Guest Mode ────────────────────────────────────────────

  bool get isGuestMode => _prefs.getBool(LocalStorageKeys.guestMode) ?? false;

  Future<void> setGuestMode(bool value) =>
      _prefs.setBool(LocalStorageKeys.guestMode, value);

  // ── Dharfar Gold ───────────────────────────────────────────

  bool get isGoldMember =>
      _prefs.getBool(LocalStorageKeys.isGoldMember) ?? false;

  Future<void> setGoldMember(bool value) =>
      _prefs.setBool(LocalStorageKeys.isGoldMember, value);

  // ── Address ───────────────────────────────────────────────

  String? get lastSelectedAddress =>
      _prefs.getString(LocalStorageKeys.lastSelectedAddress);

  Future<void> setLastSelectedAddress(String? value) {
    if (value == null) {
      return _prefs.remove(LocalStorageKeys.lastSelectedAddress);
    }
    return _prefs.setString(LocalStorageKeys.lastSelectedAddress, value);
  }

  // ── Recent Searches ───────────────────────────────────────

  List<String> get recentSearches =>
      _prefs.getStringList(LocalStorageKeys.recentSearches) ?? [];

  Future<void> addRecentSearch(String search) async {
    final searches = recentSearches;
    searches.remove(search);
    searches.insert(0, search);
    if (searches.length > 10) {
      searches.removeLast();
    }
    await _prefs.setStringList(LocalStorageKeys.recentSearches, searches);
  }

  Future<void> clearRecentSearches() =>
      _prefs.remove(LocalStorageKeys.recentSearches);

  // ── Favorite Items ────────────────────────────────────────

  List<String> get favoriteItems =>
      _prefs.getStringList(LocalStorageKeys.favoriteItems) ?? [];

  Future<void> setFavoriteItems(List<String> value) =>
      _prefs.setStringList(LocalStorageKeys.favoriteItems, value);

  // ── Tenant ────────────────────────────────────────────────

  String? get tenantId => _prefs.getString(LocalStorageKeys.tenantId);

  Future<String?> getTenantId() async => tenantId;

  Future<void> setTenantId(String value) =>
      _prefs.setString(LocalStorageKeys.tenantId, value);

  // ── Onboarding Async ──────────────────────────────────────

  Future<bool> isOnboardingComplete() async => hasSeenOnboarding;

  Future<void> setOnboardingComplete() => setHasSeenOnboarding(true);

  // ── Signed Up Phones (for first-time signup check) ─────────
  List<String> get signedUpPhoneNumbers =>
      _prefs.getStringList(LocalStorageKeys.signedUpPhones) ?? [];

  Future<void> markPhoneSignedUp(String phone) async {
    final clean = phone.replaceAll(RegExp(r'\D'), '');
    if (clean.isEmpty) return;
    final list = List<String>.from(signedUpPhoneNumbers);
    if (!list.contains(clean)) {
      list.add(clean);
      await _prefs.setStringList(LocalStorageKeys.signedUpPhones, list);
    }
  }

  bool isPhoneSignedUp(String phone) {
    final clean = phone.replaceAll(RegExp(r'\D'), '');
    return signedUpPhoneNumbers.contains(clean);
  }

  // ── Generic Methods ───────────────────────────────────────

  Future<bool> clear() => _prefs.clear();
}
