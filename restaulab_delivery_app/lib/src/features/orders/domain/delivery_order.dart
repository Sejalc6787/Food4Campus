enum DeliveryOrderStatus { available, accepted, pickedUp, delivered, cancelled }

class DeliveryOrder {
  const DeliveryOrder({
    required this.id,
    required this.orderNumber,
    required this.restaurantName,
    required this.restaurantAddress,
    required this.deliveryAddress,
    required this.itemCount,
    required this.paymentMethod,
    required this.earning,
    required this.status,
    this.restaurantPhone,
    this.customerName = 'Customer',
    this.customerPhone,
    this.codAmount = 0,
    this.pickupDistanceKm = 0,
    this.deliveryDistanceKm = 0,
    this.restaurantLatitude,
    this.restaurantLongitude,
    this.customerLatitude,
    this.customerLongitude,
    this.createdAt,
    this.items = const [],
  });

  final String id;
  final String orderNumber;
  final String restaurantName;
  final String restaurantAddress;
  final String? restaurantPhone;
  final String customerName;
  final String? customerPhone;
  final String deliveryAddress;
  final int itemCount;
  final String paymentMethod;
  final double codAmount;
  final double earning;
  final DeliveryOrderStatus status;
  final double pickupDistanceKm;
  final double deliveryDistanceKm;
  final double? restaurantLatitude;
  final double? restaurantLongitude;
  final double? customerLatitude;
  final double? customerLongitude;
  final DateTime? createdAt;
  final List<String> items;

  bool get isActive =>
      status == DeliveryOrderStatus.accepted ||
      status == DeliveryOrderStatus.pickedUp;

  DeliveryOrder copyWith({DeliveryOrderStatus? status}) => DeliveryOrder(
    id: id,
    orderNumber: orderNumber,
    restaurantName: restaurantName,
    restaurantAddress: restaurantAddress,
    restaurantPhone: restaurantPhone,
    customerName: customerName,
    customerPhone: customerPhone,
    deliveryAddress: deliveryAddress,
    itemCount: itemCount,
    paymentMethod: paymentMethod,
    codAmount: codAmount,
    earning: earning,
    status: status ?? this.status,
    pickupDistanceKm: pickupDistanceKm,
    deliveryDistanceKm: deliveryDistanceKm,
    restaurantLatitude: restaurantLatitude,
    restaurantLongitude: restaurantLongitude,
    customerLatitude: customerLatitude,
    customerLongitude: customerLongitude,
    createdAt: createdAt,
    items: items,
  );
}
