import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../providers/gold_membership_provider.dart';

/// Profile Screen
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    final authState = ref.watch(authNotifierProvider);
    final goldMembership = ref.watch(goldMembershipProvider);
    final user = authState.user;
    final rawName = user?.name?.trim();
    final displayName = rawName == null || rawName.isEmpty ? 'Unknown' : rawName;
    final displayPhone = user?.phone ?? '';

    if (user != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        ref
            .read(goldMembershipProvider.notifier)
            .syncFromAccount(
              isGoldMember: user.isGoldMember,
              source: user.goldMembershipSource,
            );
      });
    }

    final scaffoldBg = isDark
        ? const Color(0xFF221910)
        : const Color(0xFFF8F7F6);
    final surfaceColor = isDark ? const Color(0xFF2A221B) : Colors.white;

    return Scaffold(
      backgroundColor: scaffoldBg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.only(bottom: 24.h),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header Block
              Container(
                color: scaffoldBg,
                child: Column(
                  children: [
                    // Top Bar
                    Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: 16.w,
                        vertical: 12.h,
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'My Account',
                            style: AppTextStyles.titleLarge().copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.settings_outlined),
                            onPressed: () => context.pushNamed(
                              RouteNames.notificationSettings,
                            ),
                          ),
                        ],
                      ),
                    ),

                    // Profile Info
                    Padding(
                      padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 24.h),
                      child: Row(
                        children: [
                          Stack(
                            children: [
                              Container(
                                width: 80.w,
                                height: 80.w,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: isDark
                                        ? [
                                            Colors.grey.shade700,
                                            Colors.grey.shade600,
                                          ]
                                        : [
                                            Colors.grey.shade200,
                                            Colors.grey.shade100,
                                          ],
                                    begin: Alignment.topRight,
                                    end: Alignment.bottomLeft,
                                  ),
                                  border: Border.all(
                                    color: isDark ? surfaceColor : Colors.white,
                                    width: 4,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(
                                        alpha: 0.05,
                                      ),
                                      blurRadius: 4,
                                      offset: const Offset(0, 2),
                                    ),
                                  ],
                                ),
                                child: ClipOval(
                                  child: user?.avatar != null
                                      ? Image.network(
                                          user!.avatar!,
                                          fit: BoxFit.cover,
                                        )
                                      : Icon(
                                          Icons.person,
                                          size: 48.sp,
                                          color: isDark
                                              ? Colors.grey.shade500
                                              : Colors.grey.shade400,
                                        ),
                                ),
                              ),
                              Positioned(
                                bottom: 0,
                                right: 0,
                                child: InkWell(
                                  onTap: () =>
                                      context.pushNamed(RouteNames.editProfile),
                                  borderRadius: BorderRadius.circular(20.r),
                                  child: Container(
                                    padding: EdgeInsets.all(6.w),
                                    decoration: BoxDecoration(
                                      color: theme.primaryColor,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: isDark
                                            ? surfaceColor
                                            : Colors.white,
                                        width: 4,
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withValues(
                                            alpha: 0.05,
                                          ),
                                          blurRadius: 2,
                                          offset: const Offset(0, 1),
                                        ),
                                      ],
                                    ),
                                    child: Icon(
                                      Icons.edit,
                                      size: 14.sp,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          SizedBox(width: 16.w),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  displayName,
                                  style: AppTextStyles.headlineSmall().copyWith(
                                    fontWeight: FontWeight.bold,
                                    height: 1.2,
                                  ),
                                ),
                                SizedBox(height: 4.h),
                                Text(
                                  displayPhone.isNotEmpty
                                      ? displayPhone
                                      : 'No phone number',
                                  style: AppTextStyles.bodyMedium(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.5),
                                  ).copyWith(fontWeight: FontWeight.w500),
                                ),
                              ],
                            ),
                          ),
                          InkWell(
                            onTap: () =>
                                context.pushNamed(RouteNames.editProfile),
                            borderRadius: BorderRadius.circular(12.r),
                            child: Container(
                              padding: EdgeInsets.symmetric(
                                horizontal: 16.w,
                                vertical: 8.h,
                              ),
                              decoration: BoxDecoration(
                                color: surfaceColor,
                                borderRadius: BorderRadius.circular(12.r),
                                border: Border.all(
                                  color: theme.dividerColor.withValues(
                                    alpha: 0.2,
                                  ),
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.05),
                                    blurRadius: 2,
                                    offset: const Offset(0, 1),
                                  ),
                                ],
                              ),
                              child: Text(
                                'Edit',
                                style: AppTextStyles.labelLarge().copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              Padding(
                padding: EdgeInsets.symmetric(horizontal: 16.w),
                child: Column(
                  children: [
                    // Gold Banner
                    Container(
                      width: double.infinity,
                      padding: EdgeInsets.all(20.w),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(24.r),
                        gradient: const LinearGradient(
                          colors: [
                            Color(0xFFFFD700),
                            Color(0xFFFDB931),
                            Color(0xFFF3A712),
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(
                              0xFFEAB308,
                            ).withValues(alpha: 0.2),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    padding: EdgeInsets.all(4.w),
                                    decoration: BoxDecoration(
                                      color: Colors.black.withValues(
                                        alpha: 0.8,
                                      ),
                                      borderRadius: BorderRadius.circular(6.r),
                                    ),
                                    child: Icon(
                                      Icons.workspace_premium,
                                      color: const Color(0xFFFFD700),
                                      size: 14.sp,
                                    ),
                                  ),
                                  SizedBox(width: 6.w),
                                  Text(
                                    'FOOD4CAMPUS GOLD',
                                    style:
                                        AppTextStyles.labelSmall(
                                          color: Colors.black.withValues(
                                            alpha: 0.8,
                                          ),
                                        ).copyWith(
                                          fontWeight: FontWeight.w900,
                                          letterSpacing: 1,
                                        ),
                                  ),
                                ],
                              ),
                              SizedBox(height: 8.h),
                              Text(
                                goldMembership.isActive
                                    ? 'Gold Active\nBenefits Applied'
                                    : 'Free Delivery\n& Extra Discounts',
                                style:
                                    AppTextStyles.titleMedium(
                                      color: Colors.black,
                                    ).copyWith(
                                      fontWeight: FontWeight.w900,
                                      height: 1.2,
                                    ),
                              ),
                            ],
                          ),
                          InkWell(
                            onTap: goldMembership.isActive
                                ? () => _showGoldDetailsSheet(context)
                                : () =>
                                      _showGoldSubscriptionSheet(context, ref),
                            borderRadius: BorderRadius.circular(12.r),
                            child: Container(
                              padding: EdgeInsets.symmetric(
                                horizontal: 16.w,
                                vertical: 10.h,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.black,
                                borderRadius: BorderRadius.circular(12.r),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.2),
                                    blurRadius: 10,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Text(
                                goldMembership.isActive
                                    ? 'View Plan'
                                    : 'Upgrade Now',
                                style: AppTextStyles.labelSmall(
                                  color: const Color(0xFFFFD700),
                                ).copyWith(fontWeight: FontWeight.bold),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    SizedBox(height: 20.h),

                    // First Section Group
                    Container(
                      decoration: BoxDecoration(
                        color: surfaceColor,
                        borderRadius: BorderRadius.circular(24.r),
                        border: Border.all(
                          color: theme.dividerColor.withValues(alpha: 0.1),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.02),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          _buildMenuItem(
                            context,
                            icon: Icons.location_on,
                            iconColor: const Color(0xFF2563EB),
                            iconBgColor: isDark
                                ? const Color(0xFF1E3A8A).withValues(alpha: 0.2)
                                : const Color(0xFFEFF6FF),
                            title: 'Manage Addresses',
                            subtitle: 'Home, Office',
                            onTap: () =>
                                context.pushNamed(RouteNames.addresses),
                            isFirst: true,
                          ),
                          _buildMenuItem(
                            context,
                            icon: Icons.history,
                            iconColor: const Color(0xFFEA580C),
                            iconBgColor: isDark
                                ? const Color(0xFF7C2D12).withValues(alpha: 0.2)
                                : const Color(0xFFFFF7ED),
                            title: 'Order History',
                            subtitle: 'Reorder your favorites',
                            onTap: () =>
                                context.pushNamed(RouteNames.orderHistory),
                          ),
                          _buildMenuItem(
                            context,
                            icon: Icons.credit_card,
                            iconColor: const Color(0xFF9333EA),
                            iconBgColor: isDark
                                ? const Color(0xFF581C87).withValues(alpha: 0.2)
                                : const Color(0xFFFAF5FF),
                            title: 'Payment Methods',
                            subtitle: 'UPI, Cards, Wallets',
                            onTap: () =>
                                context.pushNamed(RouteNames.paymentMethods),
                          ),
                          _buildMenuItem(
                            context,
                            icon: Icons.favorite,
                            iconColor: Colors.pink,
                            iconBgColor: isDark
                                ? Colors.pink.shade900.withValues(alpha: 0.2)
                                : Colors.pink.shade50,
                            title: 'Favorites',
                            subtitle: 'Your favourite dishes',
                            onTap: () =>
                                context.pushNamed(RouteNames.favorites),
                            isLast: true,
                          ),
                        ],
                      ),
                    ),

                    SizedBox(height: 20.h),

                    // Second Section Group
                    Container(
                      decoration: BoxDecoration(
                        color: surfaceColor,
                        borderRadius: BorderRadius.circular(24.r),
                        border: Border.all(
                          color: theme.dividerColor.withValues(alpha: 0.1),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.02),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          _buildMenuItem(
                            context,
                            icon: Icons.local_offer,
                            iconColor: const Color(0xFF059669),
                            iconBgColor: isDark
                                ? const Color(0xFF064E3B).withValues(alpha: 0.2)
                                : const Color(0xFFECFDF5),
                            title: 'Offers & Coupons',
                            subtitle: 'Available discounts',
                            onTap: () => context.pushNamed(RouteNames.coupons),
                            isFirst: true,
                          ),
                          _buildMenuItem(
                            context,
                            icon: Icons.support_agent,
                            iconColor: const Color(0xFF059669),
                            iconBgColor: isDark
                                ? const Color(0xFF064E3B).withValues(alpha: 0.2)
                                : const Color(0xFFECFDF5),
                            title: 'Help & Support',
                            subtitle: 'FAQs & Chat',
                            onTap: () => context.pushNamed(RouteNames.help),
                          ),
                          _buildMenuItem(
                            context,
                            icon: Icons.info,
                            iconColor: const Color(0xFF4B5563),
                            iconBgColor: isDark
                                ? const Color(0xFF374151).withValues(alpha: 0.2)
                                : const Color(0xFFF9FAFB),
                            title: 'About',
                            subtitle: 'App info and legal',
                            onTap: () => context.pushNamed(RouteNames.about),
                            isLast: true,
                          ),
                        ],
                      ),
                    ),

                    SizedBox(height: 20.h),

                    // Logout
                    InkWell(
                      onTap: () {
                        showDialog(
                          context: context,
                          builder: (context) => AlertDialog(
                            title: const Text('Logout'),
                            content: const Text(
                              'Are you sure you want to logout?',
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(context),
                                child: const Text('Cancel'),
                              ),
                              TextButton(
                                onPressed: () async {
                                  Navigator.pop(context);
                                  await ref
                                      .read(authNotifierProvider.notifier)
                                      .logout();
                                  ref.invalidate(authStateProvider);
                                  if (!context.mounted) return;
                                  context.goNamed(RouteNames.login);
                                },
                                child: const Text(
                                  'Logout',
                                  style: TextStyle(color: Colors.red),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                      borderRadius: BorderRadius.circular(16.r),
                      child: Container(
                        width: double.infinity,
                        padding: EdgeInsets.symmetric(vertical: 16.h),
                        decoration: BoxDecoration(
                          color: isDark
                              ? Colors.red.shade900.withValues(alpha: 0.1)
                              : Colors.red.shade50,
                          borderRadius: BorderRadius.circular(16.r),
                          border: Border.all(
                            color: isDark
                                ? Colors.red.shade900.withValues(alpha: 0.3)
                                : Colors.red.shade100,
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              Icons.logout,
                              color: isDark
                                  ? Colors.red.shade400
                                  : Colors.red.shade600,
                              size: 20.sp,
                            ),
                            SizedBox(width: 8.w),
                            Text(
                              'Log Out',
                              style: AppTextStyles.labelLarge(
                                color: isDark
                                    ? Colors.red.shade400
                                    : Colors.red.shade600,
                              ).copyWith(fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      ),
                    ),

                    SizedBox(height: 16.h),

                    Center(
                      child: Text(
                        'Food4Campus App Version 2.4.0',
                        style:
                            AppTextStyles.labelSmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.4,
                              ),
                            ).copyWith(
                              fontWeight: FontWeight.w500,
                              fontSize: 10.sp,
                            ),
                      ),
                    ),

                    SizedBox(height: 80.h),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMenuItem(
    BuildContext context, {
    required IconData icon,
    required Color iconColor,
    required Color iconBgColor,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
    bool isFirst = false,
    bool isLast = false,
  }) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.vertical(
        top: isFirst ? Radius.circular(24.r) : Radius.zero,
        bottom: isLast ? Radius.circular(24.r) : Radius.zero,
      ),
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          border: Border(
            bottom: isLast
                ? BorderSide.none
                : BorderSide(color: theme.dividerColor.withValues(alpha: 0.1)),
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 40.w,
              height: 40.w,
              decoration: BoxDecoration(
                color: iconBgColor,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: iconColor, size: 24.sp),
            ),
            SizedBox(width: 16.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTextStyles.titleSmall().copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    subtitle,
                    style: AppTextStyles.labelSmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                    ),
                  ),
                ],
              ),
            ),
            Icon(
              Icons.arrow_forward_ios,
              size: 16.sp,
              color: isDark ? Colors.grey.shade600 : Colors.grey.shade400,
            ),
          ],
        ),
      ),
    );
  }
}

