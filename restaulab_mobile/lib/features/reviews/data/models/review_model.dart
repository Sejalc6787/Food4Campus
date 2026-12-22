/// Review Model
class Review {
  final String id;
  final String orderId;
  final String restaurantId;
  final String restaurantName;
  final String? restaurantImage;
  final int rating;
  final String? comment;
  final List<String> photos;
  final DateTime createdAt;
  final ReviewReply? reply;
  final String? userName;
  final String? userAvatar;
  final String? menuItemId;
  final String? menuItemName;

  const Review({
    required this.id,
    required this.orderId,
    required this.restaurantId,
    required this.restaurantName,
    this.restaurantImage,
    required this.rating,
    this.comment,
    this.photos = const [],
    required this.createdAt,
    this.reply,
    this.userName,
    this.userAvatar,
    this.menuItemId,
    this.menuItemName,
  });

  factory Review.fromJson(Map<String, dynamic> json) {
    return Review(
      id: json['id'] as String,
      orderId: json['orderId'] as String,
      restaurantId: json['restaurantId'] as String,
      restaurantName: json['restaurantName'] as String? ?? '',
      restaurantImage: json['restaurantImage'] as String?,
      rating: json['rating'] as int,
      comment: json['comment'] as String?,
      photos: (json['photos'] as List<dynamic>?)
              ?.map((e) => e as String)
              .toList() ??
          [],
      createdAt: DateTime.parse(json['createdAt'] as String),
      reply: json['reply'] != null
          ? ReviewReply.fromJson(json['reply'] as Map<String, dynamic>)
          : null,
      userName: json['user']?['name'] as String? ?? json['userName'] as String?,
      userAvatar: json['user']?['avatar'] as String? ?? json['userAvatar'] as String?,
      menuItemId: json['menuItemId'] as String?,
      menuItemName: json['menuItem']?['name'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'orderId': orderId,
        'restaurantId': restaurantId,
        'restaurantName': restaurantName,
        'restaurantImage': restaurantImage,
        'rating': rating,
        'comment': comment,
        'photos': photos,
        'createdAt': createdAt.toIso8601String(),
        'reply': reply?.toJson(),
        'userName': userName,
        'userAvatar': userAvatar,
      };
}

/// Review Reply Model
class ReviewReply {
  final String message;
  final DateTime createdAt;

  const ReviewReply({
    required this.message,
    required this.createdAt,
  });

  factory ReviewReply.fromJson(Map<String, dynamic> json) {
    return ReviewReply(
      message: json['message'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }

  Map<String, dynamic> toJson() => {
        'message': message,
        'createdAt': createdAt.toIso8601String(),
      };
}
