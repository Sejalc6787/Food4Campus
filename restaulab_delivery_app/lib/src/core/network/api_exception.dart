import 'package:dio/dio.dart';

/// Clean, user-facing error. toString() is the message itself — no
/// "Exception:" / "DioException [...]:" prefix, safe to show directly in a
/// SnackBar.
class ApiException implements Exception {
  ApiException(this.message);

  final String message;

  @override
  String toString() => message;
}

ApiException toApiException(DioException error) {
  final response = error.response;
  if (response != null) {
    final data = response.data;
    if (data is Map && data['message'] is String && (data['message'] as String).trim().isNotEmpty) {
      return ApiException((data['message'] as String).trim());
    }
    final status = response.statusCode ?? 0;
    if (status == 401 || status == 403) {
      return ApiException('Your session has expired. Please log in again.');
    }
    if (status == 404) {
      return ApiException('We could not find that. Please refresh and try again.');
    }
    if (status >= 500) {
      return ApiException('Something went wrong on our server. Please try again.');
    }
    return ApiException('Request failed. Please try again.');
  }

  switch (error.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
      return ApiException('Server is taking too long. Please try again.');
    case DioExceptionType.connectionError:
      return ApiException('Unable to connect. Check your internet connection.');
    case DioExceptionType.cancel:
      return ApiException('Request was cancelled.');
    default:
      return ApiException('Something went wrong. Please try again.');
  }
}