void _showGoldDetailsSheet(BuildContext context) {
  showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
    ),
    builder: (sheetContext) => Padding(
      padding: EdgeInsets.fromLTRB(20.w, 8.h, 20.w, 24.h),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Food4Campus Gold Active',
            style: AppTextStyles.titleLarge().copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          SizedBox(height: 10.h),
          Text(
            'Your Gold benefits are applied automatically at checkout.',
            style: AppTextStyles.bodyMedium(
              color: Theme.of(
                context,
              ).colorScheme.onSurface.withValues(alpha: 0.65),
            ),
          ),
          SizedBox(height: 16.h),
          const _GoldBenefitRow(
            icon: Icons.local_shipping_outlined,
            label: 'Free delivery on eligible orders',
          ),
          const _GoldBenefitRow(
            icon: Icons.local_offer_outlined,
            label: '10% extra discount up to ₹75',
          ),
          const _GoldBenefitRow(
            icon: Icons.admin_panel_settings_outlined,
            label: 'Subscription status is managed by Super Admin',
          ),
          SizedBox(height: 18.h),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => Navigator.pop(sheetContext),
              child: const Text('Done'),
            ),
          ),
        ],
      ),
    ),
  );
}

void _showGoldSubscriptionSheet(BuildContext context, WidgetRef ref) {
  var isProcessing = false;
  final rootContext = context;

  showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
    ),
    builder: (sheetContext) {
      return StatefulBuilder(
        builder: (context, setSheetState) {
          return Padding(
            padding: EdgeInsets.fromLTRB(
              20.w,
              8.h,
              20.w,
              24.h + MediaQuery.of(context).viewInsets.bottom,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(8.w),
                      decoration: const BoxDecoration(
                        color: Colors.black,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.workspace_premium,
                        color: const Color(0xFFFFD700),
                        size: 22.sp,
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Text(
                        'Try Food4Campus Gold',
                        style: AppTextStyles.titleLarge().copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12.h),
                Text(
                  'Pay securely to activate Food4Campus Gold on this account.',
                  style: AppTextStyles.bodyMedium(
                    color: Theme.of(
                      context,
                    ).colorScheme.onSurface.withValues(alpha: 0.65),
                  ),
                ),
                SizedBox(height: 18.h),
                Container(
                  width: double.infinity,
                  padding: EdgeInsets.all(16.w),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(16.r),
                    border: Border.all(color: const Color(0xFFF59E0B)),
                    color: const Color(0xFFFFF7D6),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Monthly Gold',
                        style: AppTextStyles.titleMedium().copyWith(
                          fontWeight: FontWeight.bold,
                          color: Colors.black,
                        ),
                      ),
                      SizedBox(height: 4.h),
                      Text(
                        '₹49 monthly payment',
                        style: AppTextStyles.bodyMedium(
                          color: Colors.black.withValues(alpha: 0.72),
                        ),
                      ),
                      SizedBox(height: 12.h),
                      const _GoldBenefitRow(
                        icon: Icons.local_shipping_outlined,
                        label: 'Free delivery',
                        darkText: true,
                      ),
                      const _GoldBenefitRow(
                        icon: Icons.discount_outlined,
                        label: '10% extra discount up to ₹75',
                        darkText: true,
                      ),
                    ],
                  ),
                ),
                SizedBox(height: 18.h),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: isProcessing
                        ? null
                        : () async {
                            setSheetState(() => isProcessing = true);
                            final trialOrderId =
                                'gold-${DateTime.now().millisecondsSinceEpoch}';
                            await MetaAppEventsService.logStartTrial(
                              orderId: trialOrderId,
                            );
                            if (!rootContext.mounted) return;
                            setSheetState(() => isProcessing = false);
                            Navigator.pop(sheetContext);
                            ScaffoldMessenger.of(rootContext)
                              ..hideCurrentSnackBar()
                              ..showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Gold payment could not be started. Subscription will activate only after successful payment.',
                                  ),
                                ),
                              );
                          },
                    child: isProcessing
                        ? SizedBox(
                            width: 18.w,
                            height: 18.w,
                            child: const CircularProgressIndicator(
                              strokeWidth: 2,
                            ),
                          )
                        : const Text('Pay ₹49'),
                  ),
                ),
              ],
            ),
          );
        },
      );
    },
  );
}

class _GoldBenefitRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool darkText;

  const _GoldBenefitRow({
    required this.icon,
    required this.label,
    this.darkText = false,
  });

  @override
  Widget build(BuildContext context) {
    final textColor = darkText
        ? Colors.black.withValues(alpha: 0.78)
        : Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.7);

    return Padding(
      padding: EdgeInsets.only(bottom: 8.h),
      child: Row(
        children: [
          Icon(icon, size: 18.sp, color: const Color(0xFFF59E0B)),
          SizedBox(width: 8.w),
          Expanded(
            child: Text(
              label,
              style: AppTextStyles.bodySmall(color: textColor),
            ),
          ),
        ],
      ),
    );
  }
}
