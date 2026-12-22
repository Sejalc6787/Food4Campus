import '../../../restaurant/data/models/menu_item_model.dart';

const _unset = Object();

/// Cart Item Model
class CartItem {
  final String id;
  final MenuItem item;
  final int quantity;
  final List<Addon> addons;
  final String? specialInstructions;
  final String restaurantId;
  final String restaurantName;

  const CartItem({
    required this.id,
    required this.item,
    required this.quantity,
    required this.addons,
    this.specialInstructions,
    required this.restaurantId,
    required this.restaurantName,
  });

  double get totalPrice {
    if (item.customizations.isNotEmpty &&
        addons.any((addon) => addon.groupId != null)) {
      final selectedOptionByGroup = <String, String>{};
      for (final addon in addons) {
        final groupId = addon.groupId;
        if (groupId != null) {
          selectedOptionByGroup[groupId] = addon.id;
        }
      }
      return item.resolveUnitPrice(selectedOptionByGroup) * quantity;
    }

    final addonTotal = addons
        .where((addon) {
          final groupName = addon.groupName?.toLowerCase() ?? '';
          final name = addon.name.toLowerCase();
          return !groupName.contains('portion') &&
              !groupName.contains('size') &&
              !name.startsWith('portion size:');
        })
        .fold(0.0, (sum, addon) => sum + addon.price);
    return (item.price + addonTotal) * quantity;
  }

  factory CartItem.fromJson(Map<String, dynamic> json) {
    // Backend returns customizations as Json? (which is List<dynamic> in this app's addons context)
    // Or it might be a Map if it's more complex.
    // Based on menu_item_model.dart, addons are List<Addon>.
    final addonsJson =
        json['addons'] as List<dynamic>? ??
        json['customizations'] as List<dynamic>? ??
        [];

    // MenuItem might be nested
    final menuItemJson = json['menuItem'] as Map<String, dynamic>?;
    final restaurant = menuItemJson?['restaurant'] as Map<String, dynamic>?;

    return CartItem(
      id: json['id'] as String,
      item: MenuItem.fromJson(menuItemJson ?? {}),
      quantity: json['quantity'] as int,
      addons: addonsJson
          .map((e) => Addon.fromJson(e as Map<String, dynamic>))
          .toList(),
      specialInstructions: json['specialInstructions'] as String?,
      restaurantId:
          json['restaurantId'] as String? ??
          menuItemJson?['restaurantId'] as String? ??
          '',
      restaurantName:
          json['restaurantName'] as String? ??
          restaurant?['name'] as String? ??
          'Unknown Restaurant',
    );
  }

  CartItem copyWith({
    String? id,
    MenuItem? item,
    int? quantity,
    List<Addon>? addons,
    String? specialInstructions,
    String? restaurantId,
    String? restaurantName,
  }) {
    return CartItem(
      id: id ?? this.id,
      item: item ?? this.item,
      quantity: quantity ?? this.quantity,
      addons: addons ?? this.addons,
      specialInstructions: specialInstructions ?? this.specialInstructions,
      restaurantId: restaurantId ?? this.restaurantId,
      restaurantName: restaurantName ?? this.restaurantName,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'menuItemId': item.id,
    'quantity': quantity,
    'addons': addons.map((e) => e.toJson()).toList(),
    'specialInstructions': specialInstructions,
  };
}

/// Cart State Model
class CartState {
  final List<CartItem> items;
  final String? restaurantId;
  final String? restaurantName;
  final double deliveryFee;
  final String? couponCode;
  final double discount;
  final double goldDiscount;
  final double goldDeliveryFeeWaiver;
  final double tax;
  final double packagingFee;
  final double? syncedSubtotal;

  const CartState({
    this.items = const [],
    this.restaurantId,
    this.restaurantName,
    this.deliveryFee = 30,
    this.couponCode,
    this.discount = 0,
    this.goldDiscount = 0,
    this.goldDeliveryFeeWaiver = 0,
    this.tax = 35,
    this.packagingFee = 10,
    this.syncedSubtotal,
  });

