import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../data/repositories/cart_repository.dart';
import '../providers/cart_providers.dart';

/// Coupon List Screen - Shows available coupons
class CouponListScreen extends ConsumerStatefulWidget {
  const CouponListScreen({super.key});

  @override
  ConsumerState<CouponListScreen> createState() => _CouponListScreenState();
}

class _CouponListScreenState extends ConsumerState<CouponListScreen> {
  final _codeController = TextEditingController();
  bool _isApplying = false;

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _applyCoupon(Coupon coupon) async {
    if (!coupon.isApplicable) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('This coupon is not unlocked yet')),
      );
      return;
    }

    setState(() => _isApplying = true);

    try {
      final cartState = ref.read(cartProvider);
      final repository = ref.read(cartRepositoryProvider);
      final discount = await repository.applyCoupon(
        couponCode: coupon.code,
        subtotal: cartState.subtotal,
      );

      ref
          .read(cartProvider.notifier)
          .applyCoupon(coupon.code, discountAmount: discount);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Coupon ${coupon.code} applied! You save ₹${discount.toInt()}',
            ),
          ),
        );
        context.pop();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Failed to apply coupon: $e')));
      }
    } finally {
      if (mounted) setState(() => _isApplying = false);
    }
  }

  Future<void> _applyCustomCode() async {
    final code = _codeController.text.trim().toUpperCase();
    if (code.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a coupon code')),
      );
      return;
    }

    // Try to find in available coupons
    final couponsAsync = ref.read(availableCouponsProvider);
    final coupons = couponsAsync.valueOrNull ?? [];
    final coupon = coupons
        .where((c) => c.code.toUpperCase() == code)
        .firstOrNull;

    if (coupon != null) {
      await _applyCoupon(coupon);
      return;
    }

    setState(() => _isApplying = true);
    try {
      final cartState = ref.read(cartProvider);
      final repository = ref.read(cartRepositoryProvider);
      final discount = await repository.applyCoupon(
        couponCode: code,
        subtotal: cartState.subtotal,
      );
      ref
          .read(cartProvider.notifier)
          .applyCoupon(code, discountAmount: discount);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Coupon $code applied! You save ₹${discount.toInt()}',
            ),
          ),
        );
        context.pop();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _isApplying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final cartState = ref.watch(cartProvider);
    final appliedCode = cartState.couponCode;

    return Scaffold(
      backgroundColor: theme.brightness == Brightness.dark
          ? theme.scaffoldBackgroundColor
          : const Color(0xFFF5F7FC),
      appBar: AppBar(title: const Text('Coupons')),
      bottomNavigationBar: appliedCode != null
          ? _SelectedCouponBar(code: appliedCode, discount: cartState.discount)
          : null,
      body: Column(
        children: [
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Container(
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest.withValues(
                  alpha: 0.45,
                ),
                borderRadius: BorderRadius.circular(28.r),
                border: Border.all(
                  color: theme.dividerColor.withValues(alpha: 0.25),
                ),
              ),
              padding: EdgeInsets.symmetric(horizontal: 14.w),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _codeController,
                      textCapitalization: TextCapitalization.characters,
                      decoration: InputDecoration(
                        hintText: 'Have a coupon code? Type here',
                        border: InputBorder.none,
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(vertical: 10.h),
                        hintStyle: AppTextStyles.bodyMedium(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.45,
                          ),
                        ),
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: _isApplying ? null : _applyCustomCode,
                    child: Text(
                      'APPLY',
                      style: AppTextStyles.labelLarge(
                        color: theme.colorScheme.primary,
                      ).copyWith(fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Available Coupons
          Expanded(
            child: Consumer(
              builder: (context, ref, child) {
                final couponsAsync = ref.watch(availableCouponsProvider);
                final cartState = ref.watch(cartProvider);
                final cartTotal = cartState.subtotal;

                return couponsAsync.when(
                  data: (coupons) {
                    if (coupons.isEmpty) {
                      return const Center(
                        child: AppEmptyState(
                          icon: Icons.local_offer_outlined,
                          title: 'No coupons available',
                          subtitle: 'Check back later for offers',
                        ),
                      );
                    }
                    return ListView(
                      padding: EdgeInsets.all(16.w),
                      children: [
                        const _OffersBanner(),
                        SizedBox(height: 14.h),
                        Container(
                          decoration: BoxDecoration(
                            color: theme.colorScheme.surface,
                            borderRadius: BorderRadius.circular(16.r),
                            border: Border.all(
                              color: theme.dividerColor.withValues(alpha: 0.12),
                            ),
                          ),
                          child: Column(
                            children: [
                              Padding(
                                padding: EdgeInsets.fromLTRB(
                                  16.w,
                                  14.h,
                                  16.w,
                                  4.h,
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        'Restaurant coupons',
                                        style: AppTextStyles.titleMedium()
                                            .copyWith(
                                              fontWeight: FontWeight.bold,
                                            ),
                                      ),
                                    ),
                                    if (appliedCode != null)
                                      TextButton(
                                        onPressed: () {
                                          ref
                                              .read(cartProvider.notifier)
                                              .removeCoupon();
                                        },
                                        child: Text(
                                          'Clear',
                                          style: AppTextStyles.labelLarge(
                                            color: Colors.red,
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              ...coupons.map(
                                (coupon) => _CouponCard(
                                  coupon: coupon,
                                  cartTotal: cartTotal,
                                  isSelected: appliedCode == coupon.code,
                                  onApply: () => _applyCoupon(coupon),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    );
                  },
                  loading: () =>
                      const Center(child: CircularProgressIndicator()),
                  error: (err, _) => Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Text('Failed to load coupons'),
                        TextButton(
                          onPressed: () =>
                              ref.invalidate(availableCouponsProvider),
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _OffersBanner extends StatelessWidget {
  const _OffersBanner();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      height: 108.h,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: const Color(0xFFFFE7B7),
        borderRadius: BorderRadius.circular(18.r),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  'Offers for your order',
                  style: AppTextStyles.titleMedium().copyWith(
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF26303F),
                  ),
                ),
                SizedBox(height: 6.h),
                Text(
                  'Apply restaurant coupons before checkout',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: 12.w),
          Container(
            width: 74.w,
            height: 74.w,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.75),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.local_offer_rounded,
              color: theme.colorScheme.primary,
              size: 36.sp,
            ),
          ),
        ],
      ),
    );
  }
}

class _CouponCard extends StatelessWidget {
  final Coupon coupon;
  final double cartTotal;
  final bool isSelected;
  final VoidCallback onApply;

  const _CouponCard({
    required this.coupon,
    required this.cartTotal,
    required this.isSelected,
    required this.onApply,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isApplicable =
        coupon.isApplicable &&
        (coupon.minOrderAmount == null || cartTotal >= coupon.minOrderAmount!);

    final lockAmount = coupon.remainingAmount > 0
        ? coupon.remainingAmount
        : (coupon.minOrderAmount ?? 0) - cartTotal;

    return InkWell(
      onTap: isApplicable ? onApply : null,
      child: Padding(
        padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 14.h),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 22.w,
              height: 22.w,
              margin: EdgeInsets.only(top: 2.h),
              decoration: BoxDecoration(
                color: isApplicable
                    ? theme.colorScheme.primary.withValues(alpha: 0.12)
                    : Colors.grey.shade200,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.percent_rounded,
                size: 14.sp,
                color: isApplicable ? theme.colorScheme.primary : Colors.grey,
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    coupon.headline,
                    style: AppTextStyles.titleSmall().copyWith(
                      fontWeight: FontWeight.bold,
                      color: isApplicable
                          ? theme.colorScheme.onSurface
                          : theme.colorScheme.onSurface.withValues(alpha: 0.45),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    isApplicable
                        ? 'Save ₹${_estimatedDiscount(cartTotal).toStringAsFixed(0)} with this code'
                        : 'Add eligible items worth ₹${lockAmount.clamp(0, double.infinity).toStringAsFixed(0)} more to unlock',
                    style: AppTextStyles.bodySmall(
                      color: isApplicable
                          ? theme.colorScheme.primary
                          : Colors.deepOrange.shade700,
                    ).copyWith(fontWeight: FontWeight.w600),
                  ),
                  if (coupon.description.isNotEmpty) ...[
                    SizedBox(height: 3.h),
                    Text(
                      coupon.description,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.55,
                        ),
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                  SizedBox(height: 8.h),
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 8.w,
                      vertical: 4.h,
                    ),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4.r),
                      border: Border.all(
                        color: theme.dividerColor.withValues(alpha: 0.25),
                      ),
                    ),
                    child: Text(
                      coupon.code,
                      style: AppTextStyles.labelSmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.7,
                        ),
                      ).copyWith(letterSpacing: 0.4),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(width: 8.w),
            Icon(
              isSelected
                  ? Icons.radio_button_checked
                  : Icons.radio_button_unchecked,
              color: isSelected
                  ? theme.colorScheme.primary
                  : theme.colorScheme.onSurface.withValues(alpha: 0.28),
              size: 24.sp,
            ),
          ],
        ),
      ),
    );
  }

  double _estimatedDiscount(double cartTotal) {
    if (coupon.type == 'percentage') {
      final discount = (cartTotal * coupon.value) / 100;
      return coupon.maxDiscount != null && discount > coupon.maxDiscount!
          ? coupon.maxDiscount!
          : discount;
    }

    return coupon.value > cartTotal ? cartTotal : coupon.value;
  }
}

class _SelectedCouponBar extends StatelessWidget {
  final String code;
  final double discount;

  const _SelectedCouponBar({required this.code, required this.discount});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return SafeArea(
      top: false,
      child: Container(
        padding: EdgeInsets.fromLTRB(16.w, 10.h, 16.w, 12.h),
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.08),
              blurRadius: 18,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: Container(
          padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 12.h),
          decoration: BoxDecoration(
            color: theme.colorScheme.primary.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(
              color: theme.colorScheme.primary.withValues(alpha: 0.16),
            ),
          ),
          child: Row(
            children: [
              Icon(
                Icons.verified_rounded,
                color: theme.colorScheme.primary,
                size: 20.sp,
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Text(
                  discount > 0
                      ? 'Save ₹${discount.toStringAsFixed(0)} with $code'
                      : '$code selected for checkout',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.bodyMedium().copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
