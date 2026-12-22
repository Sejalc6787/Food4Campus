import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/api_response.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../../../cart/data/models/address_model.dart';
import '../../data/repositories/profile_repository.dart';

export '../../../cart/data/models/address_model.dart';

/// Addresses State
class AddressesState {
  final List<Address> addresses;
  final bool isLoading;
  final String? error;

  const AddressesState({
    this.addresses = const [],
    this.isLoading = false,
    this.error,
  });

  AddressesState copyWith({
    List<Address>? addresses,
    bool? isLoading,
    String? error,
  }) {
    return AddressesState(
      addresses: addresses ?? this.addresses,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

/// Addresses Notifier
class AddressesNotifier extends StateNotifier<AddressesState> {
  final ProfileRepository _repository;

  AddressesNotifier({required ProfileRepository repository})
    : _repository = repository,
      super(const AddressesState());

  /// Load addresses
  Future<void> loadAddresses() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final addresses = await _repository.getAddresses();
      state = state.copyWith(addresses: addresses, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  /// Add address
  Future<bool> addAddress({
    required String label,
    required String address,
    required String city,
    required String stateStr,
    required String pincode,
    String? landmark,
    double? latitude,
    double? longitude,
    bool isDefault = false,
  }) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final newAddress = await _repository.addAddress(
        label: label,
        address: address,
        city: city,
        state: stateStr,
        pincode: pincode,
        landmark: landmark,
        latitude: latitude,
        longitude: longitude,
        isDefault: isDefault,
      );
      state = state.copyWith(
        addresses: [
          if (newAddress.isDefault)
            ...state.addresses.map(
              (a) => Address(
                id: a.id,
                label: a.label,
                address: a.address,
                city: a.city,
                state: a.state,
                pincode: a.pincode,
                landmark: a.landmark,
                isDefault: false,
                latitude: a.latitude,
                longitude: a.longitude,
              ),
            )
          else
            ...state.addresses,
          newAddress,
        ],
        isLoading: false,
      );
      return true;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }

  /// Delete address
  Future<bool> deleteAddress(String id) async {
    try {
      await _repository.deleteAddress(id);
      state = state.copyWith(
        addresses: state.addresses.where((a) => a.id != id).toList(),
      );
      return true;
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }

  /// Set default address
  Future<void> setDefault(String id) async {
    try {
      await _repository.setDefaultAddress(id);
      state = state.copyWith(
        addresses: state.addresses.map((a) {
          return Address(
            id: a.id,
            label: a.label,
            address: a.address,
            city: a.city,
            state: a.state,
            pincode: a.pincode,
            landmark: a.landmark,
            isDefault: a.id == id,
            latitude: a.latitude,
            longitude: a.longitude,
          );
        }).toList(),
      );
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }
}

/// Addresses Notifier Provider
final addressesNotifierProvider =
    StateNotifierProvider<AddressesNotifier, AddressesState>((ref) {
      return AddressesNotifier(repository: ref.read(profileRepositoryProvider));
    });

/// Default Address Provider
final defaultAddressProvider = Provider<Address?>((ref) {
  final state = ref.watch(addressesNotifierProvider);
  try {
    return state.addresses.firstWhere((a) => a.isDefault);
  } catch (_) {
    return state.addresses.isNotEmpty ? state.addresses.first : null;
  }
});

/// Notifications Provider (from API)
final notificationsProvider = FutureProvider<List<Map<String, dynamic>>>((
  ref,
) async {
  final repository = ref.read(profileRepositoryProvider);
  return await repository.getNotifications();
});

/// Unread notification count — drives the red badge dot
final unreadNotificationCountProvider = Provider<int>((ref) {
  final asyncNotifs = ref.watch(notificationsProvider);
  return asyncNotifs.when(
    data: (list) => list.where((n) => n['isRead'] == false).length,
    loading: () => 0,
    error: (_, __) => 0,
  );
});

/// User Profile Display Provider — reads from auth state
final userProfileDisplayProvider = Provider<UserProfile?>((ref) {
  return ref.watch(currentUserProvider);
});