  factory CartState.fromJson(Map<String, dynamic> json) {
    final cartJson = json['cart'] as Map<String, dynamic>?;
    final itemsJson =
        json['items'] as List<dynamic>? ??
        cartJson?['items'] as List<dynamic>? ??
        [];
    final items = itemsJson
        .map((e) => CartItem.fromJson(e as Map<String, dynamic>))
        .toList();

    // Prefer top-level fields (local persistence format),
    // then fall back to first item values (backend format).
    String? restaurantId = json['restaurantId'] as String?;
    String? restaurantName = json['restaurantName'] as String?;

    if ((restaurantId == null || restaurantId.isEmpty) && items.isNotEmpty) {
      restaurantId = items.first.restaurantId;
    }
    if ((restaurantName == null || restaurantName.isEmpty) &&
        items.isNotEmpty) {
      restaurantName = items.first.restaurantName;
    }

    return CartState(
      items: items,
      restaurantId: restaurantId,
      restaurantName: restaurantName,
      // Backend might return these, or we use defaults/recalculate
      couponCode: json['couponCode'] as String?,
      discount: (json['discount'] as num? ?? 0).toDouble(),
      goldDiscount: (json['goldDiscount'] as num? ?? 0).toDouble(),
      goldDeliveryFeeWaiver: (json['goldDeliveryFeeWaiver'] as num? ?? 0)
          .toDouble(),
      deliveryFee: (json['deliveryFee'] as num? ?? 30).toDouble(),
      tax: (json['tax'] as num? ?? 35).toDouble(),
      packagingFee: (json['packagingFee'] as num? ?? 10).toDouble(),
      syncedSubtotal:
          (json['syncedSubtotal'] as num? ?? json['subtotal'] as num?)
              ?.toDouble(),
    );
  }

  double get localSubtotal =>
      items.fold(0, (sum, item) => sum + item.totalPrice);
  double get subtotal => syncedSubtotal ?? localSubtotal;
  double get total {
    final amount =
        subtotal +
        deliveryFee +
        tax +
        packagingFee -
        discount -
        goldDiscount -
        goldDeliveryFeeWaiver;
    return amount < 0 ? 0 : amount;
  }

  double get totalSavings => discount + goldDiscount + goldDeliveryFeeWaiver;
  bool get isEmpty => items.isEmpty;

  CartState copyWith({
    List<CartItem>? items,
    String? restaurantId,
    String? restaurantName,
    double? deliveryFee,
    Object? couponCode = _unset,
    double? discount,
    double? goldDiscount,
    double? goldDeliveryFeeWaiver,
    double? tax,
    double? packagingFee,
    Object? syncedSubtotal = _unset,
  }) {
    return CartState(
      items: items ?? this.items,
      restaurantId: restaurantId ?? this.restaurantId,
      restaurantName: restaurantName ?? this.restaurantName,
      deliveryFee: deliveryFee ?? this.deliveryFee,
      couponCode: identical(couponCode, _unset)
          ? this.couponCode
          : couponCode as String?,
      discount: discount ?? this.discount,
      goldDiscount: goldDiscount ?? this.goldDiscount,
      goldDeliveryFeeWaiver:
          goldDeliveryFeeWaiver ?? this.goldDeliveryFeeWaiver,
      tax: tax ?? this.tax,
      packagingFee: packagingFee ?? this.packagingFee,
      syncedSubtotal: identical(syncedSubtotal, _unset)
          ? this.syncedSubtotal
          : syncedSubtotal as double?,
    );
  }
}

/// Coupon Model
class Coupon {
  final String id;
  final String code;
  final String title;
  final String description;
  final String type; // percentage, flat
  final double value;
  final double? minOrderAmount;
  final double? maxDiscount;
  final DateTime? expiresAt;
  final bool isApplicable;
  final double remainingAmount;

  const Coupon({
    required this.id,
    required this.code,
    required this.title,
    required this.description,
    required this.type,
    required this.value,
    this.minOrderAmount,
    this.maxDiscount,
    this.expiresAt,
    this.isApplicable = true,
    this.remainingAmount = 0,
  });

