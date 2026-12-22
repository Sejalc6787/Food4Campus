/// Address Model
class Address {
  final String id;
  final String label;
  final String address;
  final String city;
  final String state;
  final String pincode;
  final String? landmark;
  final bool isDefault;

  final double? latitude;
  final double? longitude;

  const Address({
    required this.id,
    required this.label,
    required this.address,
    required this.city,
    required this.state,
    required this.pincode,
    this.landmark,
    this.isDefault = false,
    this.latitude,
    this.longitude,
  });

  String get fullAddress => '$address, $city, $state - $pincode';

  factory Address.fromJson(Map<String, dynamic> json) {
    return Address(
      id: json['id'] as String? ?? '',
      label: json['label'] as String? ?? 'Home',
      address: (json['addressLine1'] ?? json['address'] ?? '') as String,
      city: json['city'] as String? ?? '',
      state: json['state'] as String? ?? '',
      pincode: (json['pincode'] ?? json['postalCode'] ?? '') as String,
      landmark: json['landmark'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
      latitude: json['latitude'] != null ? (json['latitude'] as num).toDouble() : null,
      longitude: json['longitude'] != null ? (json['longitude'] as num).toDouble() : null,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        'address': address,
        'addressLine1': address,
        'city': city,
        'state': state,
        'pincode': pincode,
        'postalCode': pincode,
        'landmark': landmark,
        'isDefault': isDefault,
        'latitude': latitude,
        'longitude': longitude,
      };
}
