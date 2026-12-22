import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_mobile/core/network/api_response.dart';
import 'package:restaulab_mobile/core/network/dio_client.dart';
import 'package:restaulab_mobile/core/storage/local_storage.dart';
import 'package:restaulab_mobile/core/storage/secure_storage.dart';
import 'package:restaulab_mobile/features/auth/data/repositories/auth_repository.dart';
import 'package:restaulab_mobile/features/auth/presentation/providers/auth_providers.dart';

class _Repository implements AuthRepository {
  String? phone;
  String? password;

  @override
  Future<bool> validateOtp(String phoneNumber, String otp) async {
    phone = phoneNumber;
    return true;
  }

  @override
  Future<AuthTokens> verifyOtp(
    String phoneNumber,
    String otp, {
    String? password,
  }) async {
    phone = phoneNumber;
    this.password = password;
    throw Exception('OTP expired');
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _SecureStorage implements SecureStorageService {
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _LocalStorage implements LocalStorageService {
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _DioClient implements DioClient {
  @override
  set onAuthInvalidated(void Function()? callback) {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  late _Repository repository;
  late AuthNotifier notifier;

  setUp(() {
    repository = _Repository();
    notifier = AuthNotifier(
      repository: repository,
      secureStorage: _SecureStorage(),
      localStorage: _LocalStorage(),
      dioClient: _DioClient(),
    );
  });
  tearDown(() => notifier.dispose());

  test('Validation uses screen phone even with empty auth state', () async {
    expect(
      await notifier.validateOtp('999732', phoneNumber: '+917978365411'),
      isTrue,
    );
    expect(repository.phone, '+917978365411');
    expect(notifier.state.error, isNull);
  });

  test('Password creation uses screen phone after auth state reset', () async {
    notifier.restoreSession(const AuthState(phoneNumber: '+919999999999'));
    notifier.restoreSession(const AuthState());
    expect(
      await notifier.verifyOtp(
        '999732',
        phoneNumber: '+917978365411',
        password: 'Review@123',
      ),
      isFalse,
    );
    expect(repository.phone, '+917978365411');
    expect(repository.password, 'Review@123');
    expect(notifier.state.error, 'OTP expired');
    expect(notifier.state.isAuthenticated, isFalse);
  });
}
