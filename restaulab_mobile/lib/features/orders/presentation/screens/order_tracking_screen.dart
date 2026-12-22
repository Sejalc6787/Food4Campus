import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/widgets/map_widgets.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../providers/orders_providers.dart';

/// Order Tracking Screen
class OrderTrackingScreen extends ConsumerStatefulWidget {
  final String orderId;

  const OrderTrackingScreen({super.key, required this.orderId});

  @override
  ConsumerState<OrderTrackingScreen> createState() =>
      _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends ConsumerState<OrderTrackingScreen> {
  Timer? _refreshTimer;

  String get orderId => widget.orderId;

  @override
  void initState() {
    super.initState();
    _refreshTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      ref.invalidate(orderTrackingProvider(orderId));
      ref.invalidate(orderDetailProvider(orderId));
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final trackingAsync = ref.watch(orderTrackingProvider(orderId));
    final orderAsync = ref.watch(orderDetailProvider(orderId));

    final isDark = theme.brightness == Brightness.dark;
    final scaffoldBg = isDark ? const Color(0xFF1A1A1A) : Colors.grey.shade100;

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        title: Text(
          'Live Tracking',
          style: AppTextStyles.titleMedium().copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        centerTitle: true,
        backgroundColor: isDark ? theme.colorScheme.surface : Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: () => context.goNamed(RouteNames.home),
        ),
      ),
      body: trackingAsync.when(
        data: (tracking) => _buildContent(
          context,
          ref,
          theme,
          tracking,
          orderAsync.valueOrNull,
          isDark,
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.error_outline,
                size: 64.w,
                color: theme.colorScheme.error,
              ),
              SizedBox(height: 16.h),
              Text(
                'Failed to load tracking',
                style: AppTextStyles.bodyMedium(),
              ),
              SizedBox(height: 16.h),
              TextButton(
                onPressed: () => ref.invalidate(orderTrackingProvider(orderId)),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildContent(
    BuildContext context,
    WidgetRef ref,
    ThemeData theme,
    OrderTracking tracking,
    Order? order,
    bool isDark,
  ) {
    final cardBg = isDark ? theme.colorScheme.surface : Colors.white;

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ETA Banner Header
          Container(
            width: double.infinity,
            padding: EdgeInsets.fromLTRB(24.w, 32.h, 24.w, 48.h),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  theme.primaryColor,
                  theme.primaryColor.withValues(alpha: 0.8),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(32.r),
                bottomRight: Radius.circular(32.r),
              ),
            ),
            child: Column(
              children: [
                Text(
                  tracking.estimatedMinutes != null
                      ? '${tracking.estimatedMinutes} mins'
                      : tracking.estimatedDeliveryAt != null
                      ? DateFormat(
                          'hh:mm a',
                        ).format(tracking.estimatedDeliveryAt!)
                      : 'Calculating...',
                  style: AppTextStyles.displayMedium(
                    color: Colors.white,
                  ).copyWith(fontWeight: FontWeight.bold),
                ),
                SizedBox(height: 8.h),
                Text(
                  'Estimated Delivery Time',
                  style: AppTextStyles.titleMedium().copyWith(
                    color: Colors.white.withValues(alpha: 0.9),
                  ),
                ),
                SizedBox(height: 16.h),
                Container(
                  padding: EdgeInsets.symmetric(
                    horizontal: 16.w,
                    vertical: 8.h,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(20.r),
                  ),
                  child: Text(
                    'Order #${_displayOrderNumber(tracking.orderNumber, orderId)}',
                    style: AppTextStyles.labelMedium(color: Colors.white),
                  ),
                ),
              ],
            ),
          ),

          Transform.translate(
            offset: Offset(0, -28.h),
            child: _buildLiveTrackingMapCard(context, theme, tracking, cardBg),
          ),

          // Overlapping Progress Card
          Transform.translate(
            offset: Offset(0, -12.h),
            child: Container(
              margin: EdgeInsets.symmetric(horizontal: 16.w),
              padding: EdgeInsets.all(24.w),
              decoration: BoxDecoration(
                color: cardBg,
                borderRadius: BorderRadius.circular(24.r),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.05),
                    blurRadius: 15,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: EdgeInsets.all(8.w),
                        decoration: BoxDecoration(
                          color: Colors.green.shade50,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          _getStatusIcon(tracking.status),
                          color: Colors.green.shade600,
                          size: 24.w,
                        ),
                      ),
                      SizedBox(width: 12.w),
                      Expanded(
                        child: Text(
                          _getStatusTitle(tracking.status),
                          style: AppTextStyles.titleLarge().copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (tracking.deliveryOtp != null &&
                      tracking.deliveryOtp!.isNotEmpty &&
                      tracking.status != 'delivered' &&
                      tracking.status != 'cancelled') ...[
                    SizedBox(height: 16.h),
                    Container(
                      padding: EdgeInsets.all(14.w),
                      decoration: BoxDecoration(
                        color: Colors.orange.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(16.r),
                        border: Border.all(
                          color: Colors.orange.withValues(alpha: 0.25),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.pin_outlined,
                            color: Colors.orange.shade800,
                          ),
                          SizedBox(width: 12.w),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Delivery OTP',
                                  style: AppTextStyles.titleSmall().copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                SizedBox(height: 2.h),
                                Text(
                                  'Share only after the rider reaches you.',
                                  style: AppTextStyles.bodySmall().copyWith(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.65),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            tracking.deliveryOtp!,
                            style: AppTextStyles.headlineSmall().copyWith(
                              color: Colors.orange.shade900,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  SizedBox(height: 24.h),

                  // Timeline Steps
                  if (tracking.steps.isNotEmpty)
                    ...List.generate(tracking.steps.length, (index) {
                      final step = tracking.steps[index];
                      final isCompleted = step.isCompleted;
                      final isCurrent = step.isCurrent;
                      final isLast = index == tracking.steps.length - 1;

                      final color = isCompleted || isCurrent
                          ? theme.colorScheme.primary
                          : theme.dividerColor;

                      return IntrinsicHeight(
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Timeline visual
                            Column(
                              children: [
                                Container(
                                  width: 24.w,
                                  height: 24.w,
                                  decoration: BoxDecoration(
                                    color: isCompleted
                                        ? color
                                        : (isCurrent
                                              ? color.withValues(alpha: 0.2)
                                              : Colors.transparent),
                                    shape: BoxShape.circle,
                                    border: Border.all(color: color, width: 2),
                                  ),
                                  child: isCompleted
                                      ? Icon(
                                          Icons.check,
                                          color: Colors.white,
                                          size: 14.w,
                                        )
                                      : (isCurrent
                                            ? Center(
                                                child: Container(
                                                  width: 8.w,
                                                  height: 8.w,
                                                  decoration: BoxDecoration(
                                                    color: color,
                                                    shape: BoxShape.circle,
                                                  ),
                                                ),
                                              )
                                            : null),
                                ),
                                if (!isLast)
                                  Expanded(
                                    child: Container(
                                      width: 2.w,
                                      margin: EdgeInsets.symmetric(
                                        vertical: 4.h,
                                      ),
                                      color:
                                          tracking
                                                  .steps[index + 1]
                                                  .isCompleted ||
                                              tracking
                                                  .steps[index + 1]
                                                  .isCurrent
                                          ? theme.colorScheme.primary
                                          : theme.dividerColor,
                                    ),
                                  ),
                              ],
                            ),

                            SizedBox(width: 16.w),

                            // Content
                            Expanded(
                              child: Padding(
                                padding: EdgeInsets.only(
                                  bottom: isLast ? 0 : 24.h,
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            step.title,
                                            style: AppTextStyles.titleSmall()
                                                .copyWith(
                                                  fontWeight:
                                                      isCurrent || isCompleted
                                                      ? FontWeight.bold
                                                      : FontWeight.normal,
                                                  color:
                                                      isCompleted || isCurrent
                                                      ? theme
                                                            .colorScheme
                                                            .onSurface
                                                      : theme
                                                            .colorScheme
                                                            .onSurface
                                                            .withValues(
                                                              alpha: 0.4,
                                                            ),
                                                ),
                                          ),
                                        ),
                                        if (step.timestamp != null)
                                          Text(
                                            DateFormat(
                                              'hh:mm a',
                                            ).format(step.timestamp!),
                                            style: AppTextStyles.labelSmall(
                                              color: theme.colorScheme.onSurface
                                                  .withValues(alpha: 0.5),
                                            ),
                                          ),
                                      ],
                                    ),
                                    if (step.subtitle != null) ...[
                                      SizedBox(height: 4.h),
                                      Text(
                                        step.subtitle!,
                                        style: AppTextStyles.bodySmall(
                                          color: theme.colorScheme.onSurface
                                              .withValues(alpha: 0.6),
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                ],
              ),
            ),
          ),

          // Delivery Partner
          if ((tracking.deliveryPartnerName ??
                  order?.deliveryPartnerName ??
                  tracking.deliveryPartnerPhone ??
                  order?.deliveryPartnerPhone) !=
              null)
            Container(
              margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: cardBg,
                borderRadius: BorderRadius.circular(16.r),
              ),
              child: Row(
                children: [
                  Container(
                    width: 48.w,
                    height: 48.w,
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primary.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: theme.colorScheme.primary.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Icon(
                      Icons.delivery_dining,
                      color: theme.colorScheme.primary,
                      size: 24.w,
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Delivery Partner',
                          style: AppTextStyles.labelMedium(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.5,
                            ),
                          ),
                        ),
                        Text(
                          tracking.deliveryPartnerName ??
                              order?.deliveryPartnerName ??
                              'Assigned rider',
                          style: AppTextStyles.titleMedium().copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        if ((tracking.deliveryPartnerPhone ??
                                order?.deliveryPartnerPhone) !=
                            null)
                          Text(
                            tracking.deliveryPartnerPhone ??
                                order!.deliveryPartnerPhone!,
                            style: AppTextStyles.bodySmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.6,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  if ((tracking.deliveryPartnerPhone ??
                          order?.deliveryPartnerPhone) !=
                      null)
                    Container(
                      decoration: BoxDecoration(
                        color: Colors.green.shade50,
                        shape: BoxShape.circle,
                      ),
                      child: IconButton(
                        onPressed: () => _callPhone(
                          tracking.deliveryPartnerPhone ??
                              order!.deliveryPartnerPhone!,
                        ),
                        icon: Icon(Icons.phone, color: Colors.green.shade600),
                      ),
                    ),
                ],
              ),
            ),

          // Restaurant & Address Summary
          if (order != null ||
              tracking.restaurantName != null ||
              tracking.deliveryAddress != null)
            Container(
              margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: cardBg,
                borderRadius: BorderRadius.circular(16.r),
              ),
              child: Column(
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(
                        Icons.restaurant,
                        size: 20.w,
                        color: theme.colorScheme.primary,
                      ),
                      SizedBox(width: 12.w),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'From',
                              style: AppTextStyles.labelSmall(
                                color: theme.colorScheme.onSurface.withValues(
                                  alpha: 0.5,
                                ),
                              ),
                            ),
                            Text(
                              tracking.restaurantName ??
                                  order?.restaurantName ??
                                  'Restaurant',
                              style: AppTextStyles.titleSmall().copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            if ((tracking.restaurantAddress ?? '').isNotEmpty)
                              Text(
                                tracking.restaurantAddress!,
                                style: AppTextStyles.bodySmall(
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.6,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  Padding(
                    padding: EdgeInsets.only(left: 9.w, top: 4.h, bottom: 4.h),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        width: 2.w,
                        height: 20.h,
                        color: theme.dividerColor,
                      ),
                    ),
                  ),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(
                        Icons.location_on,
                        size: 20.w,
                        color: Colors.red.shade400,
                      ),
                      SizedBox(width: 12.w),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Delivering to',
                              style: AppTextStyles.labelSmall(
                                color: theme.colorScheme.onSurface.withValues(
                                  alpha: 0.5,
                                ),
                              ),
                            ),
                            if ((tracking.deliveryAddress ??
                                    order?.deliveryAddress?.address) !=
                                null)
                              Text(
                                tracking.deliveryAddress ??
                                    order!.deliveryAddress!.address,
                                style: AppTextStyles.titleSmall(),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

          SizedBox(height: 16.h),

          // Payment Summary
          Container(
            margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: cardBg,
              borderRadius: BorderRadius.circular(16.r),
            ),
            child: Row(
              children: [
                Icon(
                  tracking.paymentStatus?.toUpperCase() == 'PAID'
                      ? Icons.verified
                      : Icons.payments_outlined,
                  color: tracking.paymentStatus?.toUpperCase() == 'PAID'
                      ? Colors.green.shade600
                      : theme.colorScheme.primary,
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Payment',
                        style: AppTextStyles.labelSmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
                      Text(
                        '${tracking.paymentMethod ?? order?.payment?.method ?? 'Payment'} • ${tracking.paymentStatus ?? order?.payment?.status ?? 'Pending'}',
                        style: AppTextStyles.titleSmall().copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Actions
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 16.h),
            child: Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => context.pushNamed(RouteNames.help),
                    icon: Icon(
                      Icons.help_outline,
                      color: isDark ? Colors.white : Colors.black87,
                    ),
                    label: Text(
                      'Help',
                      style: TextStyle(
                        color: isDark ? Colors.white : Colors.black87,
                      ),
                    ),
                    style: OutlinedButton.styleFrom(
                      padding: EdgeInsets.symmetric(vertical: 16.h),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12.r),
                      ),
                      side: BorderSide(color: theme.dividerColor),
                    ),
                  ),
                ),
                SizedBox(width: 16.w),
                if (_canCancel(tracking.status))
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () async {
                        final controller = TextEditingController();
                        final reason = await showDialog<String>(
                          context: context,
                          builder: (ctx) => StatefulBuilder(
                            builder: (context, setState) => AlertDialog(
                              title: const Text('Cancel Order?'),
                              content: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Text(
                                    'Please provide a reason for cancellation (min 5 chars).',
                                  ),
                                  SizedBox(height: 16.h),
                                  TextField(
                                    controller: controller,
                                    onChanged: (val) => setState(() {}),
                                    decoration: InputDecoration(
                                      hintText: 'Reason for cancellation',
                                      border: OutlineInputBorder(
                                        borderRadius: BorderRadius.circular(
                                          8.r,
                                        ),
                                      ),
                                      errorText:
                                          controller.text.isNotEmpty &&
                                              controller.text.length < 5
                                          ? 'At least 5 characters required'
                                          : null,
                                    ),
                                    maxLines: 2,
                                  ),
                                ],
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () => Navigator.pop(ctx),
                                  child: const Text('No'),
                                ),
                                TextButton(
                                  onPressed: controller.text.length >= 5
                                      ? () =>
                                            Navigator.pop(ctx, controller.text)
                                      : null,
                                  child: Text(
                                    'Yes, Cancel',
                                    style: TextStyle(
                                      color: controller.text.length >= 5
                                          ? Colors.red
                                          : Colors.grey,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );

                        if (reason != null && reason.isNotEmpty) {
                          if (!context.mounted) return;
                          try {
                            // Show loading snackbar
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Cancelling order...'),
                                duration: Duration(seconds: 1),
                              ),
                            );

                            final success = await ref
                                .read(ordersNotifierProvider.notifier)
                                .cancelOrder(orderId, reason: reason);

                            if (!context.mounted) return;

                            if (success) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Order cancelled successfully'),
                                  backgroundColor: Colors.green,
                                ),
                              );
                              context.goNamed(RouteNames.home);
                            } else {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Failed to cancel order. Please try again.',
                                  ),
                                  backgroundColor: Colors.red,
                                ),
                              );
                            }
                          } catch (e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Error: $e'),
                                  backgroundColor: Colors.red,
                                ),
                              );
                            }
                          }
                        }
                      },
                      icon: const Icon(Icons.cancel_outlined),
                      label: const Text('Cancel'),
                      style: OutlinedButton.styleFrom(
                        padding: EdgeInsets.symmetric(vertical: 16.h),
                        foregroundColor: Colors.red,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12.r),
                        ),
                        side: BorderSide(color: Colors.red.shade200),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          SizedBox(height: 32.h),
        ],
      ),
    );
  }

  Widget _buildLiveTrackingMapCard(
    BuildContext context,
    ThemeData theme,
    OrderTracking tracking,
    Color cardBg,
  ) {
    final hasLiveRoute = _hasLiveRoute(tracking);
    final hasLiveRider =
        tracking.deliveryLatitude != null && tracking.deliveryLongitude != null;
    final riderLabel = tracking.deliveryPartnerName ?? 'Rider';

    return Container(
      margin: EdgeInsets.symmetric(horizontal: 16.w),
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: cardBg,
        borderRadius: BorderRadius.circular(24.r),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40.w,
                height: 40.w,
                decoration: BoxDecoration(
                  color: Colors.orange.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.map_outlined,
                  color: Colors.orange.shade700,
                  size: 22.w,
                ),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Live delivery map',
                      style: AppTextStyles.titleMedium().copyWith(
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      hasLiveRider
                          ? '$riderLabel location is updating live'
                          : hasLiveRoute
                          ? 'Waiting for rider live GPS'
                          : 'Waiting for saved outlet and doorstep coordinates',
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.62,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (hasLiveRider)
                IconButton(
                  onPressed: () => _openRiderLocation(
                    tracking.deliveryLatitude!,
                    tracking.deliveryLongitude!,
                  ),
                  icon: const Icon(Icons.open_in_new),
                  tooltip: 'Open rider in maps',
                ),
            ],
          ),
          SizedBox(height: 12.h),
          if (hasLiveRoute)
            DeliveryMap(
              pickupLatitude: tracking.restaurantLatitude!,
              pickupLongitude: tracking.restaurantLongitude!,
              deliveryLatitude: tracking.customerLatitude!,
              deliveryLongitude: tracking.customerLongitude!,
              driverLatitude: tracking.deliveryLatitude,
              driverLongitude: tracking.deliveryLongitude,
              driverName: riderLabel,
              height: 300,
            )
          else
            Container(
              height: 220.h,
              width: double.infinity,
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest.withValues(
                  alpha: 0.35,
                ),
                borderRadius: BorderRadius.circular(22.r),
                border: Border.all(
                  color: theme.dividerColor.withValues(alpha: 0.22),
                ),
              ),
              child: Center(
                child: Padding(
                  padding: EdgeInsets.all(18.w),
                  child: Text(
                    'Live map will appear after this order has outlet and delivery address coordinates.',
                    textAlign: TextAlign.center,
                    style: AppTextStyles.bodyMedium(
                      color: theme.colorScheme.onSurface.withValues(
                        alpha: 0.64,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          SizedBox(height: 12.h),
          Row(
            children: [
              _MapLegendDot(
                color: Colors.orange,
                icon: Icons.storefront,
                label: 'Outlet',
              ),
              SizedBox(width: 10.w),
              _MapLegendDot(
                color: theme.colorScheme.primary,
                icon: Icons.delivery_dining,
                label: 'Rider',
              ),
              SizedBox(width: 10.w),
              _MapLegendDot(
                color: Colors.green,
                icon: Icons.home,
                label: 'You',
              ),
            ],
          ),
          if (!hasLiveRoute || !hasLiveRider) ...[
            SizedBox(height: 10.h),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(10.w),
              decoration: BoxDecoration(
                color: Colors.amber.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: Colors.amber.withValues(alpha: 0.28)),
              ),
              child: Text(
                hasLiveRoute
                    ? 'Waiting for the delivery partner app to send live rider pings.'
                    : 'No demo route shown. Save real coordinates for outlet and delivery address.',
                style: AppTextStyles.bodySmall(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  bool _hasLiveRoute(OrderTracking tracking) {
    return tracking.restaurantLatitude != null &&
        tracking.restaurantLongitude != null &&
        tracking.customerLatitude != null &&
        tracking.customerLongitude != null;
  }

  String _getStatusTitle(String status) {
    switch (status) {
      case 'confirmed':
        return 'Order Confirmed';
      case 'preparing':
        return 'Preparing your order';
      case 'ready':
        return 'Delivery partner about to reach pickup';
      case 'out_for_delivery':
        return 'On the way';
      case 'delivered':
        return 'Order Delivered';
      default:
        return 'Order Processing';
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'confirmed':
        return Icons.check_circle_outline;
      case 'preparing':
        return Icons.soup_kitchen;
      case 'ready':
        return Icons.shopping_bag;
      case 'out_for_delivery':
        return Icons.moped;
      case 'delivered':
        return Icons.home;
      default:
        return Icons.pending_actions;
    }
  }

  bool _canCancel(String status) {
    return ['pending', 'confirmed'].contains(status);
  }

  String _displayOrderNumber(String? orderNumber, String fallbackOrderId) {
    final value = orderNumber?.trim();
    if (value != null && value.isNotEmpty) {
      return value.startsWith('#') ? value.substring(1) : value;
    }
    return fallbackOrderId.length > 8
        ? fallbackOrderId.substring(0, 8)
        : fallbackOrderId;
  }

  Future<void> _callPhone(String phone) async {
    final uri = Uri(scheme: 'tel', path: phone);
    await launchUrl(uri);
  }

  Future<void> _openRiderLocation(double latitude, double longitude) async {
    final uri = Uri.parse(
      'https://www.google.com/maps/search/?api=1&query=$latitude,$longitude',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }
}

class _MapLegendDot extends StatelessWidget {
  const _MapLegendDot({
    required this.color,
    required this.icon,
    required this.label,
  });

  final Color color;
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 8.h),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.09),
          borderRadius: BorderRadius.circular(999.r),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: color, size: 15.w),
            SizedBox(width: 5.w),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.labelSmall(
                  color: color,
                ).copyWith(fontWeight: FontWeight.w900),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
