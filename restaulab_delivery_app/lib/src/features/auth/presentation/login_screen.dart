import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_client.dart';
import '../../../core/storage/session_store.dart';
import '../../../shared/widgets/section_card.dart';
import '../../../shared/widgets/legal_links.dart';
import '../../compliance/presentation/compliance_screen.dart';
import '../../dashboard/presentation/home_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});
  static const route = '/login';

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final phone = TextEditingController();
  final fullName = TextEditingController();
  final otp = TextEditingController();
  bool otpSent = false;
  bool loading = false;
  String? error;

  @override
  void dispose() {
    phone.dispose();
    fullName.dispose();
    otp.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            const SizedBox(height: 24),
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: Image.asset(
                    'assets/branding/food4campus_logo_concept.png',
                    width: 84,
                    height: 84,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(width: 14),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Food4Campus',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Delivery Fleet',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: Theme.of(context).colorScheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 24),
            Text(
              'Delivery partner login',
              style: Theme.of(
                context,
              ).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 8),
            const Text(
              'Go online, accept orders, track earnings, and manage payouts.',
            ),
            const SizedBox(height: 24),
            SectionCard(
              child: Column(
                children: [
                  TextField(
                    controller: phone,
                    keyboardType: TextInputType.phone,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    decoration: const InputDecoration(
                      prefixText: '+91 ',
                      labelText: 'Phone number',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: fullName,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'Full name'),
                  ),
                  if (otpSent) ...[
                    const SizedBox(height: 12),
                    TextField(
                      controller: otp,
                      keyboardType: TextInputType.number,
                      inputFormatters: [
                        FilteringTextInputFormatter.digitsOnly,
                        LengthLimitingTextInputFormatter(6),
                      ],
                      decoration: const InputDecoration(labelText: 'OTP'),
                    ),
                  ],
                  const SizedBox(height: 18),
                  if (error != null) ...[
                    Text(
                      error!,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  FilledButton(
                    onPressed: loading ? null : _submit,
                    child: Text(
                      loading
                          ? 'Please wait...'
                          : (otpSent ? 'Verify and continue' : 'Get OTP'),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            const LegalLinks(),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    final normalizedPhone = '+91${phone.text.trim()}';
    if (phone.text.trim().length != 10) {
      setState(() => error = 'Enter a valid 10 digit phone number');
      return;
    }
    if (fullName.text.trim().length < 2) {
      setState(() => error = 'Enter your full name');
      return;
    }
    if (otpSent && otp.text.trim().length != 6) {
      setState(() => error = 'Enter the 6 digit OTP');
      return;
    }

    setState(() {
      loading = true;
      error = null;
    });

    try {
      final api = ref.read(apiClientProvider);
      if (!otpSent) {
        await api.postJson('/auth/send-otp', body: {'phone': normalizedPhone});
        if (!mounted) return;
        setState(() => otpSent = true);
        return;
      }

      final response = await api.postJson(
        '/auth/delivery/verify-otp',
        body: {
          'phone': normalizedPhone,
          'otp': otp.text.trim(),
          'name': fullName.text.trim(),
        },
      );
      final data = _map(response['data']);
      final user = _map(data['user']);
      final role = '${user['role'] ?? ''}';
      if (role != 'DELIVERY_PARTNER') {
        throw Exception('This number could not be used as a delivery partner.');
      }

      await ref
          .read(sessionStoreProvider)
          .save(
            token: '${data['accessToken']}',
            refreshToken: data['refreshToken'] == null
                ? null
                : '${data['refreshToken']}',
            phone: normalizedPhone,
            name: fullName.text.trim(),
          );
      if (mounted) {
        context.go(
          user['isActive'] == true && user['isVerified'] == true
              ? HomeScreen.route
              : ComplianceScreen.route,
        );
      }
    } catch (err) {
      if (!mounted) return;
      setState(() => error = _friendlyError(err));
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }
}

Map<String, dynamic> _map(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : {};

String _friendlyError(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map && data['message'] != null) {
      return '${data['message']}';
    }
    if (error.response?.statusCode == 404) {
      return 'Delivery login is not available on the server yet. Please try again after the backend update.';
    }
    if (error.type == DioExceptionType.connectionError ||
        error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return 'Unable to connect to server.';
    }
  }
  final text = error.toString().replaceFirst('Exception: ', '');
  if (text.contains('401') || text.contains('403')) {
    return 'Login failed. Please check approval and try again.';
  }
  if (text.contains('SocketException') || text.contains('Connection')) {
    return 'Unable to connect to server.';
  }
  return text;
}
