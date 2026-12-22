import '../../../../core/network/api_endpoints.dart';

/// User Profile Model
class UserProfile {
  final String id;
  final String phone;
  final String? name;
  final String? email;
  final String? avatar;
  final bool isGoldMember;
  final String? goldMembershipSource;
  final DateTime? goldMembershipActivatedAt;
  final DateTime? goldMembershipExpiresAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  const UserProfile({
    required this.id,
    required this.phone,
    this.name,
    this.email,
    this.avatar,
    this.isGoldMember = false,
    this.goldMembershipSource,
    this.goldMembershipActivatedAt,
    this.goldMembershipExpiresAt,
    required this.createdAt,
    required this.updatedAt,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final avatar = _absoluteMediaUrl(
      json['avatarUrl'] ??
          json['avatar'] ??
          json['profilePicture'] ??
          json['profileImage'] ??
          json['photoUrl'],
    );

    return UserProfile(
      id: json['id'] as String,
      phone: json['phone'] as String,
      name: json['name'] as String?,
      email: json['email'] as String?,
      avatar: avatar,
      isGoldMember: json['isGoldMember'] as bool? ?? false,
      goldMembershipSource: json['goldMembershipSource'] as String?,
      goldMembershipActivatedAt: _parseNullableDate(
        json['goldMembershipActivatedAt'],
      ),
      goldMembershipExpiresAt: _parseNullableDate(
        json['goldMembershipExpiresAt'],
      ),
      createdAt: DateTime.parse(json['createdAt'] as String),
      updatedAt: DateTime.parse(json['updatedAt'] as String),
    );
  }

  static DateTime? _parseNullableDate(Object? value) {
    if (value is! String || value.isEmpty) return null;
    return DateTime.tryParse(value);
  }

  static String? _absoluteMediaUrl(Object? value) {
    if (value is! String || value.trim().isEmpty) return null;

    final url = value.trim();
    final parsed = Uri.tryParse(url);
    if (parsed != null && parsed.hasScheme) return url;

    final baseUri = Uri.parse(ApiEndpoints.baseUrl);
    final normalizedPath = url.startsWith('/') ? url : '/$url';
    return '${baseUri.scheme}://${baseUri.authority}$normalizedPath';
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'phone': phone,
    'name': name,
    'email': email,
    'avatar': avatar,
    'isGoldMember': isGoldMember,
    'goldMembershipSource': goldMembershipSource,
    'goldMembershipActivatedAt': goldMembershipActivatedAt?.toIso8601String(),
    'goldMembershipExpiresAt': goldMembershipExpiresAt?.toIso8601String(),
    'createdAt': createdAt.toIso8601String(),
    'updatedAt': updatedAt.toIso8601String(),
  };

  UserProfile copyWith({
    String? id,
    String? phone,
    String? name,
    String? email,
    String? avatar,
    bool? isGoldMember,
    String? goldMembershipSource,
    DateTime? goldMembershipActivatedAt,
    DateTime? goldMembershipExpiresAt,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return UserProfile(
      id: id ?? this.id,
      phone: phone ?? this.phone,
      name: name ?? this.name,
      email: email ?? this.email,
      avatar: avatar ?? this.avatar,
      isGoldMember: isGoldMember ?? this.isGoldMember,
      goldMembershipSource: goldMembershipSource ?? this.goldMembershipSource,
      goldMembershipActivatedAt:
          goldMembershipActivatedAt ?? this.goldMembershipActivatedAt,
      goldMembershipExpiresAt:
          goldMembershipExpiresAt ?? this.goldMembershipExpiresAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  @override
  String toString() => 'UserProfile(id: $id, phone: $phone, name: $name)';
}