  factory Coupon.fromJson(Map<String, dynamic> json) {
    final rawType = (json['type'] as String? ?? 'flat').toLowerCase();
    final normalizedType = rawType.contains('percent') ? 'percentage' : 'flat';
    final expiryRaw =
        json['expiresAt'] as String? ?? json['validUntil'] as String?;

    return Coupon(
      id: json['id'] as String,
      code: (json['code'] as String).toUpperCase(),
      title: json['title'] as String? ?? '',
      description: json['description'] as String? ?? '',
      type: normalizedType,
      value: (json['value'] as num).toDouble(),
      minOrderAmount: (json['minOrderAmount'] as num?)?.toDouble(),
      maxDiscount: (json['maxDiscount'] as num?)?.toDouble(),
      expiresAt: expiryRaw != null ? DateTime.tryParse(expiryRaw) : null,
      isApplicable: json['isApplicable'] as bool? ?? true,
      remainingAmount: (json['remainingAmount'] as num?)?.toDouble() ?? 0,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'code': code,
    'title': title,
    'description': description,
    'type': type,
    'value': value,
    'minOrderAmount': minOrderAmount,
    'maxDiscount': maxDiscount,
    'expiresAt': expiresAt?.toIso8601String(),
    'isApplicable': isApplicable,
    'remainingAmount': remainingAmount,
  };

  String get discountText {
    if (type == 'percentage') {
      final cap = maxDiscount != null ? ' up to ₹${maxDiscount!.toInt()}' : '';
      return '${value.toInt()}% OFF$cap';
    }
    return '₹${value.toInt()} OFF';
  }

  String get headline {
    if (title.isNotEmpty) return title;
    return discountText;
  }
}

/// Payment Method Model
class PaymentMethod {
  final String id;
  final String type; // card, upi, wallet, cod
  final String label;
  final String? last4;
  final String? brand;
  final String? upiId;
  final bool isDefault;

  const PaymentMethod({
    required this.id,
    required this.type,
    required this.label,
    this.last4,
    this.brand,
    this.upiId,
    this.isDefault = false,
  });

  factory PaymentMethod.fromJson(Map<String, dynamic> json) {
    return PaymentMethod(
      id: json['id'] as String,
      type: json['type'] as String,
      label: json['label'] as String,
      last4: json['last4'] as String?,
      brand: json['brand'] as String?,
      upiId: json['upiId'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'type': type,
    'label': label,
    'last4': last4,
    'brand': brand,
    'upiId': upiId,
    'isDefault': isDefault,
  };
}

/// Checkout Calculation Model
class CheckoutCalculation {
  final double subtotal;
  final double deliveryFee;
  final double tax;
  final double discount;
  final double goldDiscount;
  final double goldDeliveryFeeWaiver;
  final double total;
  final double packagingFee;
  final String? couponCode;
  final List<CheckoutLineItem> lineItems;

  const CheckoutCalculation({
    required this.subtotal,
    required this.deliveryFee,
    required this.tax,
    required this.discount,
    this.goldDiscount = 0,
    this.goldDeliveryFeeWaiver = 0,
    required this.total,
    required this.packagingFee,
    this.couponCode,
    this.lineItems = const [],
  });

  factory CheckoutCalculation.fromJson(Map<String, dynamic> json) {
    return CheckoutCalculation(
      subtotal: (json['subtotal'] as num).toDouble(),
      deliveryFee: (json['deliveryFee'] as num).toDouble(),
      tax: (json['tax'] as num).toDouble(),
      discount: (json['discount'] as num).toDouble(),
      goldDiscount: (json['goldDiscount'] as num? ?? 0).toDouble(),
      goldDeliveryFeeWaiver: (json['goldDeliveryFeeWaiver'] as num? ?? 0)
          .toDouble(),
      total: (json['total'] as num).toDouble(),
      packagingFee: (json['packagingFee'] as num? ?? 10).toDouble(),
      couponCode: json['couponCode'] as String?,
      lineItems: (json['lineItems'] as List<dynamic>? ?? [])
          .map((e) => CheckoutLineItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class CheckoutLineItem {
  final String menuItemId;
  final double unitPrice;
  final double totalPrice;
  final int quantity;

  const CheckoutLineItem({
    required this.menuItemId,
    required this.unitPrice,
    required this.totalPrice,
    required this.quantity,
  });

  factory CheckoutLineItem.fromJson(Map<String, dynamic> json) {
    return CheckoutLineItem(
      menuItemId: json['menuItemId'] as String,
      unitPrice: (json['unitPrice'] as num? ?? 0).toDouble(),
      totalPrice: (json['totalPrice'] as num? ?? 0).toDouble(),
      quantity: (json['quantity'] as num? ?? 0).toInt(),
    );
  }
}
