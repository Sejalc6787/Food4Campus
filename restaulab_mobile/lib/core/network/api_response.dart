// Re-export auth models for backward compatibility
export '../../features/auth/data/models/user_model.dart';
export '../../features/auth/data/models/auth_tokens_model.dart';
export '../../features/auth/data/models/otp_response_model.dart';

/// Standard API Response Model
/// Matches the backend ResponseBuilder format
class ApiResponse<T> {
  final bool success;
  final String message;
  final T? data;
  final Map<String, List<String>>? errors;
  final ApiMeta? meta;
  final String timestamp;
  final String? requestId;

  const ApiResponse({
    required this.success,
    required this.message,
    this.data,
    this.errors,
    this.meta,
    required this.timestamp,
    this.requestId,
  });

  factory ApiResponse.fromJson(
    Map<String, dynamic> json,
    T Function(dynamic json)? fromJsonT,
  ) {
    return ApiResponse<T>(
      success: json['success'] as bool,
      message: json['message'] as String,
      data: json['data'] != null && fromJsonT != null
          ? fromJsonT(json['data'])
          : json['data'] as T?,
      errors: json['errors'] != null
          ? (json['errors'] as Map<String, dynamic>).map(
              (key, value) => MapEntry(
                key,
                (value as List).map((e) => e as String).toList(),
              ),
            )
          : null,
      meta: json['meta'] != null
          ? ApiMeta.fromJson(json['meta'] as Map<String, dynamic>)
          : null,
      timestamp: json['timestamp'] as String,
      requestId: json['requestId'] as String?,
    );
  }

  bool get isSuccess => success;
  bool get hasErrors => errors != null && errors!.isNotEmpty;
}

/// API Meta for pagination
class ApiMeta {
  final int? page;
  final int? limit;
  final int? total;
  final int? totalPages;

  const ApiMeta({
    this.page,
    this.limit,
    this.total,
    this.totalPages,
  });

  factory ApiMeta.fromJson(Map<String, dynamic> json) {
    return ApiMeta(
      page: json['page'] as int?,
      limit: json['limit'] as int?,
      total: json['total'] as int?,
      totalPages: json['totalPages'] as int?,
    );
  }
}
