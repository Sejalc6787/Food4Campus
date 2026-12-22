import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/utils/logger.dart';
import '../../../restaurant/data/models/menu_item_model.dart';
import '../../data/models/cart_models.dart';
import '../../data/repositories/cart_repository.dart';
import '../../data/services/cart_persistence_service.dart';
import '../../../profile/presentation/providers/gold_membership_provider.dart';

export '../../data/models/cart_models.dart';

/// Cart Notifier — manages in-memory cart state and persists to Hive
class CartNotifier extends StateNotifier<CartState> {
  final CartRepository _repository;
  final CartPersistenceService _persistence;
  int _couponValidationVersion = 0;
  GoldMembershipState? _goldMembership;

  CartNotifier({
    required CartRepository repository,
    required CartPersistenceService persistence,
  }) : _repository = repository,
       _persistence = persistence,
       super(const CartState()) {
    // Restore cart from local storage on creation
    _restore();
  }

  void _restore() {
    final saved = _persistence.loadCart();
    if (saved != null && saved.items.isNotEmpty) {
      state = saved.copyWith(items: _normalizeItems(saved.items));
      _persist();
    }
  }

  void _persist() {
    _persistence.saveCart(state);
  }

  void _revalidateAppliedCoupon() {
    final code = state.couponCode;
    if (code == null || code.isEmpty || state.items.isEmpty) {
      return;
    }

    final version = ++_couponValidationVersion;
    final subtotal = state.subtotal;

    _repository
        .applyCoupon(couponCode: code, subtotal: subtotal)
        .then((discount) {
          if (!mounted ||
              version != _couponValidationVersion ||
              state.couponCode != code) {
            return;
          }

          state = state.copyWith(discount: discount);
          _applyCurrentGoldBenefits();
          _persist();
        })
        .catchError((Object error, StackTrace stackTrace) {
          if (!mounted ||
              version != _couponValidationVersion ||
              state.couponCode != code) {
            return;
          }

          AppLogger.info(
            'Applied coupon no longer qualifies',
            error,
            stackTrace,
          );
          state = state.copyWith(couponCode: null, discount: 0);
          _applyCurrentGoldBenefits();
          _persist();
        });
  }

  void syncGoldMembership(GoldMembershipState goldMembership) {
    _goldMembership = goldMembership;
    if (_applyCurrentGoldBenefits()) {
      _persist();
    }
  }

  bool _applyCurrentGoldBenefits() {
    final goldMembership = _goldMembership;
    if (goldMembership == null ||
        !goldMembership.isActive ||
        state.items.isEmpty) {
      return _setGoldBenefits(goldDiscount: 0, goldDeliveryFeeWaiver: 0);
    }

    final benefits = goldMembership.benefits;
    return _setGoldBenefits(
      goldDiscount: benefits.calculateExtraDiscount(
        state.subtotal,
        state.discount,
      ),
      goldDeliveryFeeWaiver: benefits.freeDelivery ? state.deliveryFee : 0,
    );
  }

  bool _setGoldBenefits({
    required double goldDiscount,
    required double goldDeliveryFeeWaiver,
  }) {
    if (state.goldDiscount == goldDiscount &&
        state.goldDeliveryFeeWaiver == goldDeliveryFeeWaiver) {
      return false;
    }

    state = state.copyWith(
      goldDiscount: goldDiscount,
      goldDeliveryFeeWaiver: goldDeliveryFeeWaiver,
    );
    return true;
  }

  Future<void> fetchCart() async {
    try {
      final cart = await _repository.getCart();
      state = cart.copyWith(items: _normalizeItems(cart.items));
      _persist();
    } catch (e) {
      // Keep existing state if fetch fails, but log it
      AppLogger.error('Failed to sync cart', e);
    }
  }

  void addItem({
    required MenuItem item,
    required int quantity,
    List<Addon> addons = const [],
    String? specialInstructions,
    required String restaurantId,
    required String restaurantName,
  }) {
    // Check if adding from different restaurant
    if (state.restaurantId != null && state.restaurantId != restaurantId) {
      // Clear cart first if from different restaurant
      clearCart();
    }

    final normalizedInstructions = _normalizeInstructions(specialInstructions);
    final itemKey = _cartItemKey(
      item: item,
      addons: addons,
      specialInstructions: normalizedInstructions,
    );
    final existingIndex = state.items.indexWhere((cartItem) {
      return _cartItemKey(
            item: cartItem.item,
            addons: cartItem.addons,
            specialInstructions: cartItem.specialInstructions,
          ) ==
          itemKey;
    });
    final updatedItems = [...state.items];

    if (existingIndex >= 0) {
      final existing = updatedItems[existingIndex];
      final cappedQuantity = _capQuantityForStock(
        item,
        existing.quantity + quantity,
        exceptCartItemId: existing.id,
      );
      if (cappedQuantity <= 0) {
        return;
      }
      updatedItems[existingIndex] = existing.copyWith(quantity: cappedQuantity);
    } else {
      final cappedQuantity = _capQuantityForStock(item, quantity);
      if (cappedQuantity <= 0) {
        return;
      }

      final newItem = CartItem(
        id: DateTime.now().millisecondsSinceEpoch.toString(),
        item: item,
        quantity: cappedQuantity,
        addons: addons,
        specialInstructions: normalizedInstructions,
        restaurantId: restaurantId,
        restaurantName: restaurantName,
      );
      updatedItems.add(newItem);
    }

    state = state.copyWith(
      items: _normalizeItems(updatedItems),
      restaurantId: restaurantId,
      restaurantName: restaurantName,
      syncedSubtotal: null,
    );
    _applyCurrentGoldBenefits();
    _persist();
    _revalidateAppliedCoupon();
    MetaAppEventsService.logAddToCart(
      contentId: item.id,
      valueToSum: item.price * quantity,
    );
  }

