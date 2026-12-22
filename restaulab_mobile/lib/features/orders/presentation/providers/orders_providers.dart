import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../cart/presentation/providers/cart_providers.dart';
import '../../data/models/order_model.dart';
import '../../data/repositories/orders_repository.dart';
import '../../../../core/services/socket_service.dart';

export '../../data/models/order_model.dart';

/// Orders State
class OrdersState {
  final List<Order> orders;
  final bool isLoading;
  final String? error;
  final bool hasMore;
  final int currentPage;

  const OrdersState({
    this.orders = const [],
    this.isLoading = false,
    this.error,
    this.hasMore = true,
    this.currentPage = 1,
  });

  OrdersState copyWith({
    List<Order>? orders,
    bool? isLoading,
    String? error,
    bool? hasMore,
    int? currentPage,
  }) {
    return OrdersState(
      orders: orders ?? this.orders,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      hasMore: hasMore ?? this.hasMore,
      currentPage: currentPage ?? this.currentPage,
    );
  }
}

/// Orders Notifier
class OrdersNotifier extends StateNotifier<OrdersState> {
  final OrdersRepository _repository;
  final Ref _ref;
  Timer? _refreshTimer;
  bool _isRefreshing = false;

  OrdersNotifier({required OrdersRepository repository, required Ref ref})
    : _repository = repository,
      _ref = ref,
      super(const OrdersState()) {
    _listenToSockets();
    _refreshTimer = Timer.periodic(
      const Duration(seconds: 10),
      (_) => loadOrders(silent: true),
    );
  }

  void _listenToSockets() {
    socketService.orderUpdates.listen((data) {
      final orderId = data['orderId'] as String?;
      if (orderId != null) {
        // Invalidate specific order providers so UI updates in real-time
        _ref.invalidate(orderDetailProvider(orderId));
        _ref.invalidate(orderTrackingProvider(orderId));
        // We could also manually update the local state list if we wanted to
        // refresh the main list, but a full refresh might be better:
        loadOrders(silent: true);
      }
    });
  }

  /// Load orders (first page)
  Future<void> loadOrders({bool silent = false}) async {
    if (_isRefreshing) return;
    _isRefreshing = true;
    if (!silent) state = state.copyWith(isLoading: true, error: null);
    try {
      final orders = await _repository.getOrders(page: 1);
      state = state.copyWith(
        orders: orders,
        isLoading: false,
        currentPage: 1,
        hasMore: orders.length >= 20,
      );
    } catch (e) {
      if (!silent) {
        state = state.copyWith(
          isLoading: false,
          error: e.toString().replaceFirst('Exception: ', ''),
        );
      }
    } finally {
      _isRefreshing = false;
    }
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  /// Load more orders (pagination)
  Future<void> loadMore() async {
    if (state.isLoading || !state.hasMore) return;

    state = state.copyWith(isLoading: true);
    try {
      final nextPage = state.currentPage + 1;
      final moreOrders = await _repository.getOrders(page: nextPage);
      state = state.copyWith(
        orders: [...state.orders, ...moreOrders],
        isLoading: false,
        currentPage: nextPage,
        hasMore: moreOrders.length >= 20,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  /// Cancel an order
  Future<bool> cancelOrder(String orderId, {String? reason}) async {
    try {
      final updated = await _repository.cancelOrder(orderId, reason: reason);
      state = state.copyWith(
        orders: state.orders.map((o) => o.id == orderId ? updated : o).toList(),
      );
      return true;
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }

  /// Reorder
  Future<bool> reorder(String orderId) async {
    try {
      await _repository.reorder(orderId);
      // After successful reorder on backend (items added to cart),
      // we need to refresh the local cart state.
      await _ref.read(cartProvider.notifier).fetchCart();
      return true;
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }

  Future<bool> requestRefund(String orderId, {String? reason}) async {
    try {
      await _repository.requestRefund(orderId, reason: reason);
      _ref.invalidate(orderDetailProvider(orderId));
      await loadOrders(silent: true);
      return true;
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }
}

/// Orders Notifier Provider
final ordersNotifierProvider =
    StateNotifierProvider<OrdersNotifier, OrdersState>((ref) {
      return OrdersNotifier(
        repository: ref.read(ordersRepositoryProvider),
        ref: ref,
      );
    });

/// Order Detail Provider
final orderDetailProvider = FutureProvider.family<Order, String>((
  ref,
  orderId,
) async {
  final repository = ref.read(ordersRepositoryProvider);
  return await repository.getOrderById(orderId);
});

/// Order Tracking Provider
final orderTrackingProvider = FutureProvider.family<OrderTracking, String>((
  ref,
  orderId,
) async {
  final repository = ref.read(ordersRepositoryProvider);
  return await repository.trackOrder(orderId);
});

/// Active Orders Provider
final activeOrdersProvider = Provider<List<Order>>((ref) {
  final ordersState = ref.watch(ordersNotifierProvider);
  return ordersState.orders.where((o) => o.isActive).toList();
});

/// Past Orders Provider
final pastOrdersProvider = Provider<List<Order>>((ref) {
  final ordersState = ref.watch(ordersNotifierProvider);
  return ordersState.orders.where((o) => !o.isActive).toList();
});
