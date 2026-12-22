/// Category Model
class Category {
  final String id;
  final String name;
  final String icon;
  final String color;
  final String? imageUrl;

  const Category({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    this.imageUrl,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'] as String,
      name: json['name'] as String,
      icon: json['icon'] as String,
      color: json['color'] as String,
      imageUrl: json['imageUrl'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'icon': icon,
        'color': color,
        'imageUrl': imageUrl,
      };
}
