import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive/hive.dart';

import '../../../../core/utils/logger.dart';
import '../models/cart_models.dart';

/// Hive box name for cart persistence
const String cartBoxName = 'cart_box';

/// Key inside the Hive box where the serialised cart JSON is stored
const String _cartKey = 'cart_state';

/// Service for persisting cart state to local storage via Hive
class CartPersistenceService {
  final Box _box;

  CartPersistenceService(this._box);

  /// Save the current cart state to Hive
  Future<void> saveCart(CartState cart) async {
    try {
      final json = _cartStateToJson(cart);
      final encoded = jsonEncode(json);
      await _box.put(_cartKey, encoded);
      AppLogger.debug('Cart persisted (${cart.items.length} items)');
    } catch (e, st) {
      AppLogger.error('Failed to persist cart', e, st);
    }
  }

  /// Load cart state from Hive. Returns null if nothing is stored.
  CartState? loadCart() {
    try {
      final encoded = _box.get(_cartKey) as String?;
      if (encoded == null || encoded.isEmpty) return null;

      final json = jsonDecode(encoded) as Map<String, dynamic>;
      final cart = CartState.fromJson(json);

      // Sanity check: discard carts older than 7 days
      final savedAt = json['savedAt'] as String?;
      if (savedAt != null) {
        final savedDate = DateTime.tryParse(savedAt);
        if (savedDate != null &&
            DateTime.now().difference(savedDate).inDays > 7) {
          AppLogger.info('Discarding stale cart (>7 days old)');
          clearCart();
          return null;
        }
      }

      AppLogger.debug('Cart loaded from storage (${cart.items.length} items)');
      return cart;
    } catch (e, st) {
      AppLogger.error('Failed to load cart from storage', e, st);
      return null;
    }
  }

  /// Clear persisted cart
  Future<void> clearCart() async {
    try {
      await _box.delete(_cartKey);
    } catch (e, st) {
      AppLogger.error('Failed to clear persisted cart', e, st);
    }
  }

  /// Serialise CartState to a JSON map that includes the full MenuItem data
  /// (unlike the API-oriented `toJson` which only sends `menuItemId`).
  Map<String, dynamic> _cartStateToJson(CartState state) {
    return {
      'items': state.items
          .map(
            (cartItem) => {
              'id': cartItem.id,
              'menuItem': cartItem.item.toJson(),
              'quantity': cartItem.quantity,
              'addons': cartItem.addons.map((a) => a.toJson()).toList(),
              'specialInstructions': cartItem.specialInstructions,
              'restaurantId': cartItem.restaurantId,
              'restaurantName': cartItem.restaurantName,
            },
          )
          .toList(),
      'restaurantId': state.restaurantId,
      'restaurantName': state.restaurantName,
      'deliveryFee': state.deliveryFee,
      'couponCode': state.couponCode,
      'discount': state.discount,
      'goldDiscount': state.goldDiscount,
      'goldDeliveryFeeWaiver': state.goldDeliveryFeeWaiver,
      'tax': state.tax,
      'packagingFee': state.packagingFee,
      'syncedSubtotal': state.syncedSubtotal,
      'savedAt': DateTime.now().toIso8601String(),
    };
  }
}

/// Provider for CartPersistenceService
final cartPersistenceServiceProvider = Provider<CartPersistenceService>((ref) {
  final box = Hive.box(cartBoxName);
  return CartPersistenceService(box);
});
