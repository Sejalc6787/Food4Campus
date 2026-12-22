import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../providers/auth_providers.dart';
import '../../../profile/presentation/screens/terms_screen.dart';
import '../../../profile/presentation/screens/privacy_policy_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  bool _isLoginMode = true;
  bool _termsAccepted = false;
  bool _privacyAccepted = false;
  bool _readingPolicy = false;

  Future<void> _openPolicy(bool terms) async {
    if (_readingPolicy || ref.read(authNotifierProvider).isLoading) return;
    FocusManager.instance.primaryFocus?.unfocus();
    _readingPolicy = true;
    final accepted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      clipBehavior: Clip.antiAlias,
      builder: (context) => SizedBox(
        height: MediaQuery.sizeOf(context).height * 0.75,
        child: terms
            ? const TermsScreen(requiresAcceptance: true)
            : const PrivacyPolicyScreen(requiresAcceptance: true),
      ),
    );
    if (!mounted) return;
    setState(() {
      _readingPolicy = false;
      if (accepted == true) {
        if (terms) {
          _termsAccepted = true;
        } else {
          _privacyAccepted = true;
        }
      }
    });
  }

  Widget _consentCheckbox(bool terms, bool loading) {
    final accepted = terms ? _termsAccepted : _privacyAccepted;
    void toggle() {
      if (accepted) {
        setState(() {
          if (terms) {
            _termsAccepted = false;
          } else {
            _privacyAccepted = false;
          }
        });
      } else {
        _openPolicy(terms);
      }
    }

    return InkWell(
      onTap: loading ? null : toggle,
      borderRadius: BorderRadius.circular(4),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 48),
        child: Row(
          children: [
            SizedBox(
              width: 28,
              child: Checkbox(
                value: accepted,
                visualDensity: VisualDensity.compact,
                materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                onChanged: loading ? null : (_) => toggle(),
              ),
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                terms ? 'Terms & Conditions' : 'Privacy Policy',
                style: const TextStyle(fontSize: 12, height: 1.4),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  void dispose() {
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_termsAccepted ||
        !_privacyAccepted ||
        ref.read(authNotifierProvider).isLoading) {
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    final phone = '+91${_phoneController.text.trim()}';
    final auth = ref.read(authNotifierProvider.notifier);

    if (_isLoginMode) {
      final success = await auth.loginWithPassword(
        phone,
        _passwordController.text.trim(),
      );
      if (!success || !mounted) return;
      ref.invalidate(authStateProvider);
      await ref.read(authStateProvider.future);
      if (mounted) context.goNamed(RouteNames.home);
      return;
    }

    final success = await auth.sendOtp(phone);
    if (success && mounted) {
      context.pushNamed(RouteNames.otp, extra: phone);
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authNotifierProvider);
    final theme = Theme.of(context);
    final size = MediaQuery.sizeOf(context);

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      resizeToAvoidBottomInset: true,
      body: SafeArea(
        child: SingleChildScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: EdgeInsets.only(bottom: 24.h),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight: size.height - MediaQuery.paddingOf(context).vertical,
            ),
            child: Column(
              children: [
                SizedBox(
                  height: size.height * 0.34,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Image.network(
                        'https://lh3.googleusercontent.com/aida-public/AB6AXuBUxFvPKCofy8NWjfvK5WKN_eYiUCVJeiO2Tmv2nMtFE-AT-qvUlbGjvEl4i0YZX9HLw78bvoqO6EWA2BljaKi1JblXMywkM_kfSpUlWl6JPSf779MwRarQ7nWappsTOTaPpNWYrBAOxLP22Kv_GIJzYttY-P6ePoqIst-TqDUmjSvOzxYWvWvYV3VQGnCR-jZqPNUEwqMXX4wSwtCq26MnDo2rIsa8DCd6hVRwxmJeA_ApeMj5S58DYC0a6-sLuaa7Z8jGVF4ArEhu',
                        fit: BoxFit.cover,
                      ),
                      Positioned.fill(
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.bottomCenter,
                              end: Alignment.topCenter,
                              colors: [
                                theme.scaffoldBackgroundColor,
                                theme.scaffoldBackgroundColor.withValues(
                                  alpha: 0.8,
                                ),
                                Colors.transparent,
                              ],
                              stops: const [0, 0.42, 1],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 24.w),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(18.r),
                          child: Image.asset(
                            'assets/branding/food4campus_logo_concept.png',
                            width: 68.w,
                            height: 68.w,
                            fit: BoxFit.cover,
                          ),
                        ),
                        SizedBox(height: 14.h),
                        Text(
                          "Cravings?\nLet's get you fed.",
                          style: AppTextStyles.headlineLarge().copyWith(
                            fontWeight: FontWeight.w800,
                            fontSize: 32.sp,
                            height: 1.1,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        SizedBox(height: 8.h),
                        Text(
                          _isLoginMode
                              ? 'Login with phone number and password.'
                              : 'Sign up with OTP, then create password.',
                          style: AppTextStyles.bodyLarge(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.6,
                            ),
                          ),
                          textAlign: TextAlign.center,
                        ),
                        SizedBox(height: 18.h),
                        _AuthTabs(
                          isLoginMode: _isLoginMode,
                          onChanged: (value) {
                            ref
                                .read(authNotifierProvider.notifier)
                                .clearError();
                            setState(() {
                              _isLoginMode = value;
                              _passwordController.clear();
                            });
                          },
                        ),
                        SizedBox(height: 20.h),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              height: 56.h,
                              padding: EdgeInsets.symmetric(horizontal: 16.w),
                              decoration: BoxDecoration(
                                color: _getFillColor(context),
                                borderRadius: BorderRadius.circular(100.r),
                                border: Border.all(
                                  color: _getBorderColor(context),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text('IN', style: TextStyle(fontSize: 14.sp)),
                                  SizedBox(width: 8.w),
                                  Text(
                                    '+91',
                                    style: AppTextStyles.bodyLarge().copyWith(
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            SizedBox(width: 12.w),
                            Expanded(
                              child: TextFormField(
                                controller: _phoneController,
                                keyboardType: TextInputType.phone,
                                maxLength: 10,
                                inputFormatters: [
                                  FilteringTextInputFormatter.digitsOnly,
                                ],
                                style: AppTextStyles.bodyLarge().copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                                decoration: _inputDecoration(
                                  context,
                                  hintText: 'Mobile Number',
                                  icon: Icons.smartphone,
                                ).copyWith(counterText: ''),
                                validator: (value) {
                                  if (value == null || value.isEmpty) {
                                    return 'Required';
                                  }
                                  if (value.length != 10) {
                                    return '10 digits required';
                                  }
                                  return null;
                                },
                              ),
                            ),
                          ],
                        ),
                        if (_isLoginMode) ...[
                          SizedBox(height: 14.h),
                          TextFormField(
                            controller: _passwordController,
                            obscureText: true,
                            textInputAction: TextInputAction.done,
                            onFieldSubmitted: (_) => _submit(),
                            style: AppTextStyles.bodyLarge().copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                            decoration: _inputDecoration(
                              context,
                              hintText: 'Password',
                              icon: Icons.lock_outline,
                            ),
                            validator: (value) {
                              if (!_isLoginMode) return null;
                              if (value == null || value.trim().isEmpty) {
                                return 'Password required';
                              }
                              if (value.trim().length < 6) {
                                return 'Minimum 6 characters';
                              }
                              return null;
                            },
                          ),
                        ],
                        if (authState.error != null) ...[
                          SizedBox(height: 12.h),
                          Text(
                            authState.error!,
                            style: AppTextStyles.bodySmall(
                              color: theme.colorScheme.error,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                        SizedBox(height: 22.h),
                        Row(
                          children: [
                            Expanded(
                              flex: 6,
                              child: _consentCheckbox(
                                true,
                                authState.isLoading,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              flex: 5,
                              child: _consentCheckbox(
                                false,
                                authState.isLoading,
                              ),
                            ),
                          ],
                        ),
                        SizedBox(height: 12.h),
                        SizedBox(
                          width: double.infinity,
                          height: 56.h,
                          child: ElevatedButton(
                            onPressed:
                                authState.isLoading ||
                                    !_termsAccepted ||
                                    !_privacyAccepted
                                ? null
                                : _submit,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: theme.primaryColor,
                              foregroundColor: Colors.white,
                              elevation: 4,
                              shadowColor: theme.primaryColor.withValues(
                                alpha: 0.5,
                              ),
                            ),
                            child: authState.isLoading
                                ? const SizedBox(
                                    height: 24,
                                    width: 24,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 3,
                                    ),
                                  )
                                : Text(
                                    _isLoginMode ? 'Login' : 'Get OTP',
                                    style: AppTextStyles.titleMedium().copyWith(
                                      fontWeight: FontWeight.bold,
                                      color: Colors.white,
                                    ),
                                  ),
                          ),
                        ),
                        SizedBox(height: 14.h),
                        TextButton(
                          onPressed: authState.isLoading
                              ? null
                              : () async {
                                  await ref
                                      .read(authNotifierProvider.notifier)
                                      .continueAsGuest();
                                  if (!context.mounted) return;
                                  context.goNamed(RouteNames.home);
                                },
                          child: Text(
                            'Skip and continue as Guest',
                            style: AppTextStyles.titleSmall().copyWith(
                              fontWeight: FontWeight.bold,
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.6,
                              ),
                            ),
                          ),
                        ),
                        SizedBox(height: 8.h),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDecoration(
    BuildContext context, {
    required String hintText,
    required IconData icon,
  }) {
    final theme = Theme.of(context);
    return InputDecoration(
      hintText: hintText,
      hintStyle: AppTextStyles.bodyLarge(
        color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
      ),
      prefixIcon: Icon(
        icon,
        color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
      ),
      filled: true,
      fillColor: _getFillColor(context),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12.r),
        borderSide: BorderSide(color: _getBorderColor(context)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12.r),
        borderSide: BorderSide(color: _getBorderColor(context)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12.r),
        borderSide: BorderSide(color: theme.primaryColor, width: 2),
      ),
      contentPadding: EdgeInsets.symmetric(vertical: 18.h, horizontal: 16.w),
    );
  }

  Color _getFillColor(BuildContext context) {
    return Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF2C2219)
        : Colors.grey.shade50;
  }

  Color _getBorderColor(BuildContext context) {
    return Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF4A3B30)
        : Colors.grey.shade200;
  }
}

class _AuthTabs extends StatelessWidget {
  const _AuthTabs({required this.isLoginMode, required this.onChanged});

  final bool isLoginMode;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(14.r),
      ),
      child: Row(
        children: [
          Expanded(
            child: _TabButton(
              text: 'Login',
              selected: isLoginMode,
              onTap: () => onChanged(true),
            ),
          ),
          Expanded(
            child: _TabButton(
              text: 'Sign up',
              selected: !isLoginMode,
              onTap: () => onChanged(false),
            ),
          ),
        ],
      ),
    );
  }
}

class _TabButton extends StatelessWidget {
  const _TabButton({
    required this.text,
    required this.selected,
    required this.onTap,
  });

  final String text;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return InkWell(
      borderRadius: BorderRadius.circular(10.r),
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        height: 42.h,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? theme.colorScheme.surface : Colors.transparent,
          borderRadius: BorderRadius.circular(10.r),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Text(
          text,
          style: AppTextStyles.titleSmall().copyWith(
            fontWeight: FontWeight.w800,
            color: selected
                ? theme.colorScheme.onSurface
                : theme.colorScheme.onSurface.withValues(alpha: 0.55),
          ),
        ),
      ),
    );
  }
}
