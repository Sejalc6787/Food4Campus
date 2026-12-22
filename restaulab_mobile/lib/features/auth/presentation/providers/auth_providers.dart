import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/repositories/auth_repository.dart';
import '../../../../core/network/api_response.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/di/service_locator.dart';
import '../../../../core/storage/local_storage.dart';
import '../../../../core/storage/secure_storage.dart';
import '../../../../core/utils/logger.dart';
import '../../../../core/services/socket_service.dart';
import '../../../../config/default_tenant.dart';

/// Auth State Model
class AuthState {
  final bool isAuthenticated;
  final bool isLoading;
  final String? userId;
  final String? phoneNumber;
  final String? error;
  final UserProfile? user;
  final bool isNewUser;
  final bool isGuest;

  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = false,
    this.userId,
    this.phoneNumber,
    this.error,
    this.user,
    this.isNewUser = false,
    this.isGuest = false,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? userId,
    String? phoneNumber,
    String? error,
    UserProfile? user,
    bool? isNewUser,
    bool? isGuest,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      userId: userId ?? this.userId,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      error: error, // Allow clearing error by passing null
      user: user ?? this.user,
      isNewUser: isNewUser ?? this.isNewUser,
      isGuest: isGuest ?? this.isGuest,
    );
  }
}

/// Auth State Provider - Checks initial auth state and syncs to AuthNotifier
/// This is the initial bootstrap check; after that, authNotifierProvider is the
/// single source of truth.
final authStateProvider = FutureProvider<AuthState>((ref) async {
  final secureStorage = ref.read(secureStorageServiceProvider);
  final localStorage = ref.read(localStorageServiceProvider);
  final repository = ref.read(authRepositoryProvider);

  try {
    final token = await secureStorage.getAccessToken();
    if (token != null) {
      // Validate token by fetching profile
      try {
        final user = await repository.getProfile();
        final authenticatedState = AuthState(
          isAuthenticated: true,
          user: user,
          userId: user.id,
          phoneNumber: user.phone,
        );

        // Sync to authNotifierProvider so the whole app uses one state
        ref
            .read(authNotifierProvider.notifier)
            .restoreSession(authenticatedState);

        return authenticatedState;
      } catch (e) {
        // Token invalid, clear it
        AppLogger.warning('Stored token invalid, clearing session', e);
        await secureStorage.clearTokens();
        await localStorage.setGuestMode(false);
        return const AuthState(isAuthenticated: false);
      }
    }
    final guestState = AuthState(isGuest: localStorage.isGuestMode);
    if (guestState.isGuest) {
      ref.read(authNotifierProvider.notifier).restoreSession(guestState);
    }
    return guestState;
  } catch (e, st) {
    AppLogger.error('Failed to check auth state', e, st);
    return const AuthState(isAuthenticated: false);
  }
});

