import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/alerts/new_order_alert_service.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/api_client.dart';
import '../../../core/realtime/delivery_realtime_service.dart';
import '../../../core/storage/session_store.dart';
import '../../dashboard/domain/delivery_partner.dart';
import '../../orders/domain/delivery_order.dart';

final deliveryRepositoryProvider = Provider(
  (ref) => DeliveryRepository(
    ref.watch(apiClientProvider),
    ref.watch(sessionStoreProvider),
  ),
);
final deliveryStateProvider =
    StateNotifierProvider<DeliveryController, DeliveryState>((ref) {
      return DeliveryController(
        ref.watch(deliveryRepositoryProvider),
        ref.watch(deliveryRealtimeServiceProvider),
      );
    });

const Object _unset = Object();

class DeliveryState {
  const DeliveryState({
    required this.partner,
    required this.orders,
    this.isLoading = false,
    this.error,
  });

  final DeliveryPartner partner;
  final List<DeliveryOrder> orders;
  final bool isLoading;
  final String? error;

  List<DeliveryOrder> get available => orders
      .where((order) => order.status == DeliveryOrderStatus.available)
      .toList();
  List<DeliveryOrder> get active =>
      orders.where((order) => order.isActive).toList();
  List<DeliveryOrder> get history => orders
      .where((order) => order.status == DeliveryOrderStatus.delivered)
      .toList();

  DeliveryState copyWith({
    DeliveryPartner? partner,
    List<DeliveryOrder>? orders,
    bool? isLoading,
    Object? error = _unset,
  }) {
    return DeliveryState(
      partner: partner ?? this.partner,
      orders: orders ?? this.orders,
      isLoading: isLoading ?? this.isLoading,
      error: identical(error, _unset) ? this.error : error as String?,
    );
  }
}

class DeliveryRepository {
  const DeliveryRepository(this._apiClient, this._sessionStore);

  final ApiClient _apiClient;
  final SessionStore _sessionStore;

  Future<DeliveryState> load() async {
    final profile = await _apiClient.getJson('/delivery/profile');
    final localName = await _sessionStore.readName();
    final syncedProfile = await _syncProfileNameIfNeeded(profile, localName);
    final results = await Future.wait<Map<String, dynamic>>([
      _apiClient.getJson('/delivery/orders', query: {'scope': 'available'}),
      _apiClient.getJson('/delivery/orders', query: {'scope': 'active'}),
      _apiClient.getJson('/delivery/orders', query: {'scope': 'history'}),
      _apiClient.getJson('/delivery/earnings'),
    ]);
    return _fromApi(
      syncedProfile,
      results[0],
      results[1],
      results[2],
      results[3],
      localName,
    );
  }

  Future<Map<String, dynamic>> _syncProfileNameIfNeeded(
    Map<String, dynamic> profile,
    String? localName,
  ) async {
    final cleanLocalName = _cleanText(localName);
    if (cleanLocalName == null) return profile;

    final data = _map(profile['data']);
    final partner = _map(data['partner']);
    final phone = _cleanText(partner['phone']) ?? '';
    final serverName = _cleanText(partner['name']);
    if (serverName != null && serverName != phone) return profile;

    try {
      final response = await _apiClient.patchJson(
        '/delivery/profile',
        body: {'name': cleanLocalName},
      );
      final updatedPartner = _map(_map(response['data'])['partner']);
      if (updatedPartner.isEmpty) return profile;
      return {
        ...profile,
        'data': {
          ...data,
          'partner': {...partner, ...updatedPartner},
        },
      };
    } catch (_) {
      return profile;
    }
  }

  Future<void> setOnline(bool online) async {
    if (online) {
      final position = await _currentPosition(
        requirePermission: true,
        requireService: true,
      );
      if (position == null) {
        throw Exception(
          'Location permission is required to go online and receive orders.',
        );
      }
      await _postLocation(position);
    }
    await _apiClient.postJson(
      '/delivery/status',
      body: {'status': online ? 'online' : 'offline'},
    );
  }

  Future<void> sendLocationPing() async {
    final position = await _currentPosition();
    if (position == null) return;

    await _postLocation(position);
  }

  Future<void> _postLocation(Position position) async {
    await _apiClient.postJson(
      '/delivery/location',
      body: {
        'latitude': position.latitude,
        'longitude': position.longitude,
        'accuracy': position.accuracy,
        if (!position.heading.isNaN) 'heading': position.heading,
        if (!position.speed.isNaN) 'speed': position.speed,
      },
    );
  }

