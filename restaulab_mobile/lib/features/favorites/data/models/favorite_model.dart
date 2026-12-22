/// Favorite Item Model
class FavoriteItem {
  final String id;
  final String type; // restaurant, menu_item
  final String itemId;
  final String name;
  final String? imageUrl;
  final String? subtitle;
  final double? rating;
  final DateTime createdAt;

  const FavoriteItem({
    required this.id,
    required this.type,
    required this.itemId,
    required this.name,
    this.imageUrl,
    this.subtitle,
    this.rating,
    required this.createdAt,
  });

  factory FavoriteItem.fromJson(Map<String, dynamic> json) {
    return FavoriteItem(
      id: json['id'] as String,
      type: json['type'] as String? ?? 'restaurant',
      itemId: json['itemId'] as String,
      name: json['name'] as String,
      imageUrl: json['imageUrl'] as String?,
      subtitle: json['subtitle'] as String?,
      rating: (json['rating'] as num?)?.toDouble(),
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'itemId': itemId,
        'name': name,
        'imageUrl': imageUrl,
        'subtitle': subtitle,
        'rating': rating,
        'createdAt': createdAt.toIso8601String(),
      };
}