/// Auth Notifier for managing auth actions
class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository _repository;
  final SecureStorageService _secureStorage;
  final LocalStorageService _localStorage;
  final DioClient _dioClient;

  AuthNotifier({
    required AuthRepository repository,
    required SecureStorageService secureStorage,
    required LocalStorageService localStorage,
    required DioClient dioClient,
  }) : _repository = repository,
       _secureStorage = secureStorage,
       _localStorage = localStorage,
       _dioClient = dioClient,
       super(const AuthState()) {
    // Wire the DioClient auth invalidation callback to force-logout
    _dioClient.onAuthInvalidated = _onAuthInvalidated;
  }

  /// Called by the DioClient interceptor when token refresh fails permanently
  void _onAuthInvalidated() {
    AppLogger.warning('Auth invalidated by interceptor — forcing logout state');
    _secureStorage.clearTokens();
    _localStorage.setGuestMode(false);
    if (mounted) {
      state = const AuthState(isAuthenticated: false);
    }
  }

  /// Restore a previously-authenticated session (called by authStateProvider on startup)
  void restoreSession(AuthState restoredState) {
    if (!mounted) return;
    state = restoredState;
  }

  /// Send OTP to phone number
  Future<bool> sendOtp(String phoneNumber) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _repository.sendOtp(phoneNumber);
      state = state.copyWith(
        isLoading: false,
        phoneNumber: phoneNumber,
        error: null,
      );
      return response.sent;
    } catch (e) {
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      state = state.copyWith(isLoading: false, error: errorMsg);
      return false;
    }
  }

  /// Verify OTP
  Future<bool> validateOtp(String otp, {required String phoneNumber}) async {
    final phone = phoneNumber.trim();
    if (phone.isEmpty) {
      state = state.copyWith(error: 'Phone number not set');
      return false;
    }

    state = state.copyWith(isLoading: true, phoneNumber: phone, error: null);

    try {
      await _repository.validateOtp(phone, otp);
      state = state.copyWith(isLoading: false, error: null);
      return true;
    } catch (e) {
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      state = state.copyWith(isLoading: false, error: errorMsg);
      return false;
    }
  }

  /// Verify OTP and create/login customer
  Future<bool> verifyOtp(
    String otp, {
    required String phoneNumber,
    String? password,
  }) async {
    final phone = phoneNumber.trim();
    if (phone.isEmpty) {
      state = state.copyWith(error: 'Phone number not set');
      return false;
    }

    state = state.copyWith(isLoading: true, phoneNumber: phone, error: null);

    try {
      final result = await _repository.verifyOtp(
        phone,
        otp,
        password: password,
      );

      // Save tokens
      await _secureStorage.saveTokens(
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      );
      await _localStorage.setGuestMode(false);
      await _localStorage.markPhoneSignedUp(phone);

      state = state.copyWith(
        isLoading: false,
        isAuthenticated: true,
        isGuest: false,
        phoneNumber: phone,
        userId: result.user.id,
        user: result.user,
        isNewUser: result.isNewUser,
        error: null,
      );
      return true;
    } catch (e) {
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      state = state.copyWith(isLoading: false, error: errorMsg);
      return false;
    }
  }

  /// Login for existing users with phone/password after first OTP signup
  Future<bool> loginWithPassword(String phoneNumber, String password) async {
    state = state.copyWith(
      isLoading: true,
      phoneNumber: phoneNumber,
      error: null,
    );
    try {
      final result = await _repository.loginCustomerWithPassword(
        phoneNumber,
        password,
      );

      await _secureStorage.saveTokens(
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      );
      await _localStorage.setGuestMode(false);
      await _localStorage.markPhoneSignedUp(phoneNumber);

      state = state.copyWith(
        isLoading: false,
        isAuthenticated: true,
        isGuest: false,
        userId: result.user.id,
        user: result.user,
        isNewUser: result.isNewUser,
        error: null,
      );
      return true;
    } catch (e) {
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      state = state.copyWith(isLoading: false, error: errorMsg);
      return false;
    }
  }

  /// Continue without logging in. Protected actions will still ask for login.
  Future<void> continueAsGuest() async {
    await _secureStorage.clearTokens();
    await _localStorage.setGuestMode(true);
    state = const AuthState(isGuest: true);
  }

  /// Update user profile
  Future<bool> updateProfile({
    String? name,
    String? email,
    String? avatar,
  }) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final updatedUser = await _repository.updateProfile(
        name: name,
        email: email,
        avatar: avatar,
      );

      state = state.copyWith(
        isLoading: false,
        user: updatedUser,
        isNewUser: false,
        error: null,
      );
      return true;
    } catch (e) {
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      state = state.copyWith(isLoading: false, error: errorMsg);
      return false;
    }
  }

  /// Get current user profile
  Future<void> refreshProfile() async {
    try {
      final user = await _repository.getProfile();
      state = state.copyWith(user: user);
    } catch (e) {
      AppLogger.error('Failed to refresh profile', e);
    }
  }

  /// Logout
  Future<void> logout() async {
    final refreshToken = await _secureStorage.getRefreshToken();
    state = const AuthState(isAuthenticated: false);
    await _localStorage.setGuestMode(false);
    await _secureStorage.clearTokens();

    if (refreshToken != null) {
      await _repository.logout(refreshToken);
    }
  }

  /// Clear error
  void clearError() {
    state = state.copyWith(error: null);
  }
}

/// Auth Notifier Provider
final authNotifierProvider = StateNotifierProvider<AuthNotifier, AuthState>((
  ref,
) {
  return AuthNotifier(
    repository: ref.read(authRepositoryProvider),
    secureStorage: ref.read(secureStorageServiceProvider),
    localStorage: ref.read(localStorageServiceProvider),
    dioClient: ref.read(dioClientProvider),
  );
});

/// Current User Provider
final currentUserProvider = Provider<UserProfile?>((ref) {
  return ref.watch(authNotifierProvider).user;
});

/// Onboarding Complete Provider
final onboardingCompleteProvider = FutureProvider<bool>((ref) async {
  final localStorage = ref.read(localStorageServiceProvider);
  return await localStorage.isOnboardingComplete();
});

/// Socket Provider - Manages Socket connection lifecycle based on auth state
final socketInitProvider = Provider<void>((ref) {
  final authState = ref.watch(authNotifierProvider);

  if (authState.isAuthenticated && authState.userId != null) {
    socketService.initSocket();
    socketService.joinRoom(authState.userId!);
    socketService.joinOrderRooms(
      tenantId: defaultTenant.tenantId,
      userId: authState.userId!,
      roles: const ['CUSTOMER'],
    );
  } else {
    if (authState.userId != null) {
      socketService.leaveRoom(authState.userId!);
    }
    socketService.dispose();
  }
});