  Future<void> accept(String id) async {
    await _apiClient.postJson('/delivery/orders/$id/accept');
  }

  Future<void> reject(String id, String reason) async {
    await _apiClient.postJson(
      '/delivery/orders/$id/reject',
      body: {'reason': reason},
    );
  }

  Future<void> updateOrder(
    String id,
    String status, {
    String? otp,
    String? paymentCollectionMethod,
  }) async {
    await _apiClient.patchJson(
      '/delivery/orders/$id/status',
      body: {
        'status': status,
        if (otp != null) 'otp': otp,
        if (paymentCollectionMethod != null)
          'paymentCollectionMethod': paymentCollectionMethod,
      },
    );
  }

  Future<void> withdraw(double amount) async {
    await _apiClient.postJson(
      '/delivery/earnings/withdraw',
      body: {'amount': amount},
    );
  }

  Future<Position?> _currentPosition({
    bool requirePermission = false,
    bool requireService = false,
  }) async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      if (requireService) {
        throw Exception('Turn on device location to go online.');
      }
      return null;
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      if (requirePermission) {
        throw Exception('Allow location permission to go online.');
      }
      return null;
    }

    return Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 25,
      ),
    );
  }
}

class DeliveryController extends StateNotifier<DeliveryState> {
  DeliveryController(this._repository, this._realtimeService)
    : super(demoState) {
    _eventSubscription = _realtimeService.events.listen((event) {
      final eventPartnerId = event['deliveryPartnerId'];
      if (eventPartnerId == null || eventPartnerId == state.partner.id) {
        refresh(silent: true);
      }
    });
    _refreshTimer = Timer.periodic(
      const Duration(seconds: 8),
      (_) => unawaited(refresh(silent: true)),
    );
    refresh();
  }

  final DeliveryRepository _repository;
  final DeliveryRealtimeService _realtimeService;
  late final StreamSubscription<Map<String, dynamic>> _eventSubscription;
  Timer? _locationTimer;
  Timer? _refreshTimer;
  bool _isRefreshing = false;
  bool _hasLoadedIncomingOrders = false;
  final Set<String> _knownIncomingOrderIds = <String>{};

  Future<void> refresh({bool silent = false}) async {
    if (_isRefreshing) return;
    _isRefreshing = true;
    if (!silent) state = state.copyWith(isLoading: true, error: null);
    try {
      final nextState = (await _repository.load()).copyWith(
        isLoading: false,
        error: null,
      );
      _alertIfNewIncomingOrder(nextState);
      state = nextState;
      if (state.partner.id.isNotEmpty) {
        _realtimeService.joinOrderRooms(
          tenantId: AppConfig.tenantId,
          deliveryPartnerId: state.partner.id,
        );
      }
      _syncLocationPings();
    } catch (error) {
      if (!silent) {
        state = state.copyWith(isLoading: false, error: _friendlyError(error));
      }
    } finally {
      _isRefreshing = false;
    }
  }

  Future<void> setOnline(bool online) async {
    await _repository.setOnline(online);
    state = state.copyWith(
      partner: state.partner.copyWith(isOnline: online),
      error: null,
    );
    _syncLocationPings();
  }

  Future<void> accept(String id) async {
    await _repository.accept(id);
    unawaited(_sendLocationPing());
    await refresh();
  }

  Future<void> reject(String id, String reason) async {
    await _repository.reject(id, reason);
    await refresh();
  }

  Future<void> markReachedPickup(String id) async {
    await _repository.updateOrder(id, 'reachedRestaurant');
    unawaited(_sendLocationPing());
    await refresh();
  }

  Future<void> markPickedUp(String id) async {
    await _repository.updateOrder(id, 'pickedUp');
    unawaited(_sendLocationPing());
    await refresh();
  }

  Future<void> markAtDoorstep(String id) async {
    await _repository.updateOrder(id, 'atDoorstep');
    unawaited(_sendLocationPing());
    await refresh();
  }

  Future<void> markDelivered(
    String id,
    String otp, {
    String paymentCollectionMethod = 'CASH',
  }) async {
    await _repository.updateOrder(
      id,
      'delivered',
      otp: otp,
      paymentCollectionMethod: paymentCollectionMethod,
    );
    unawaited(_sendLocationPing());
    await refresh();
  }

