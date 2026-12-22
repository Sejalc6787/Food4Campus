import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../../core/storage/local_storage.dart';

/// Onboarding Screen — Beautiful food delivery introduction
class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen>
    with TickerProviderStateMixin {
  final _pageController = PageController();
  int _currentPage = 0;
  late AnimationController _floatController;
  late AnimationController _fadeController;

  final _pages = const [
    _OnboardingPageData(
      icon: Icons.restaurant_menu_rounded,
      secondaryIcon: Icons.star_rounded,
      tertiaryIcon: Icons.favorite_rounded,
      title: 'Discover\nAmazing Restaurants',
      description:
          'Explore hundreds of restaurants near you with curated menus, real reviews, and exclusive deals.',
      gradientColors: [Color(0xFFFF6B35), Color(0xFFFF8F61)],
      bgDecorationColor: Color(0xFFFFF0E8),
      iconBgColor: Color(0xFFFF6B35),
      accentEmoji: '🍽️',
    ),
    _OnboardingPageData(
      icon: Icons.touch_app_rounded,
      secondaryIcon: Icons.add_shopping_cart_rounded,
      tertiaryIcon: Icons.tune_rounded,
      title: 'Customize &\nOrder with Ease',
      description:
          'Personalize every dish with add-ons, special instructions, and dietary preferences. Your food, your way.',
      gradientColors: [Color(0xFF6C63FF), Color(0xFF8B83FF)],
      bgDecorationColor: Color(0xFFF0EFFF),
      iconBgColor: Color(0xFF6C63FF),
      accentEmoji: '🛒',
    ),
    _OnboardingPageData(
      icon: Icons.delivery_dining_rounded,
      secondaryIcon: Icons.location_on_rounded,
      tertiaryIcon: Icons.speed_rounded,
      title: 'Lightning Fast\nDelivery',
      description:
          'Track your order in real-time from kitchen to doorstep. Fresh food, delivered fast.',
      gradientColors: [Color(0xFF00C853), Color(0xFF4ADE80)],
      bgDecorationColor: Color(0xFFE8FFF0),
      iconBgColor: Color(0xFF00C853),
      accentEmoji: '🚀',
    ),
  ];

  @override
  void initState() {
    super.initState();
    _floatController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 3),
    )..repeat(reverse: true);

    _fadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
      value: 1.0,
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    _floatController.dispose();
    _fadeController.dispose();
    super.dispose();
  }

  Future<void> _completeOnboarding() async {
    try {
      final localStorage = ref.read(localStorageServiceProvider);
      await localStorage.setOnboardingComplete();
    } catch (_) {}
    if (mounted) {
      context.goNamed(RouteNames.login);
    }
  }

  void _nextPage() {
    if (_currentPage == _pages.length - 1) {
      _completeOnboarding();
    } else {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final pageData = _pages[_currentPage];

    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            // Top bar with skip
            Padding(
              padding: EdgeInsets.symmetric(
                horizontal: 20.w,
                vertical: 8.h,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Page counter
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 12.w,
                      vertical: 6.h,
                    ),
                    decoration: BoxDecoration(
                      color: pageData.bgDecorationColor,
                      borderRadius: BorderRadius.circular(20.r),
                    ),
                    child: Text(
                      '${_currentPage + 1}/${_pages.length}',
                      style: AppTextStyles.labelMedium(
                        color: pageData.iconBgColor,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: _completeOnboarding,
                    child: Text(
                      'Skip',
                      style: AppTextStyles.labelLarge(
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Page view
            Expanded(
              child: PageView.builder(
                controller: _pageController,
                itemCount: _pages.length,
                onPageChanged: (index) {
                  setState(() => _currentPage = index);
                  _fadeController.forward(from: 0);
                },
                itemBuilder: (context, index) => _OnboardingPage(
                  data: _pages[index],
                  floatAnimation: _floatController,
                  isActive: index == _currentPage,
                ),
              ),
            ),

            // Bottom section
            Padding(
              padding: EdgeInsets.fromLTRB(24.w, 0, 24.w, 16.h),
              child: Column(
                children: [
                  // Animated dots indicator
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      _pages.length,
                      (index) => AnimatedContainer(
                        duration: const Duration(milliseconds: 400),
                        curve: Curves.easeOutCubic,
                        margin: EdgeInsets.symmetric(horizontal: 4.w),
                        width: _currentPage == index ? 32.w : 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(
                          gradient: _currentPage == index
                              ? LinearGradient(
                                  colors: _pages[index].gradientColors,
                                )
                              : null,
                          color: _currentPage == index
                              ? null
                              : theme.colorScheme.onSurface.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                      ),
                    ),
                  ),

                  SizedBox(height: 32.h),

                  // CTA button with gradient
                  Container(
                    width: double.infinity,
                    height: 56.h,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: pageData.gradientColors,
                      ),
                      borderRadius: BorderRadius.circular(16.r),
                      boxShadow: [
                        BoxShadow(
                          color: pageData.gradientColors.first.withValues(alpha: 0.3),
                          blurRadius: 20,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        onTap: _nextPage,
                        borderRadius: BorderRadius.circular(16.r),
                        child: Center(
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                _currentPage == _pages.length - 1
                                    ? 'Get Started'
                                    : 'Continue',
                                style: AppTextStyles.titleMedium(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              SizedBox(width: 8.w),
                              Icon(
                                _currentPage == _pages.length - 1
                                    ? Icons.arrow_forward_rounded
                                    : Icons.arrow_forward_rounded,
                                color: Colors.white,
                                size: 20.w,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),

                  SizedBox(height: 16.h),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Data class for onboarding page content
class _OnboardingPageData {
  final IconData icon;
  final IconData secondaryIcon;
  final IconData tertiaryIcon;
  final String title;
  final String description;
  final List<Color> gradientColors;
  final Color bgDecorationColor;
  final Color iconBgColor;
  final String accentEmoji;

  const _OnboardingPageData({
    required this.icon,
    required this.secondaryIcon,
    required this.tertiaryIcon,
    required this.title,
    required this.description,
    required this.gradientColors,
    required this.bgDecorationColor,
    required this.iconBgColor,
    required this.accentEmoji,
  });
}

/// Single onboarding page with illustrations
class _OnboardingPage extends StatelessWidget {
  final _OnboardingPageData data;
  final AnimationController floatAnimation;
  final bool isActive;

  const _OnboardingPage({
    required this.data,
    required this.floatAnimation,
    required this.isActive,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 24.w),
      child: Column(
        children: [
          // Illustration area
          Expanded(
            flex: 5,
            child: Center(
              child: AnimatedBuilder(
                animation: floatAnimation,
                builder: (context, child) {
                  final floatValue =
                      math.sin(floatAnimation.value * math.pi) * 12;
                  return Transform.translate(
                    offset: Offset(0, floatValue),
                    child: child,
                  );
                },
                child: _buildIllustration(),
              ),
            ),
          ),

          // Text content
          Expanded(
            flex: 3,
            child: Column(
              children: [
                // Emoji accent
                Text(
                  data.accentEmoji,
                  style: TextStyle(fontSize: 32.sp),
                ),
                SizedBox(height: 12.h),

                // Title
                Text(
                  data.title,
                  style: AppTextStyles.headlineMedium(
                    fontWeight: FontWeight.w800,
                  ),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 16.h),

                // Description
                Text(
                  data.description,
                  style: AppTextStyles.bodyLarge(
                    color: const Color(0xFF666666),
                  ),
                  textAlign: TextAlign.center,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildIllustration() {
    return SizedBox(
      width: 280.w,
      height: 280.w,
      child: Stack(
        alignment: Alignment.center,
        children: [
          // Background circles
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: data.bgDecorationColor,
              ),
            ),
          ),

          // Inner gradient circle
          Positioned(
            child: Container(
              width: 200.w,
              height: 200.w,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    data.gradientColors.first.withValues(alpha: 0.15),
                    data.gradientColors.last.withValues(alpha: 0.05),
                  ],
                ),
              ),
            ),
          ),

          // Main icon
          Container(
            width: 100.w,
            height: 100.w,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: data.gradientColors,
              ),
              borderRadius: BorderRadius.circular(28.r),
              boxShadow: [
                BoxShadow(
                  color: data.iconBgColor.withValues(alpha: 0.3),
                  blurRadius: 24,
                  offset: const Offset(0, 12),
                ),
              ],
            ),
            child: Icon(
              data.icon,
              size: 48.w,
              color: Colors.white,
            ),
          ),

          // Secondary floating icon (top-right)
          Positioned(
            top: 40.w,
            right: 30.w,
            child: _FloatingBubble(
              icon: data.secondaryIcon,
              color: data.gradientColors.first,
              size: 48.w,
            ),
          ),

          // Tertiary floating icon (bottom-left)
          Positioned(
            bottom: 50.w,
            left: 25.w,
            child: _FloatingBubble(
              icon: data.tertiaryIcon,
              color: data.gradientColors.last,
              size: 40.w,
            ),
          ),

          // Small decorative dots
          Positioned(
            top: 80.w,
            left: 45.w,
            child: _DotDecoration(color: data.gradientColors.first, size: 8.w),
          ),
          Positioned(
            bottom: 35.w,
            right: 55.w,
            child: _DotDecoration(color: data.gradientColors.last, size: 10.w),
          ),
          Positioned(
            top: 30.w,
            left: 100.w,
            child: _DotDecoration(color: data.gradientColors.first, size: 6.w),
          ),
        ],
      ),
    );
  }
}

/// Floating icon bubble decoration
class _FloatingBubble extends StatelessWidget {
  final IconData icon;
  final Color color;
  final double size;

  const _FloatingBubble({
    required this.icon,
    required this.color,
    required this.size,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(size * 0.3),
        boxShadow: [
          BoxShadow(
            color: color.withValues(alpha: 0.2),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Icon(
        icon,
        size: size * 0.5,
        color: color,
      ),
    );
  }
}

/// Small dot decoration
class _DotDecoration extends StatelessWidget {
  final Color color;
  final double size;

  const _DotDecoration({required this.color, required this.size});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.4),
        shape: BoxShape.circle,
      ),
    );
  }
}