  void updateItemCustomization(
    String cartItemId, {
    required int quantity,
    List<Addon> addons = const [],
    String? specialInstructions,
  }) {
    final normalizedInstructions = specialInstructions?.trim();

    if (quantity <= 0) {
      removeItem(cartItemId);
      return;
    }

    final updatedItems = state.items
        .map((item) {
          if (item.id != cartItemId) {
            return item;
          }

          final cappedQuantity = _capQuantityForStock(
            item.item,
            quantity,
            exceptCartItemId: cartItemId,
          );

          return CartItem(
            id: item.id,
            item: item.item,
            quantity: cappedQuantity,
            addons: addons,
            specialInstructions:
                normalizedInstructions != null &&
                    normalizedInstructions.isNotEmpty
                ? normalizedInstructions
                : null,
            restaurantId: item.restaurantId,
            restaurantName: item.restaurantName,
          );
        })
        .where((item) => item.quantity > 0)
        .toList();

    if (updatedItems.isEmpty) {
      clearCart();
      return;
    }

    state = state.copyWith(
      items: _normalizeItems(updatedItems),
      syncedSubtotal: null,
    );
    _applyCurrentGoldBenefits();
    _persist();
    _revalidateAppliedCoupon();
  }

  void updateQuantity(String cartItemId, int quantity) {
    if (quantity <= 0) {
      removeItem(cartItemId);
      return;
    }

    final updatedItems = state.items
        .map((item) {
          if (item.id == cartItemId) {
            return item.copyWith(
              quantity: _capQuantityForStock(
                item.item,
                quantity,
                exceptCartItemId: cartItemId,
              ),
            );
          }
          return item;
        })
        .where((item) => item.quantity > 0)
        .toList();

    if (updatedItems.isEmpty) {
      clearCart();
      return;
    }

    state = state.copyWith(
      items: _normalizeItems(updatedItems),
      syncedSubtotal: null,
    );
    _applyCurrentGoldBenefits();
    _persist();
    _revalidateAppliedCoupon();
  }

  List<CartItem> _normalizeItems(List<CartItem> source) {
    final merged = <CartItem>[];
    final indexByKey = <String, int>{};

    for (final item in source) {
      if (item.quantity <= 0) continue;
      final key = _cartItemKey(
        item: item.item,
        addons: item.addons,
        specialInstructions: item.specialInstructions,
      );
      final existingIndex = indexByKey[key];
      if (existingIndex == null) {
        indexByKey[key] = merged.length;
        merged.add(item);
      } else {
        final existing = merged[existingIndex];
        merged[existingIndex] = existing.copyWith(
          quantity: existing.quantity + item.quantity,
        );
      }
    }

    final usedByMenuItem = <String, int>{};
    final normalized = <CartItem>[];
    for (final item in merged) {
      final limit = item.item.remainingStock;
      var quantity = item.quantity;
      if (limit != null) {
        final used = usedByMenuItem[item.item.id] ?? 0;
        final available = limit - used;
        quantity = available <= 0
            ? 0
            : quantity > available
            ? available
            : quantity;
        usedByMenuItem[item.item.id] = used + quantity;
      }

      if (quantity > 0) {
        normalized.add(item.copyWith(quantity: quantity));
      }
    }

    return normalized;
  }

  int _capQuantityForStock(
    MenuItem item,
    int requestedQuantity, {
    String? exceptCartItemId,
  }) {
    final stockLimit = item.remainingStock;
    if (stockLimit == null) {
      return requestedQuantity;
    }

    final usedByOtherLines = state.items
        .where(
          (cartItem) =>
              cartItem.item.id == item.id && cartItem.id != exceptCartItemId,
        )
        .fold<int>(0, (sum, cartItem) => sum + cartItem.quantity);
    final availableForLine = stockLimit - usedByOtherLines;
    if (availableForLine <= 0) {
      return 0;
    }
    return requestedQuantity > availableForLine
        ? availableForLine
        : requestedQuantity;
  }

  String _cartItemKey({
    required MenuItem item,
    required List<Addon> addons,
    String? specialInstructions,
  }) {
    final addonKey =
        [...addons]
            .map(
              (addon) =>
                  '${addon.groupId ?? ''}:${addon.groupName ?? ''}:${addon.id}:${addon.name}:${addon.price}',
            )
            .toList()
          ..sort();
    return [
      item.id,
      addonKey.join('|'),
      _normalizeInstructions(specialInstructions) ?? '',
    ].join('::');
  }

