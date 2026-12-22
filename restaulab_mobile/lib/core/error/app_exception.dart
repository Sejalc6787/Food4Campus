import 'package:equatable/equatable.dart';

/// Base class for all app exceptions
abstract class AppException extends Equatable implements Exception {
  final String message;
  final String? code;
  final dynamic originalError;
  final StackTrace? stackTrace;

  const AppException({
    required this.message,
    this.code,
    this.originalError,
    this.stackTrace,
  });

  @override
  List<Object?> get props => [message, code];

  @override
  String toString() => 'AppException(message: $message, code: $code)';
}

/// Network-related exceptions
class NetworkException extends AppException {
  const NetworkException({
    required super.message,
    super.code,
    super.originalError,
    super.stackTrace,
  });
}

/// Server-side exceptions (4xx, 5xx)
class ServerException extends AppException {
  final int? statusCode;

  const ServerException({
    required super.message,
    this.statusCode,
    super.code,
    super.originalError,
    super.stackTrace,
  });

  @override
  List<Object?> get props => [...super.props, statusCode];
}

/// Authentication exceptions
class AuthException extends AppException {
  const AuthException({
    required super.message,
    super.code,
    super.originalError,
    super.stackTrace,
  });
}

/// Validation exceptions
class ValidationException extends AppException {
  final Map<String, List<String>>? fieldErrors;

  const ValidationException({
    required super.message,
    this.fieldErrors,
    super.code,
    super.originalError,
    super.stackTrace,
  });

  @override
  List<Object?> get props => [...super.props, fieldErrors];
}

/// Cache/Storage exceptions
class CacheException extends AppException {
  const CacheException({
    required super.message,
    super.code,
    super.originalError,
    super.stackTrace,
  });
}

/// No internet connection exception
class NoInternetException extends AppException {
  const NoInternetException({
    super.message = 'No internet connection. Please check your network.',
    super.code = 'NO_INTERNET',
  });
}

/// Request timeout exception
class TimeoutException extends AppException {
  const TimeoutException({
    super.message = 'Request timed out. Please try again.',
    super.code = 'TIMEOUT',
  });
}

/// Request cancelled exception
class RequestCancelledException extends AppException {
  const RequestCancelledException({
    super.message = 'Request was cancelled.',
    super.code = 'CANCELLED',
  });
}

/// Unknown/unexpected exception
class UnknownException extends AppException {
  const UnknownException({
    super.message = 'An unexpected error occurred.',
    super.code = 'UNKNOWN',
    super.originalError,
    super.stackTrace,
  });
}

/// Not found exception (404)
class NotFoundException extends AppException {
  const NotFoundException({
    super.message = 'Resource not found.',
    super.code = 'NOT_FOUND',
  });
}

/// Forbidden exception (403)
class ForbiddenException extends AppException {
  const ForbiddenException({
    super.message = 'You do not have permission to perform this action.',
    super.code = 'FORBIDDEN',
  });
}
