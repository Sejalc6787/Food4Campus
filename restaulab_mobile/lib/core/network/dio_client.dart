import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:pretty_dio_logger/pretty_dio_logger.dart';

import '../storage/secure_storage.dart';
import '../error/error_handler.dart';
import '../utils/logger.dart';
import 'api_endpoints.dart';

/// Callback invoked when the auth session is invalidated (refresh token failed)
typedef AuthInvalidatedCallback = void Function();

/// Dio HTTP client with interceptors for auth, logging, and error handling
class DioClient {
  late final Dio _dio;
  final SecureStorageService _secureStorageService;

  /// Callback to notify the app when auth is permanently invalidated
  /// (e.g. refresh token expired). Set this from the provider layer.
  AuthInvalidatedCallback? onAuthInvalidated;

  DioClient({required SecureStorageService secureStorageService})
      : _secureStorageService = secureStorageService {
    _dio = Dio(_baseOptions);
    _setupInterceptors();
  }

  static BaseOptions get _baseOptions => BaseOptions(
        baseUrl: ApiEndpoints.baseUrl,
        connectTimeout: const Duration(seconds: 30),
        receiveTimeout: const Duration(seconds: 30),
        sendTimeout: const Duration(seconds: 30),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      );

  void _setupInterceptors() {
    // Auth interceptor
    _dio.interceptors.add(_AuthInterceptor(
      _secureStorageService,
      _dio,
      onAuthInvalidated: () => onAuthInvalidated?.call(),
    ));

    // Logging interceptor (debug only)
    if (kDebugMode) {
      _dio.interceptors.add(
        PrettyDioLogger(
          requestHeader: true,
          requestBody: true,
          responseHeader: false,
          responseBody: true,
          error: true,
          compact: true,
          maxWidth: 90,
        ),
      );
    }

    // Error handler interceptor
    _dio.interceptors.add(_ErrorInterceptor());
  }

  /// Update base URL (for multi-tenant support)
  void setBaseUrl(String url) {
    _dio.options.baseUrl = url;
  }

  /// Set tenant ID header
  void setTenantId(String tenantId) {
    _dio.options.headers['x-tenant-id'] = tenantId;
  }

  // ── HTTP Methods ──────────────────────────────────────────

  Future<Response<T>> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return _dio.get<T>(
      path,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  Future<Response<T>> post<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return _dio.post<T>(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  Future<Response<T>> put<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return _dio.put<T>(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  Future<Response<T>> patch<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return _dio.patch<T>(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  Future<Response<T>> delete<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return _dio.delete<T>(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  Future<Response<T>> upload<T>(
    String path, {
    required FormData formData,
    void Function(int, int)? onSendProgress,
    CancelToken? cancelToken,
  }) async {
    return _dio.post<T>(
      path,
      data: formData,
      onSendProgress: onSendProgress,
      cancelToken: cancelToken,
      options: Options(
        headers: {'Content-Type': 'multipart/form-data'},
      ),
    );
  }
}

/// Auth interceptor for adding tokens and handling token refresh
class _AuthInterceptor extends Interceptor {
  final SecureStorageService _secureStorage;
  final Dio _dio;
  final AuthInvalidatedCallback? onAuthInvalidated;
  bool _isRefreshing = false;
  final List<({ErrorInterceptorHandler handler, DioException error})> _pendingRequests = [];

  _AuthInterceptor(this._secureStorage, this._dio, {this.onAuthInvalidated});

  @override
  void onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    // Skip auth for public endpoints
    if (_isPublicEndpoint(options.path)) {
      return handler.next(options);
    }

    final token = await _secureStorage.getAccessToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }

    return handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401 && !_isPublicEndpoint(err.requestOptions.path)) {
      if (_isRefreshing) {
        // Queue this request to retry after refresh completes
        _pendingRequests.add((handler: handler, error: err));
        return;
      }

      _isRefreshing = true;
      final refreshed = await _refreshToken();
      _isRefreshing = false;

      if (refreshed) {
        // Retry the original request
        try {
          final response = await _retry(err.requestOptions);
          handler.resolve(response);
        } catch (e) {
          handler.next(err);
        }

        // Retry all queued requests
        final pending = List.of(_pendingRequests);
        _pendingRequests.clear();
        for (final req in pending) {
          try {
            final response = await _retry(req.error.requestOptions);
            req.handler.resolve(response);
          } catch (e) {
            req.handler.next(req.error);
          }
        }
      } else {
        // Auth is permanently invalidated — notify the app
        AppLogger.warning('Auth invalidated — forcing logout');
        onAuthInvalidated?.call();

        // Reject all queued requests
        final pending = List.of(_pendingRequests);
        _pendingRequests.clear();
        for (final req in pending) {
          req.handler.next(req.error);
        }
        handler.next(err);
      }
      return;
    }
    return handler.next(err);
  }

  bool _isPublicEndpoint(String path) {
    final publicPaths = [
      '/auth/send-otp',
      '/auth/verify-otp',
      '/tenant',
      '/restaurants',
      '/health',
    ];
    return publicPaths.any((p) => path.contains(p));
  }

  Future<bool> _refreshToken() async {
    try {
      final refreshToken = await _secureStorage.getRefreshToken();
      if (refreshToken == null) return false;

      final response = await _dio.post(
        ApiEndpoints.refreshToken,
        data: {'refreshToken': refreshToken},
      );

      if (response.statusCode == 200) {
        final newAccessToken = response.data['data']['accessToken'];
        final newRefreshToken = response.data['data']['refreshToken'];
        await _secureStorage.saveTokens(
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        );
        return true;
      }
      return false;
    } catch (e) {
      AppLogger.error('Token refresh failed', e);
      await _secureStorage.clearTokens();
      return false;
    }
  }

  Future<Response> _retry(RequestOptions requestOptions) async {
    final token = await _secureStorage.getAccessToken();
    final options = Options(
      method: requestOptions.method,
      headers: {
        ...requestOptions.headers,
        'Authorization': 'Bearer $token',
      },
    );
    return _dio.request(
      requestOptions.path,
      data: requestOptions.data,
      queryParameters: requestOptions.queryParameters,
      options: options,
    );
  }
}

/// Error interceptor for converting Dio errors to app exceptions
class _ErrorInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    final exception = ErrorHandler.handleDioError(err);
    handler.reject(
      DioException(
        requestOptions: err.requestOptions,
        error: exception,
        response: err.response,
        type: err.type,
      ),
    );
  }
}
