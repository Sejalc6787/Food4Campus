import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class CustomerLoginOtpAuthenticationScreen extends StatefulWidget {
  const CustomerLoginOtpAuthenticationScreen({super.key});

  @override
  State<CustomerLoginOtpAuthenticationScreen> createState() => _CustomerLoginOtpAuthenticationScreenState();
}

class _CustomerLoginOtpAuthenticationScreenState extends State<CustomerLoginOtpAuthenticationScreen> {
  final _phoneController = TextEditingController();

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final size = MediaQuery.of(context).size;

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      body: SingleChildScrollView(
        child: SizedBox(
          height: size.height,
          child: Column(
            children: [
              // Image Header built with a Stack
              SizedBox(
                height: size.height * 0.45,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    // Hero Image
                    Image.network(
                      'https://lh3.googleusercontent.com/aida-public/AB6AXuBUxFvPKCofy8NWjfvK5WKN_eYiUCVJeiO2Tmv2nMtFE-AT-qvUlbGjvEl4i0YZX9HLw78bvoqO6EWA2BljaKi1JblXMywkM_kfSpUlWl6JPSf779MwRarQ7nWappsTOTaPpNWYrBAOxLP22Kv_GIJzYttY-P6ePoqIst-TqDUmjSvOzxYWvWvYV3VQGnCR-jZqPNUEwqMXX4wSwtCq26MnDo2rIsa8DCd6hVRwxmJeA_ApeMj5S58DYC0a6-sLuaa7Z8jGVF4ArEhu',
                      fit: BoxFit.cover,
                    ),
                    // Gradient overlays
                    Positioned.fill(
                      child: Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.bottomCenter,
                            end: Alignment.topCenter,
                            colors: [
                              theme.scaffoldBackgroundColor,
                              theme.scaffoldBackgroundColor.withValues(alpha: 0.8),
                              Colors.transparent,
                            ],
                            stops: const [0.0, 0.4, 1.0],
                          ),
                        ),
                      ),
                    ),
                    // White App Name Pill
                    Positioned(
                      top: 48.h,
                      left: 0,
                      right: 0,
                      child: Center(
                        child: Container(
                          padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 8.h),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(100.r),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.1),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.restaurant_menu, color: theme.primaryColor, size: 24.sp),
                              SizedBox(width: 8.w),
                              Text(
                                'Food4Campus',
                                style: AppTextStyles.headlineMedium().copyWith(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 20.sp,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // Content Area
              Expanded(
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 24.w),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Transform.translate(
                        offset: Offset(0, -20.h),
                        child: Column(
                          children: [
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
                              "Login or sign up to find food near you.",
                              style: AppTextStyles.bodyLarge(
                                color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      ),
                      
                      SizedBox(height: 24.h),

                      // Inputs (Country Code + Phone Number)
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Country Code Dropdown
                          Container(
                            height: 56.h,
                            padding: EdgeInsets.symmetric(horizontal: 16.w),
                            decoration: BoxDecoration(
                              color: _getFillColor(context),
                              borderRadius: BorderRadius.circular(100.r),
                              border: Border.all(color: _getBorderColor(context)),
                            ),
                            child: Row(
                              children: [
                                Text("🇮🇳", style: TextStyle(fontSize: 20.sp)),
                                SizedBox(width: 8.w),
                                Text("+91", style: AppTextStyles.bodyLarge().copyWith(fontWeight: FontWeight.w600)),
                                SizedBox(width: 4.w),
                                Icon(Icons.expand_more, size: 20.sp, color: theme.colorScheme.onSurface.withValues(alpha: 0.5)),
                              ],
                            ),
                          ),
                          SizedBox(width: 12.w),
                          
                          // Phone Input
                          Expanded(
                            child: TextFormField(
                              controller: _phoneController,
                              keyboardType: TextInputType.phone,
                              maxLength: 10,
                              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                              style: AppTextStyles.bodyLarge().copyWith(fontWeight: FontWeight.w600),
                              decoration: InputDecoration(
                                hintText: 'Mobile Number',
                                hintStyle: AppTextStyles.bodyLarge(color: theme.colorScheme.onSurface.withValues(alpha: 0.4)),
                                prefixIcon: Icon(Icons.smartphone, color: theme.colorScheme.onSurface.withValues(alpha: 0.4)),
                                counterText: '',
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
                              ),
                            ),
                          ),
                        ],
                      ),
                      
                      SizedBox(height: 24.h),

                      // Get OTP Button
                      SizedBox(
                        width: double.infinity,
                        height: 56.h,
                        child: ElevatedButton(
                          onPressed: () {},
                          style: ElevatedButton.styleFrom(
                            backgroundColor: theme.primaryColor,
                            foregroundColor: Colors.white,
                            elevation: 4,
                            shadowColor: theme.primaryColor.withValues(alpha: 0.5),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                'Get OTP',
                                style: AppTextStyles.titleMedium().copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                ),
                              ),
                              SizedBox(width: 8.w),
                              Icon(Icons.arrow_forward, size: 20.sp),
                            ],
                          ),
                        ),
                      ),

                      const Spacer(),

                      // Bottom Actions
                      TextButton(
                        onPressed: () {},
                        child: Text(
                          'Skip and continue as Guest',
                          style: AppTextStyles.titleSmall().copyWith(
                            fontWeight: FontWeight.bold,
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                          ),
                        ),
                      ),
                      
                      SizedBox(height: 8.h),

                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 24.w),
                        child: Text(
                          'By continuing, you agree to our Terms of Service and Privacy Policy.',
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                      
                      SizedBox(height: 24.h),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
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
