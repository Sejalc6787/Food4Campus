/// Restaurant Model
class Restaurant {
  final String id;
  final String name;
  final String cuisine;
  final double rating;
  final int reviewCount;
  final String deliveryTime;
  final double deliveryFee;
  final double minOrder;
  final String distance;
  final String imageUrl;
  final bool isOpen;
  final bool isFavorite;
  final bool isPureVeg;
  final List<String> tags;
  final double? latitude;
  final double? longitude;
  final double? distanceKm;
  final bool isServiceable;
  final String? serviceabilityReason;
  final double? maxDeliveryDistanceKm;
  final String? openingTime;
  final String? closingTime;

  const Restaurant({
    required this.id,
    required this.name,
    required this.cuisine,
    required this.rating,
    required this.reviewCount,
    required this.deliveryTime,
    required this.deliveryFee,
    required this.minOrder,
    required this.distance,
    required this.imageUrl,
    required this.isOpen,
    required this.isFavorite,
    this.isPureVeg = false,
    required this.tags,
    this.latitude,
    this.longitude,
    this.distanceKm,
    this.isServiceable = true,
    this.serviceabilityReason,
    this.maxDeliveryDistanceKm,
    this.openingTime,
    this.closingTime,
  });

  factory Restaurant.fromJson(Map<String, dynamic> json) {
    final location = json['location'];
    final locationMap = location is Map<String, dynamic> ? location : null;
    final coordinates = locationMap?['coordinates'];
    final coordinateList = coordinates is List ? coordinates : null;

    return Restaurant(
      id: json['id'] as String,
      name: json['name'] as String,
      cuisine: json['cuisine'] as String,
      rating: (json['rating'] as num).toDouble(),
      reviewCount: json['reviewCount'] as int,
      deliveryTime: json['deliveryTime'] as String,
      deliveryFee: (json['deliveryFee'] as num).toDouble(),
      minOrder: (json['minOrder'] as num).toDouble(),
      distance: json['distance']?.toString() ?? '',
      imageUrl:
          (json['imageUrl'] ??
                  json['coverImageUrl'] ??
                  json['bannerUrl'] ??
                  json['logoUrl'])
              ?.toString() ??
          '',
      isOpen: json['isOpen'] as bool,
      isFavorite: json['isFavorite'] as bool? ?? false,
      isPureVeg: json['isPureVeg'] as bool? ?? false,
      tags:
          (json['tags'] as List<dynamic>?)?.map((e) => e as String).toList() ??
          [],
      latitude: _readDouble(
        json['latitude'] ??
            json['lat'] ??
            locationMap?['latitude'] ??
            locationMap?['lat'] ??
            (coordinateList != null && coordinateList.length > 1
                ? coordinateList[1]
                : null),
      ),
      longitude: _readDouble(
        json['longitude'] ??
            json['lng'] ??
            json['lon'] ??
            locationMap?['longitude'] ??
            locationMap?['lng'] ??
            locationMap?['lon'] ??
            (coordinateList != null && coordinateList.isNotEmpty
                ? coordinateList[0]
                : null),
      ),
      distanceKm: _readDouble(json['distanceKm']),
      isServiceable: json['isServiceable'] as bool? ?? true,
      serviceabilityReason: json['serviceabilityReason'] as String?,
      maxDeliveryDistanceKm: _readDouble(json['maxDeliveryDistanceKm']),
      openingTime: json['openingTime'] as String?,
      closingTime: json['closingTime'] as String?,
    );
  }

  static double? _readDouble(Object? value) {
    if (value is num) return value.toDouble();
    if (value is String) return double.tryParse(value);
    return null;
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'cuisine': cuisine,
    'rating': rating,
    'reviewCount': reviewCount,
    'deliveryTime': deliveryTime,
    'deliveryFee': deliveryFee,
    'minOrder': minOrder,
    'distance': distance,
    'imageUrl': imageUrl,
    'isOpen': isOpen,
    'isFavorite': isFavorite,
    'isPureVeg': isPureVeg,
    'tags': tags,
    'latitude': latitude,
    'longitude': longitude,
    'distanceKm': distanceKm,
    'isServiceable': isServiceable,
    'serviceabilityReason': serviceabilityReason,
    'maxDeliveryDistanceKm': maxDeliveryDistanceKm,
    'openingTime': openingTime,
    'closingTime': closingTime,
  };

  Restaurant copyWith({
    String? id,
    String? name,
    String? cuisine,
    double? rating,
    int? reviewCount,
    String? deliveryTime,
    double? deliveryFee,
    double? minOrder,
    String? distance,
    String? imageUrl,
    bool? isOpen,
    bool? isFavorite,
    bool? isPureVeg,
    List<String>? tags,
    double? latitude,
    double? longitude,
    double? distanceKm,
    bool? isServiceable,
    String? serviceabilityReason,
    double? maxDeliveryDistanceKm,
    String? openingTime,
    String? closingTime,
  }) {
    return Restaurant(
      id: id ?? this.id,
      name: name ?? this.name,
      cuisine: cuisine ?? this.cuisine,
      rating: rating ?? this.rating,
      reviewCount: reviewCount ?? this.reviewCount,
      deliveryTime: deliveryTime ?? this.deliveryTime,
      deliveryFee: deliveryFee ?? this.deliveryFee,
      minOrder: minOrder ?? this.minOrder,
      distance: distance ?? this.distance,
      imageUrl: imageUrl ?? this.imageUrl,
      isOpen: isOpen ?? this.isOpen,
      isFavorite: isFavorite ?? this.isFavorite,
      isPureVeg: isPureVeg ?? this.isPureVeg,
      tags: tags ?? this.tags,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      distanceKm: distanceKm ?? this.distanceKm,
      isServiceable: isServiceable ?? this.isServiceable,
      serviceabilityReason: serviceabilityReason ?? this.serviceabilityReason,
      maxDeliveryDistanceKm:
          maxDeliveryDistanceKm ?? this.maxDeliveryDistanceKm,
      openingTime: openingTime ?? this.openingTime,
      closingTime: closingTime ?? this.closingTime,
    );
  }
}
