import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:pin_code_fields/pin_code_fields.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/auth_providers.dart';

class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key, required this.phoneNumber});

  final String phoneNumber;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _otpController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  Timer? _resendTimer;
  int _resendSeconds = 30;
  bool _canResend = false;
  bool _otpVerified = false;
  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;

  bool get _passwordsMatch =>
      _passwordController.text.trim() == _confirmPasswordController.text.trim();

  @override
  void initState() {
    super.initState();
    _startResendTimer();
  }

  @override
  void dispose() {
    _otpController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _resendTimer?.cancel();
    super.dispose();
  }

  void _startResendTimer() {
    _resendSeconds = 30;
    _canResend = false;
    _resendTimer?.cancel();
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      setState(() {
        if (_resendSeconds > 0) {
          _resendSeconds--;
        } else {
          _canResend = true;
          timer.cancel();
        }
      });
    });
  }

  Future<void> _validateOtp() async {
    if (_otpController.text.length != 6) {
      _showError('Enter 6-digit OTP');
      return;
    }

    final success = await ref
        .read(authNotifierProvider.notifier)
        .validateOtp(_otpController.text, phoneNumber: widget.phoneNumber);

    if (!success || !mounted) return;

    setState(() => _otpVerified = true);
    FocusScope.of(context).unfocus();
  }

  Future<void> _createAccount() async {
    final password = _passwordController.text.trim();
    final confirmPassword = _confirmPasswordController.text.trim();

    if (password.length < 6) {
      _showError('Password must be at least 6 characters');
      return;
    }
    if (password != confirmPassword) {
      _showError(
        'Passwords do not match. Check both fields with the eye icons.',
      );
      return;
    }

    final success = await ref
        .read(authNotifierProvider.notifier)
        .verifyOtp(
          _otpController.text,
          phoneNumber: widget.phoneNumber,
          password: password,
        );

    if (!success || !mounted) return;

    _resendTimer?.cancel();
    final authState = ref.read(authNotifierProvider);

    ref.invalidate(authStateProvider);
    await ref.read(authStateProvider.future);

    if (!mounted) return;

    if (authState.isNewUser) {
      context.goNamed(RouteNames.profileSetup);
    } else {
      context.goNamed(RouteNames.home);
    }
  }

  Future<void> _resendOtp() async {
    if (!_canResend) return;

    final success = await ref
        .read(authNotifierProvider.notifier)
        .sendOtp(widget.phoneNumber);
    if (!success || !mounted) return;

    setState(() {
      _otpVerified = false;
      _otpController.clear();
      _passwordController.clear();
      _confirmPasswordController.clear();
    });
    _startResendTimer();
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final theme = Theme.of(context);

    return Scaffold(
      resizeToAvoidBottomInset: true,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: EdgeInsets.fromLTRB(
            AppSpacing.pagePaddingHorizontal,
            20.h,
            AppSpacing.pagePaddingHorizontal,
            24.h + MediaQuery.viewInsetsOf(context).bottom,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Verify OTP', style: AppTextStyles.headlineLarge()),
              SizedBox(height: 8.h),
              Text(
                _otpVerified
                    ? 'OTP verified. Create password to finish signup.'
                    : 'Enter the 6-digit code sent to',
                style: AppTextStyles.bodyLarge(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              ),
              SizedBox(height: 4.h),
              Text(
                widget.phoneNumber,
                style: AppTextStyles.bodyLarge(fontWeight: FontWeight.w600),
              ),
              SizedBox(height: 32.h),
              PinCodeTextField(
                appContext: context,
                controller: _otpController,
                length: 6,
                enabled: !_otpVerified,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                animationType: AnimationType.fade,
                pinTheme: PinTheme(
                  shape: PinCodeFieldShape.box,
                  borderRadius: BorderRadius.circular(12.r),
                  fieldHeight: 56.h,
                  fieldWidth: 48.w,
                  activeFillColor: theme.colorScheme.surface,
                  inactiveFillColor: theme.colorScheme.surface,
                  selectedFillColor: theme.colorScheme.surface,
                  disabledColor: theme.colorScheme.primary,
                  activeColor: theme.colorScheme.primary,
                  inactiveColor: theme.dividerColor,
                  selectedColor: theme.colorScheme.primary,
                ),
                enableActiveFill: true,
                onChanged: (_) {
                  if (_otpVerified) setState(() => _otpVerified = false);
                },
              ),
              if (_otpVerified) ...[
                SizedBox(height: 20.h),
                TextField(
                  controller: _passwordController,
                  autofocus: true,
                  obscureText: _obscurePassword,
                  autocorrect: false,
                  enableSuggestions: false,
                  textCapitalization: TextCapitalization.none,
                  textInputAction: TextInputAction.next,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    labelText: 'Create Password',
                    hintText: 'Minimum 6 characters',
                    prefixIcon: const Icon(Icons.lock_outline),
                    suffixIcon: IconButton(
                      tooltip: _obscurePassword
                          ? 'Show password'
                          : 'Hide password',
                      onPressed: () =>
                          setState(() => _obscurePassword = !_obscurePassword),
                      icon: Icon(
                        _obscurePassword
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                  ),
                ),
                SizedBox(height: 12.h),
                TextField(
                  controller: _confirmPasswordController,
                  obscureText: _obscureConfirmPassword,
                  autocorrect: false,
                  enableSuggestions: false,
                  textCapitalization: TextCapitalization.none,
                  textInputAction: TextInputAction.done,
                  onChanged: (_) => setState(() {}),
                  onSubmitted: (_) => _createAccount(),
                  decoration: InputDecoration(
                    labelText: 'Confirm Password',
                    prefixIcon: const Icon(Icons.lock_reset_outlined),
                    suffixIcon: IconButton(
                      tooltip: _obscureConfirmPassword
                          ? 'Show password'
                          : 'Hide password',
                      onPressed: () => setState(
                        () =>
                            _obscureConfirmPassword = !_obscureConfirmPassword,
                      ),
                      icon: Icon(
                        _obscureConfirmPassword
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                      ),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                  ),
                ),
                if (_confirmPasswordController.text.isNotEmpty &&
                    !_passwordsMatch) ...[
                  SizedBox(height: 8.h),
                  Text(
                    'Passwords do not match',
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.error,
                    ),
                  ),
                ],
              ],
              SizedBox(height: 18.h),
              Center(
                child: _canResend
                    ? TextButton(
                        onPressed: _resendOtp,
                        child: Text(
                          'Resend OTP',
                          style: AppTextStyles.labelLarge(
                            color: theme.colorScheme.primary,
                          ),
                        ),
                      )
                    : Text(
                        'Resend OTP in ${_resendSeconds}s',
                        style: AppTextStyles.bodyMedium(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
              ),
              if (authState.error != null) ...[
                SizedBox(height: 16.h),
                Container(
                  padding: EdgeInsets.all(12.w),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.error.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        Icons.error_outline,
                        color: theme.colorScheme.error,
                        size: 20.w,
                      ),
                      SizedBox(width: 8.w),
                      Expanded(
                        child: Text(
                          authState.error!,
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.error,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              SizedBox(height: 24.h),
              AppButton(
                text: _otpVerified ? 'Create account' : 'Verify OTP',
                isLoading: authState.isLoading,
                onPressed: _otpVerified ? _createAccount : _validateOtp,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
