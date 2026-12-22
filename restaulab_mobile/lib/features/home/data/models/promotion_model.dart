/// Promotion/Banner Model
class Promotion {
  final String id;
  final String title;
  final String subtitle;
  final String imageUrl;
  final String color;
  final String? actionUrl;
  final int displayDurationSeconds;

  const Promotion({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.imageUrl,
    required this.color,
    this.actionUrl,
    this.displayDurationSeconds = 4,
  });

  factory Promotion.fromJson(Map<String, dynamic> json) {
    final durationValue = json['displayDurationSeconds'];
    final parsedDuration = durationValue is num
        ? durationValue.toInt()
        : int.tryParse(durationValue?.toString() ?? '');
    final rawTitle = json['title'] as String;
    final rawSubtitle = json['subtitle'] as String;

    return Promotion(
      id: json['id'] as String,
      title: _brandSafeCopy(rawTitle, fallback: 'Welcome to Food4Campus!'),
      subtitle: _brandSafeCopy(
        rawSubtitle,
        fallback: 'Explore restaurants, menus, delivery partners, and offers.',
      ),
      imageUrl: json['imageUrl'] as String,
      color: json['color'] as String,
      actionUrl: json['actionUrl'] as String?,
      displayDurationSeconds: parsedDuration != null && parsedDuration > 0
          ? parsedDuration
          : 4,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'subtitle': subtitle,
    'imageUrl': imageUrl,
    'color': color,
    'actionUrl': actionUrl,
    'displayDurationSeconds': displayDurationSeconds,
  };

  static String _brandSafeCopy(String value, {required String fallback}) {
    final lowered = value.toLowerCase();
    if (lowered.contains('isoftwarelab') ||
        lowered.contains('elato') ||
        lowered.contains('template')) {
      return fallback;
    }
    return value;
  }
}