  Future<void> withdraw(double amount) async {
    await _repository.withdraw(amount);
    await refresh();
  }

  @override
  void dispose() {
    _eventSubscription.cancel();
    _locationTimer?.cancel();
    _refreshTimer?.cancel();
    super.dispose();
  }

  void _syncLocationPings() {
    _locationTimer?.cancel();
    if (!state.partner.isOnline) return;

    unawaited(_sendLocationPing());
    final interval = state.active.isNotEmpty
        ? const Duration(seconds: 5)
        : const Duration(seconds: 60);
    _locationTimer = Timer.periodic(
      interval,
      (_) => unawaited(_sendLocationPing()),
    );
  }

  Future<void> _sendLocationPing() async {
    try {
      await _repository.sendLocationPing();
    } catch (_) {
      // Location heartbeat must not interrupt order actions.
    }
  }

  void _alertIfNewIncomingOrder(DeliveryState nextState) {
    final incomingOrderIds = nextState.orders
        .where(
          (order) =>
              order.status == DeliveryOrderStatus.available || order.isActive,
        )
        .map((order) => order.id)
        .where((id) => id.isNotEmpty)
        .toSet();

    if (!_hasLoadedIncomingOrders) {
      _knownIncomingOrderIds
        ..clear()
        ..addAll(incomingOrderIds);
      _hasLoadedIncomingOrders = true;
      return;
    }

    final newOrderIds = incomingOrderIds.difference(_knownIncomingOrderIds);
    _knownIncomingOrderIds
      ..clear()
      ..addAll(incomingOrderIds);

    if (newOrderIds.isEmpty || !nextState.partner.isOnline) return;
    unawaited(NewOrderAlertService.play());
  }
}

DeliveryState _fromApi(
  Map<String, dynamic> profile,
  Map<String, dynamic> available,
  Map<String, dynamic> active,
  Map<String, dynamic> history,
  Map<String, dynamic> earnings,
  String? localName,
) {
  final partner = _map(_map(profile['data'])['partner']);
  final summary = _map(_map(earnings['data'])['summary']);
  final partnerPhone = _cleanText(partner['phone']) ?? '';
  final serverName = _cleanText(partner['name']);
  final partnerName =
      (serverName != null && serverName != partnerPhone ? serverName : null) ??
      _cleanText(localName) ??
      'Delivery Partner';
  return DeliveryState(
    partner: DeliveryPartner(
      id: '${partner['id'] ?? ''}',
      name: partnerName,
      phone: partnerPhone,
      isActive: partner['isActive'] == true,
      isOnline: partner['isOnline'] == true,
      isVerified: partner['isVerified'] == true,
      totalDeliveries: _num(partner['totalDeliveries']).toInt(),
      todayEarnings: _num(summary['totalEarnings']).toDouble(),
      availableBalance: _num(summary['availableBalance']).toDouble(),
    ),
    orders: _dedupeOrders([
      ..._orders(available, DeliveryOrderStatus.available),
      ..._orders(active, DeliveryOrderStatus.accepted),
      ..._orders(history, DeliveryOrderStatus.delivered),
    ]),
  );
}

List<DeliveryOrder> _dedupeOrders(List<DeliveryOrder> rows) {
  final byId = <String, DeliveryOrder>{};
  for (final row in rows) {
    byId[row.id] = row;
  }
  return byId.values.toList();
}

List<DeliveryOrder> _orders(
  Map<String, dynamic> response,
  DeliveryOrderStatus fallback,
) {
  final data = _map(response['data']);
  final rows = _list(data['orders']);
  final orders = rows.map((row) => _order(_map(row), fallback)).toList();
  final activeOrder = _map(data['activeOrder']);
  if (activeOrder.isNotEmpty) {
    orders.add(_order(activeOrder, DeliveryOrderStatus.accepted));
  }
  return orders;
}

