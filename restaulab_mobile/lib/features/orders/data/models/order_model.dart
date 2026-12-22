/// Order Model
class Order {
  final String id;
  final String? orderNumber;
  final String restaurantId;
  final String restaurantName;
  final String restaurantImage;
  final String status;
  final double total;
  final int itemCount;
  final DateTime createdAt;
  final DateTime? deliveredAt;
  final List<OrderItem> items;
  final OrderAddress? deliveryAddress;
  final OrderPayment? payment;
  final String? trackingId;
  final String? deliveryPartnerName;
  final String? deliveryPartnerPhone;
  final String? deliveryOtp;
  final double? deliveryFee;
  final double? packagingFee;
  final double? tax;
  final double? discount;
  final double? subtotal;
  final String? couponCode;
  final String? specialInstructions;
  final int? estimatedDeliveryMinutes;
  final bool isReviewed;

  const Order({
    required this.id,
    this.orderNumber,
    required this.restaurantId,
    required this.restaurantName,
    required this.restaurantImage,
    required this.status,
    required this.total,
    required this.itemCount,
    required this.createdAt,
    this.deliveredAt,
    this.items = const [],
    this.deliveryAddress,
    this.payment,
    this.trackingId,
    this.deliveryPartnerName,
    this.deliveryPartnerPhone,
    this.deliveryOtp,
    this.deliveryFee,
    this.packagingFee,
    this.tax,
    this.discount,
    this.subtotal,
    this.couponCode,
    this.specialInstructions,
    this.estimatedDeliveryMinutes,
    this.isReviewed = false,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    // Backend may nest restaurant info under a 'restaurant' object
    final restaurant = json['restaurant'] as Map<String, dynamic>?;
    final restaurantName =
        json['restaurantName'] as String? ??
        restaurant?['name'] as String? ??
        '';
    final restaurantImage =
        json['restaurantImage'] as String? ??
        restaurant?['imageUrl'] as String? ??
        restaurant?['coverImageUrl'] as String? ??
        '';
    // Backend returns _count: { items: N } or itemCount directly
    final countMap = json['_count'] as Map<String, dynamic>?;
    final itemCount =
        json['itemCount'] as int? ??
        countMap?['items'] as int? ??
        (json['items'] as List<dynamic>?)?.length ??
        0;
    final rawStatus = (json['status'] as String? ?? 'pending').toLowerCase();

    return Order(
      id: (json['id'] ?? json['orderId']) as String? ?? '',
      orderNumber: json['orderNumber']?.toString(),
      restaurantId: json['restaurantId'] as String? ?? '',
      restaurantName: restaurantName,
      restaurantImage: restaurantImage,
      status: _normalizeOrderStatus(rawStatus),
      total: (json['total'] as num? ?? 0).toDouble(),
      itemCount: itemCount,
      createdAt: json['createdAt'] != null
          ? DateTime.parse(json['createdAt'] as String)
          : DateTime.now(),
      deliveredAt: json['deliveredAt'] != null
          ? DateTime.parse(json['deliveredAt'] as String)
          : null,
      items:
          (json['items'] as List<dynamic>?)
              ?.map((e) => OrderItem.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      deliveryAddress: (json['deliveryAddress'] ?? json['address']) != null
          ? OrderAddress.fromJson(
              (json['deliveryAddress'] ?? json['address'])
                  as Map<String, dynamic>,
            )
          : null,
      payment: json['payment'] != null
          ? OrderPayment.fromJson(json['payment'] as Map<String, dynamic>)
          : (json['paymentMethod'] != null || json['paymentStatus'] != null)
          ? OrderPayment.fromJson({
              'method': json['paymentMethod'] ?? 'ONLINE',
              'status': json['paymentStatus'] ?? 'PENDING',
              'transactionId': json['paymentId'] ?? json['razorpayPaymentId'],
            })
          : null,
      trackingId: json['trackingId'] as String?,
      deliveryPartnerName: json['deliveryPartnerName'] as String?,
      deliveryPartnerPhone: json['deliveryPartnerPhone'] as String?,
      deliveryOtp: json['deliveryOtp']?.toString(),
      deliveryFee: (json['deliveryFee'] as num?)?.toDouble(),
      packagingFee: (json['packagingFee'] as num?)?.toDouble(),
      tax: ((json['taxAmount'] ?? json['tax']) as num?)?.toDouble(),
      discount: (json['discount'] as num?)?.toDouble(),
      subtotal: (json['subtotal'] as num?)?.toDouble(),
      couponCode: json['couponCode'] as String?,
      specialInstructions: json['specialInstructions'] as String?,
      estimatedDeliveryMinutes: json['estimatedDeliveryMinutes'] as int?,
      isReviewed: json['isReviewed'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'orderNumber': orderNumber,
    'restaurantId': restaurantId,
    'restaurantName': restaurantName,
    'restaurantImage': restaurantImage,
    'status': status,
    'total': total,
    'itemCount': itemCount,
    'createdAt': createdAt.toIso8601String(),
    'deliveredAt': deliveredAt?.toIso8601String(),
    'items': items.map((e) => e.toJson()).toList(),
    'deliveryAddress': deliveryAddress?.toJson(),
    'payment': payment?.toJson(),
    'trackingId': trackingId,
    'deliveryPartnerName': deliveryPartnerName,
    'deliveryPartnerPhone': deliveryPartnerPhone,
    'deliveryOtp': deliveryOtp,
    'deliveryFee': deliveryFee,
    'packagingFee': packagingFee,
    'tax': tax,
    'discount': discount,
    'subtotal': subtotal,
    'couponCode': couponCode,
    'specialInstructions': specialInstructions,
    'estimatedDeliveryMinutes': estimatedDeliveryMinutes,
    'isReviewed': isReviewed,
  };

  bool get isActive => [
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'out_for_delivery',
  ].contains(status);
  bool get isDelivered => status == 'delivered';
  bool get isCancelled => status == 'cancelled';

  String get publicOrderNumber {
    final value = orderNumber?.trim();
    if (value != null && value.isNotEmpty) {
      return value.startsWith('#') ? value.substring(1) : value;
    }
    return id.length > 8 ? id.substring(0, 8) : id;
  }

  String get publicOrderLabel => '#$publicOrderNumber';

  String get statusLabel {
    switch (status) {
      case 'pending':
        return 'Order Placed';
      case 'confirmed':
        return 'Confirmed';
      case 'preparing':
        return 'Preparing';
      case 'ready':
        return 'Ready for Pickup';
      case 'out_for_delivery':
        return 'On the Way';
      case 'delivered':
        return 'Delivered';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  }
}

String _normalizeOrderStatus(String status) {
  switch (status) {
    case 'out_for_delivery':
    case 'on_the_way':
    case 'picked_up':
      return 'out_for_delivery';
    default:
      return status;
  }
}

/// Order Item Model
class OrderItem {
  final String id;
  final String menuItemId;
  final String name;
  final String? image;
  final int quantity;
  final double price;
  final double total;
  final bool isVeg;
  final List<String> addons;
  final String? specialInstructions;

  const OrderItem({
    required this.id,
    required this.menuItemId,
    required this.name,
    this.image,
    required this.quantity,
    required this.price,
    required this.total,
    this.isVeg = true,
    this.addons = const [],
    this.specialInstructions,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    // Backend uses unitPrice / totalPrice; fallback to price / total
    final price = (json['unitPrice'] ?? json['price'] as num? ?? 0).toDouble();
    final total = (json['totalPrice'] ?? json['total'] as num? ?? 0).toDouble();
    final menuItem = json['menuItem'] as Map<String, dynamic>?;
    final addonsJson =
        (json['addons'] as List<dynamic>?) ??
        (json['customizations'] as List<dynamic>?) ??
        const [];

    final parsedAddons = addonsJson
        .map((entry) {
          if (entry is String) {
            return entry;
          }
          if (entry is Map<String, dynamic>) {
            final name = entry['name'] as String?;
            if (name != null && name.isNotEmpty) {
              final price = (entry['price'] as num?)?.toDouble() ?? 0;
              return price > 0 ? '$name (+₹${price.toStringAsFixed(0)})' : name;
            }
            final optionIds = (entry['optionIds'] as List<dynamic>?)
                ?.map((e) => e.toString())
                .toList();
            if (optionIds != null && optionIds.isNotEmpty) {
              return optionIds.join(', ');
            }
          }
          return null;
        })
        .whereType<String>()
        .toList();

    return OrderItem(
      id: json['id'] as String? ?? '',
      menuItemId:
          json['menuItemId'] as String? ?? menuItem?['id'] as String? ?? '',
      name: json['name'] as String? ?? menuItem?['name'] as String? ?? '',
      image: json['image'] as String? ?? menuItem?['imageUrl'] as String?,
      quantity: json['quantity'] as int? ?? 1,
      price: price,
      total: total,
      isVeg: json['isVeg'] as bool? ?? true,
      addons: parsedAddons,
      specialInstructions: json['specialInstructions'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'menuItemId': menuItemId,
    'name': name,
    'image': image,
    'quantity': quantity,
    'price': price,
    'total': total,
    'isVeg': isVeg,
    'addons': addons,
    'specialInstructions': specialInstructions,
  };
}

/// Order Address Model
class OrderAddress {
  final String label;
  final String address;
  final double latitude;
  final double longitude;

  const OrderAddress({
    required this.label,
    required this.address,
    required this.latitude,
    required this.longitude,
  });

  factory OrderAddress.fromJson(Map<String, dynamic> json) {
    // Backend stores addressLine1 + city; fall back gracefully
    final address =
        json['address'] as String? ??
        [json['addressLine1'], json['city']].where((e) => e != null).join(', ');
    return OrderAddress(
      label: json['label'] as String? ?? 'Delivery',
      address: address,
      latitude: (json['latitude'] as num? ?? 0).toDouble(),
      longitude: (json['longitude'] as num? ?? 0).toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
    'label': label,
    'address': address,
    'latitude': latitude,
    'longitude': longitude,
  };
}

/// Order Payment Model
class OrderPayment {
  final String method;
  final String status;
  final String? transactionId;

  const OrderPayment({
    required this.method,
    required this.status,
    this.transactionId,
  });

  factory OrderPayment.fromJson(Map<String, dynamic> json) {
    return OrderPayment(
      method: json['method'] as String,
      status: json['status'] as String,
      transactionId: json['transactionId'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'method': method,
    'status': status,
    'transactionId': transactionId,
  };
}

/// Order Tracking Model
class OrderTracking {
  final String orderId;
  final String? orderNumber;
  final String status;
  final List<TrackingStep> steps;
  final double? deliveryLatitude;
  final double? deliveryLongitude;
  final int? estimatedMinutes;
  final DateTime? estimatedDeliveryAt;
  final int? prepTimeMinutes;
  final String? paymentStatus;
  final String? paymentMethod;
  final String? restaurantName;
  final String? restaurantPhone;
  final String? restaurantAddress;
  final double? restaurantLatitude;
  final double? restaurantLongitude;
  final String? deliveryAddress;
  final double? customerLatitude;
  final double? customerLongitude;
  final String? deliveryPartnerName;
  final String? deliveryPartnerPhone;
  final String? deliveryOtp;

  const OrderTracking({
    required this.orderId,
    required this.status,
    this.orderNumber,
    this.steps = const [],
    this.deliveryLatitude,
    this.deliveryLongitude,
    this.estimatedMinutes,
    this.estimatedDeliveryAt,
    this.prepTimeMinutes,
    this.paymentStatus,
    this.paymentMethod,
    this.restaurantName,
    this.restaurantPhone,
    this.restaurantAddress,
    this.restaurantLatitude,
    this.restaurantLongitude,
    this.deliveryAddress,
    this.customerLatitude,
    this.customerLongitude,
    this.deliveryPartnerName,
    this.deliveryPartnerPhone,
    this.deliveryOtp,
  });

  factory OrderTracking.fromJson(Map<String, dynamic> json) {
    return OrderTracking(
      orderId: json['orderId'] as String,
      orderNumber: json['orderNumber'] as String?,
      status: _normalizeOrderStatus(json['status'] as String? ?? 'pending'),
      steps:
          (json['steps'] as List<dynamic>?)
              ?.map((e) => TrackingStep.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      deliveryLatitude: (json['deliveryLatitude'] as num?)?.toDouble(),
      deliveryLongitude: (json['deliveryLongitude'] as num?)?.toDouble(),
      estimatedMinutes: json['estimatedMinutes'] as int?,
      estimatedDeliveryAt: json['estimatedDeliveryAt'] != null
          ? DateTime.tryParse(json['estimatedDeliveryAt'] as String)
          : null,
      prepTimeMinutes: json['prepTimeMinutes'] as int?,
      paymentStatus: json['paymentStatus'] as String?,
      paymentMethod: json['paymentMethod'] as String?,
      restaurantName: json['restaurantName'] as String?,
      restaurantPhone: json['restaurantPhone'] as String?,
      restaurantAddress: json['restaurantAddress'] as String?,
      restaurantLatitude: (json['restaurantLatitude'] as num?)?.toDouble(),
      restaurantLongitude: (json['restaurantLongitude'] as num?)?.toDouble(),
      deliveryAddress: json['deliveryAddress'] as String?,
      customerLatitude: (json['customerLatitude'] as num?)?.toDouble(),
      customerLongitude: (json['customerLongitude'] as num?)?.toDouble(),
      deliveryPartnerName: json['deliveryPartnerName'] as String?,
      deliveryPartnerPhone: json['deliveryPartnerPhone'] as String?,
      deliveryOtp: json['deliveryOtp']?.toString(),
    );
  }
}

/// Tracking Step Model
class TrackingStep {
  final String title;
  final String? subtitle;
  final String status; // completed, current, pending
  final DateTime? timestamp;

  const TrackingStep({
    required this.title,
    this.subtitle,
    required this.status,
    this.timestamp,
  });

  factory TrackingStep.fromJson(Map<String, dynamic> json) {
    return TrackingStep(
      title: json['title'] as String,
      subtitle: json['subtitle'] as String?,
      status: json['status'] as String,
      timestamp: json['timestamp'] != null
          ? DateTime.parse(json['timestamp'] as String)
          : null,
    );
  }

  bool get isCompleted => status == 'completed';
  bool get isCurrent => status == 'current';
}
