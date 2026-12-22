import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

final sessionStoreProvider = Provider((ref) => const SessionStore());

class SessionStore {
  const SessionStore();

  static const _tokenKey = 'delivery_access_token';
  static const _refreshTokenKey = 'delivery_refresh_token';
  static const _phoneKey = 'delivery_phone';
  static const _nameKey = 'delivery_name';

  FlutterSecureStorage get _storage => const FlutterSecureStorage();

  Future<String?> readToken() => _storage.read(key: _tokenKey);
  Future<String?> readRefreshToken() => _storage.read(key: _refreshTokenKey);
  Future<String?> readPhone() => _storage.read(key: _phoneKey);
  Future<String?> readName() => _storage.read(key: _nameKey);

  Future<void> save({
    required String token,
    String? refreshToken,
    required String phone,
    String? name,
  }) async {
    await _storage.write(key: _tokenKey, value: token);
    if (refreshToken != null) {
      await _storage.write(key: _refreshTokenKey, value: refreshToken);
    }
    await _storage.write(key: _phoneKey, value: phone);
    final cleanName = name?.trim();
    if (cleanName != null && cleanName.isNotEmpty) {
      await _storage.write(key: _nameKey, value: cleanName);
    }
  }

  Future<void> clear() async {
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _refreshTokenKey);
    await _storage.delete(key: _phoneKey);
    await _storage.delete(key: _nameKey);
  }
}