DeliveryOrder _order(Map<String, dynamic> json, DeliveryOrderStatus fallback) {
  final raw = '${json['status'] ?? ''}'.toUpperCase();
  final status = switch (raw) {
    'DELIVERED' => DeliveryOrderStatus.delivered,
    'CANCELLED' || 'REFUNDED' => DeliveryOrderStatus.cancelled,
    'OUT_FOR_DELIVERY' => DeliveryOrderStatus.pickedUp,
    _ => fallback,
  };
  return DeliveryOrder(
    id: '${json['id'] ?? ''}',
    orderNumber: '${json['orderNumber'] ?? ''}',
    restaurantName: '${json['restaurantName'] ?? 'Restaurant'}',
    restaurantAddress: '${json['restaurantAddress'] ?? ''}',
    restaurantPhone: json['restaurantPhone'] == null
        ? null
        : '${json['restaurantPhone']}',
    customerName: '${json['customerName'] ?? 'Customer'}',
    customerPhone: json['customerPhone'] == null
        ? null
        : '${json['customerPhone']}',
    deliveryAddress: '${json['deliveryAddress'] ?? ''}',
    itemCount: _num(json['itemCount']).toInt(),
    paymentMethod: '${json['paymentMethod'] ?? 'ONLINE'}',
    codAmount: _num(json['codAmount']).toDouble(),
    earning: _num(json['estimatedEarning'], fallback: 45).toDouble(),
    status: status,
    pickupDistanceKm: _num(json['pickupDistanceKm']).toDouble(),
    deliveryDistanceKm: _num(json['deliveryDistanceKm']).toDouble(),
    restaurantLatitude: _maybeNum(json['restaurantLatitude']),
    restaurantLongitude: _maybeNum(json['restaurantLongitude']),
    customerLatitude: _maybeNum(json['customerLatitude']),
    customerLongitude: _maybeNum(json['customerLongitude']),
    createdAt: DateTime.tryParse('${json['createdAt'] ?? ''}'),
    items: _list(json['items']).map((item) => '$item').toList(),
  );
}

Map<String, dynamic> _map(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : {};
List<Object?> _list(Object? value) =>
    value is List ? value.cast<Object?>() : const [];
num _num(Object? value, {num fallback = 0}) =>
    value is num ? value : num.tryParse('$value') ?? fallback;
double? _maybeNum(Object? value) => value == null
    ? null
    : (value is num ? value.toDouble() : double.tryParse('$value'));
String? _cleanText(Object? value) {
  final text = '${value ?? ''}'.trim();
  return text.isEmpty || text.toLowerCase() == 'null' ? null : text;
}

String _friendlyError(Object error) {
  final text = error.toString();
  if (text.contains('401') || text.contains('403')) {
    return 'Your delivery account is not authorized yet.';
  }
  if (text.contains('Amount exceeds available balance')) {
    return 'Withdraw amount is higher than available balance.';
  }
  if (text.contains('Invalid delivery OTP')) {
    return 'Wrong OTP. Ask customer for the 6 digit delivery OTP.';
  }
  if (text.contains('Delivery OTP is not configured')) {
    return 'Delivery OTP is not ready for this order yet.';
  }
  if (text.toLowerCase().contains('timeout')) {
    return 'Server is taking too long. Refresh again in a moment.';
  }
  if (text.contains('SocketException') || text.contains('Connection')) {
    return 'Unable to connect to server.';
  }
  if (text.contains('DioException')) {
    return 'Server rejected this request. Please refresh and try again.';
  }
  return text.replaceFirst('Exception: ', '');
}

final demoState = DeliveryState(
  partner: const DeliveryPartner(
    id: '',
    name: 'Delivery Partner',
    phone: '',
    isActive: true,
    isOnline: false,
    isVerified: true,
    totalDeliveries: 1234,
    todayEarnings: 495,
    availableBalance: 2450,
  ),
  orders: const [
    DeliveryOrder(
      id: 'ord_1042',
      orderNumber: '1042',
      restaurantName: 'Template Kitchen',
      restaurantAddress: 'Lake View Road',
      deliveryAddress: 'Central Market Road',
      itemCount: 3,
      paymentMethod: 'ONLINE',
      earning: 45,
      status: DeliveryOrderStatus.available,
    ),
    DeliveryOrder(
      id: 'ord_1038',
      orderNumber: '1038',
      restaurantName: 'Pizza Palace',
      restaurantAddress: 'New Market Lane',
      deliveryAddress: 'Arera Colony Sector Road',
      itemCount: 2,
      paymentMethod: 'CASH',
      earning: 55,
      status: DeliveryOrderStatus.available,
    ),
    DeliveryOrder(
      id: 'ord_1019',
      orderNumber: '1019',
      restaurantName: 'Biryani House',
      restaurantAddress: 'DB City Road',
      deliveryAddress: 'MP Nagar Main Road',
      itemCount: 5,
      paymentMethod: 'ONLINE',
      earning: 70,
      status: DeliveryOrderStatus.delivered,
    ),
  ],
);