  String? _normalizeInstructions(String? value) {
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  void removeItem(String cartItemId) {
    final newItems = state.items
        .where((item) => item.id != cartItemId)
        .toList();

    if (newItems.isEmpty) {
      clearCart();
    } else {
      state = state.copyWith(items: newItems, syncedSubtotal: null);
      _applyCurrentGoldBenefits();
      _persist();
      _revalidateAppliedCoupon();
    }
  }

  void applyCoupon(String code, {double discountAmount = 0}) {
    _couponValidationVersion++;
    state = state.copyWith(couponCode: code, discount: discountAmount);
    _applyCurrentGoldBenefits();
    _persist();
  }

  void applyCheckoutCalculation(CheckoutCalculation calculation) {
    _couponValidationVersion++;
    final priceByMenuItem = {
      for (final lineItem in calculation.lineItems)
        lineItem.menuItemId: lineItem.unitPrice,
    };
    final syncedItems = state.items.map((item) {
      final syncedUnitPrice = priceByMenuItem[item.item.id];
      if (syncedUnitPrice == null || item.addons.isNotEmpty) {
        return item;
      }
      return item.copyWith(item: item.item.copyWith(price: syncedUnitPrice));
    }).toList();

    state = state.copyWith(
      items: syncedItems,
      deliveryFee: calculation.deliveryFee,
      tax: calculation.tax,
      discount: calculation.discount,
      goldDiscount: calculation.goldDiscount,
      goldDeliveryFeeWaiver: calculation.goldDeliveryFeeWaiver,
      packagingFee: calculation.packagingFee,
      couponCode: calculation.couponCode,
      syncedSubtotal: calculation.subtotal,
    );
    if (calculation.goldDiscount == 0 &&
        calculation.goldDeliveryFeeWaiver == 0) {
      _applyCurrentGoldBenefits();
    }
    _persist();
  }

  void removeCoupon() {
    _couponValidationVersion++;
    state = state.copyWith(couponCode: null, discount: 0);
    _applyCurrentGoldBenefits();
    _persist();
  }

  void clearCart() {
    _couponValidationVersion++;
    state = const CartState();
    _persistence.clearCart();
  }
}

/// Cart Provider
final cartProvider = StateNotifierProvider<CartNotifier, CartState>((ref) {
  final repository = ref.read(cartRepositoryProvider);
  final persistence = ref.read(cartPersistenceServiceProvider);
  return CartNotifier(repository: repository, persistence: persistence);
});

/// Total quantity of items in the cart.
final cartItemCountProvider = Provider<int>((ref) {
  final cart = ref.watch(cartProvider);
  return cart.items.fold(0, (sum, item) => sum + item.quantity);
});

/// Available Coupons Provider
final availableCouponsProvider = FutureProvider<List<Coupon>>((ref) async {
  final repository = ref.read(cartRepositoryProvider);
  final cartState = ref.watch(cartProvider);
  final itemIds = cartState.items.map((item) => item.item.id).toSet().toList();
  return await repository.getAvailableCoupons(
    restaurantId: cartState.restaurantId,
    subtotal: cartState.subtotal,
    itemIds: itemIds,
  );
});

/// Payment Methods Notifier — in-memory store (no backend endpoint exists)
class PaymentMethodsNotifier extends StateNotifier<List<PaymentMethod>> {
  PaymentMethodsNotifier() : super([]);

  void addCard({
    required String last4,
    required String brand,
    required String label,
  }) {
    final method = PaymentMethod(
      id: 'card_${DateTime.now().millisecondsSinceEpoch}',
      type: 'card',
      label: label,
      last4: last4,
      brand: brand,
      isDefault: state.isEmpty,
    );
    state = [...state, method];
  }

  void addUpi(String upiId) {
    final method = PaymentMethod(
      id: 'upi_${DateTime.now().millisecondsSinceEpoch}',
      type: 'upi',
      label: upiId,
      upiId: upiId,
      isDefault: state.isEmpty,
    );
    state = [...state, method];
  }

  void remove(String id) {
    state = state.where((m) => m.id != id).toList();
  }

  void setDefault(String id) {
    state = state
        .map(
          (m) => PaymentMethod(
            id: m.id,
            type: m.type,
            label: m.label,
            last4: m.last4,
            brand: m.brand,
            upiId: m.upiId,
            isDefault: m.id == id,
          ),
        )
        .toList();
  }
}

final paymentMethodsNotifierProvider =
    StateNotifierProvider<PaymentMethodsNotifier, List<PaymentMethod>>(
      (_) => PaymentMethodsNotifier(),
    );

/// Keep FutureProvider as a thin wrapper so existing screens that watch it still compile
final paymentMethodsProvider = Provider<List<PaymentMethod>>((ref) {
  return ref.watch(paymentMethodsNotifierProvider);
});
