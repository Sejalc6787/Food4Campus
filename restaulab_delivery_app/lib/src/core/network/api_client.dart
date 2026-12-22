import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import '../storage/session_store.dart';
import 'api_exception.dart';

final apiClientProvider = Provider(
  (ref) => ApiClient(ref.watch(sessionStoreProvider)),
);

class ApiClient {
  ApiClient(this._sessionStore)
    : _dio = Dio(
        BaseOptions(
          baseUrl: AppConfig.baseUrl,
          connectTimeout: const Duration(seconds: 20),
          receiveTimeout: const Duration(seconds: 20),
          sendTimeout: const Duration(seconds: 20),
        ),
      ) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _sessionStore.readToken();
          options.headers['x-tenant-id'] = AppConfig.tenantId;
          if (token != null) options.headers['Authorization'] = 'Bearer $token';
          handler.next(options);
        },
      ),
    );
  }

  final SessionStore _sessionStore;
  final Dio _dio;

  Future<Map<String, dynamic>> getJson(
    String path, {
    Map<String, dynamic>? query,
  }) {
    return _guard(() async {
      final res = await _dio.get<Object?>(path, queryParameters: query);
      return _map(res.data);
    });
  }

  Future<Map<String, dynamic>> postJson(
    String path, {
    Map<String, dynamic>? body,
  }) {
    return _guard(() async {
      final res = await _dio.post<Object?>(path, data: body);
      return _map(res.data);
    });
  }

  Future<Map<String, dynamic>> patchJson(
    String path, {
    Map<String, dynamic>? body,
  }) {
    return _guard(() async {
      final res = await _dio.patch<Object?>(path, data: body);
      return _map(res.data);
    });
  }

  Future<Map<String, dynamic>> uploadFile(
    String path, {
    required String filePath,
    String fieldName = 'file',
  }) {
    return _guard(() async {
      final formData = FormData.fromMap({
        fieldName: await MultipartFile.fromFile(filePath),
      });
      final res = await _dio.post<Object?>(path, data: formData);
      return _map(res.data);
    });
  }

  /// Single choke point: every request funnels through here so a raw,
  /// developer-facing DioException dump never reaches the UI.
  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on DioException catch (e) {
      throw toApiException(e);
    }
  }

  String absoluteUrl(String url) {
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    final apiRoot = AppConfig.baseUrl.replaceFirst(RegExp(r'/api/v\d+$'), '');
    return url.startsWith('/') ? '$apiRoot$url' : '$apiRoot/$url';
  }

  Map<String, dynamic> _map(Object? value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return {};
  }
}
