import 'dart:io';
import 'package:dio/dio.dart';

import 'app_exception.dart';
import '../utils/logger.dart';

/// Centralized error handler
class ErrorHandler {
  ErrorHandler._();

  /// Handle Dio errors and convert to app exceptions
  static AppException handleDioError(DioException error) {
    AppLogger.error('DioException: ${error.type}', error, error.stackTrace);

    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return const TimeoutException();

      case DioExceptionType.cancel:
        return const RequestCancelledException();

      case DioExceptionType.connectionError:
        return const NoInternetException();

      case DioExceptionType.badResponse:
        return _handleBadResponse(error);

      case DioExceptionType.badCertificate:
        return const NetworkException(
          message: 'Certificate verification failed.',
          code: 'BAD_CERTIFICATE',
        );

      case DioExceptionType.unknown:
        if (error.error is SocketException) {
          return const NoInternetException();
        }
        return UnknownException(
          originalError: error,
          stackTrace: error.stackTrace,
        );
    }
  }

  /// Handle bad response (4xx, 5xx)
  static AppException _handleBadResponse(DioException error) {
    final statusCode = error.response?.statusCode;
    final data = error.response?.data;

    String message = 'Something went wrong.';
    String? code;
    Map<String, List<String>>? fieldErrors;

    // Try to parse error message from response
    if (data is Map<String, dynamic>) {
      message = data['message'] ?? data['error'] ?? message;
      code = data['code']?.toString();

      // Parse validation errors
      if (data['errors'] is Map) {
        fieldErrors = (data['errors'] as Map).map(
          (key, value) => MapEntry(
            key.toString(),
            (value is List) ? value.map((e) => e.toString()).toList() : [value.toString()],
          ),
        );
      }
    }

    switch (statusCode) {
      case 400:
        return ValidationException(
          message: message,
          code: code ?? 'BAD_REQUEST',
          fieldErrors: fieldErrors,
        );

      case 401:
        return AuthException(
          message: message,
          code: code ?? 'UNAUTHORIZED',
        );

      case 403:
        return ForbiddenException(message: message);

      case 404:
        return NotFoundException(message: message);

      case 422:
        return ValidationException(
          message: message,
          code: code ?? 'VALIDATION_ERROR',
          fieldErrors: fieldErrors,
        );

      case 429:
        return const NetworkException(
          message: 'Too many requests. Please try again later.',
          code: 'RATE_LIMITED',
        );

      case 500:
      case 502:
      case 503:
      case 504:
        return ServerException(
          message: 'Server error. Please try again later.',
          statusCode: statusCode,
          code: code ?? 'SERVER_ERROR',
        );

      default:
        return ServerException(
          message: message,
          statusCode: statusCode,
          code: code,
        );
    }
  }

  /// Handle generic exceptions
  static AppException handleException(dynamic error, [StackTrace? stackTrace]) {
    AppLogger.error('Exception: $error', error, stackTrace);

    if (error is AppException) {
      return error;
    }

    if (error is DioException) {
      return handleDioError(error);
    }

    if (error is SocketException) {
      return const NoInternetException();
    }

    return UnknownException(
      message: error.toString(),
      originalError: error,
      stackTrace: stackTrace,
    );
  }

  /// Get user-friendly error message
  static String getUserMessage(AppException exception) {
    if (exception is ValidationException && exception.fieldErrors != null) {
      final errors = exception.fieldErrors!.values.expand((e) => e).toList();
      if (errors.isNotEmpty) {
        return errors.first;
      }
    }
    return exception.message;
  }
}
