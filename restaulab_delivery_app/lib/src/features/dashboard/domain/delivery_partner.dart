class DeliveryPartner {
  const DeliveryPartner({
    required this.id,
    required this.name,
    required this.phone,
    required this.isActive,
    required this.isOnline,
    required this.isVerified,
    required this.totalDeliveries,
    required this.todayEarnings,
    required this.availableBalance,
  });

  final String id;
  final String name;
  final String phone;
  final bool isActive;
  final bool isOnline;
  final bool isVerified;
  final int totalDeliveries;
  final double todayEarnings;
  final double availableBalance;

  DeliveryPartner copyWith({bool? isOnline}) => DeliveryPartner(
    id: id,
    name: name,
    phone: phone,
    isActive: isActive,
    isOnline: isOnline ?? this.isOnline,
    isVerified: isVerified,
    totalDeliveries: totalDeliveries,
    todayEarnings: todayEarnings,
    availableBalance: availableBalance,
  );
}
