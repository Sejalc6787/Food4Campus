import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../providers/orders_providers.dart';

/// Order History Screen
class OrderHistoryScreen extends ConsumerStatefulWidget {
  const OrderHistoryScreen({super.key});

  @override
  ConsumerState<OrderHistoryScreen> createState() => _OrderHistoryScreenState();
}

class _OrderHistoryScreenState extends ConsumerState<OrderHistoryScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(ordersNotifierProvider.notifier).loadOrders();
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final ordersState = ref.watch(ordersNotifierProvider);

    final scaffoldBg = isDark
        ? const Color(0xFF221910)
        : const Color(0xFFF8F7F6);

    return Scaffold(
      backgroundColor: scaffoldBg,
      body: SafeArea(
        child: Column(
          children: [
            // Sticky Header & Search
            Container(
              color: scaffoldBg,
              child: Column(
                children: [
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 8.h),
                    child: Row(
                      children: [
                        InkWell(
                          onTap: () => context.pop(),
                          borderRadius: BorderRadius.circular(20.r),
                          child: Container(
                            width: 40.w,
                            height: 40.w,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: isDark
                                  ? Colors.grey.shade800
                                  : Colors.grey.shade100,
                            ),
                            child: Icon(
                              Icons.arrow_back,
                              color: isDark ? Colors.white : Colors.black,
                              size: 24.sp,
                            ),
                          ),
                        ),
                        SizedBox(width: 12.w),
                        Expanded(
                          child: Text(
                            'Order History',
                            style: AppTextStyles.titleLarge().copyWith(
                              fontWeight: FontWeight.bold,
                              fontSize: 20.sp,
                              color: isDark ? Colors.white : Colors.black,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 8.h),
                    child: Container(
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF2A2018) : Colors.white,
                        borderRadius: BorderRadius.circular(12.r),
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
                      child: TextField(
                        decoration: InputDecoration(
                          hintText: 'Search by restaurant or dish...',
                          hintStyle: AppTextStyles.bodyMedium(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.4,
                            ),
                          ),
                          prefixIcon: Icon(
                            Icons.search,
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.4,
                            ),
                          ),
                          border: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: 16.w,
                            vertical: 10.h,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Main Content
            Expanded(child: _buildBody(theme, ordersState, isDark)),
          ],
        ),
      ),
    );
  }

  Widget _buildBody(ThemeData theme, OrdersState ordersState, bool isDark) {
    if (ordersState.isLoading && ordersState.orders.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (ordersState.error != null && ordersState.orders.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.error_outline,
              size: 64.w,
              color: theme.colorScheme.error,
            ),
            SizedBox(height: 16.h),
            Text(ordersState.error!, style: AppTextStyles.bodyMedium()),
            SizedBox(height: 16.h),
            TextButton(
              onPressed: () =>
                  ref.read(ordersNotifierProvider.notifier).loadOrders(),
              child: const Text('Retry'),
            ),
          ],
        ),
      );
    }

    if (ordersState.orders.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.receipt_long_outlined,
              size: 80.w,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
            ),
            SizedBox(height: 16.h),
            Text('No orders yet', style: AppTextStyles.titleLarge()),
            SizedBox(height: 8.h),
            Text(
              'Your order history will appear here',
              style: AppTextStyles.bodyMedium(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
              ),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => ref.read(ordersNotifierProvider.notifier).loadOrders(),
      child: ListView.builder(
        padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 80.h),
        itemCount: ordersState.orders.length,
        itemBuilder: (context, index) {
          final order = ordersState.orders[index];
          return Padding(
            padding: EdgeInsets.only(bottom: 16.h),
            child: _OrderCard(order: order, isDark: isDark),
          );
        },
      ),
    );
  }
}

class _OrderCard extends ConsumerWidget {
  final Order order;
  final bool isDark;

  const _OrderCard({required this.order, required this.isDark});

  String _formatRupees(num amount) {
    final value = amount.toDouble();
    if (value == value.roundToDouble()) {
      return '₹${value.toStringAsFixed(0)}';
    }
    return '₹${value.toStringAsFixed(2)}';
  }

  Color _getStatusBgColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange.shade50;
      case 'confirmed':
      case 'preparing':
        return Colors.blue.shade50;
      case 'ready':
      case 'picked_up':
      case 'on_the_way':
        return Colors.deepPurple.shade50;
      case 'delivered':
        return Colors.green.shade50;
      case 'cancelled':
        return Colors.red.shade50;
      default:
        return Colors.grey.shade50;
    }
  }

  Color _getStatusDarkBgColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange.shade900.withValues(alpha: 0.2);
      case 'confirmed':
      case 'preparing':
        return Colors.blue.shade900.withValues(alpha: 0.2);
      case 'ready':
      case 'picked_up':
      case 'on_the_way':
        return Colors.deepPurple.shade900.withValues(alpha: 0.2);
      case 'delivered':
        return Colors.green.shade900.withValues(alpha: 0.2);
      case 'cancelled':
        return Colors.red.shade900.withValues(alpha: 0.2);
      default:
        return Colors.grey.shade900.withValues(alpha: 0.2);
    }
  }

  Color _getStatusBorderColor(String status, {bool isDark = false}) {
    if (isDark) {
      switch (status) {
        case 'delivered':
          return Colors.green.shade900.withValues(alpha: 0.3);
        case 'cancelled':
          return Colors.red.shade900.withValues(alpha: 0.3);
        default:
          return Colors.grey.shade800;
      }
    } else {
      switch (status) {
        case 'delivered':
          return Colors.green.shade100;
        case 'cancelled':
          return Colors.red.shade100;
        default:
          return Colors.grey.shade200;
      }
    }
  }

  Color _getStatusTextColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange.shade700;
      case 'confirmed':
      case 'preparing':
        return Colors.blue.shade700;
      case 'ready':
      case 'picked_up':
      case 'on_the_way':
        return Colors.deepPurple.shade700;
      case 'delivered':
        return Colors.green.shade700;
      case 'cancelled':
        return Colors.red.shade600;
      default:
        return Colors.grey.shade700;
    }
  }

  Color _getStatusDarkTextColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.orange.shade400;
      case 'confirmed':
      case 'preparing':
        return Colors.blue.shade400;
      case 'ready':
      case 'picked_up':
      case 'on_the_way':
        return Colors.deepPurple.shade400;
      case 'delivered':
        return Colors.green.shade400;
      case 'cancelled':
        return Colors.red.shade400;
      default:
        return Colors.grey.shade400;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'delivered':
        return Icons.check_circle;
      case 'cancelled':
        return Icons.cancel;
      case 'pending':
        return Icons.schedule;
      default:
        return Icons.local_shipping;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);

    final statusBgColor = isDark
        ? _getStatusDarkBgColor(order.status)
        : _getStatusBgColor(order.status);
    final statusTextColor = isDark
        ? _getStatusDarkTextColor(order.status)
        : _getStatusTextColor(order.status);
    final statusBorderColor = _getStatusBorderColor(
      order.status,
      isDark: isDark,
    );
    final statusIcon = _getStatusIcon(order.status);

    final itemsSummary = order.items.isNotEmpty
        ? order.items.map((i) => i.name).join(', ')
        : 'Assorted Items';
    final itemCountText =
        '${order.itemCount} item${order.itemCount != 1 ? 's' : ''}';
    final formattedDate = DateFormat(
      'MMM dd, yyyy \\at hh:mm a',
    ).format(order.createdAt);

    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF2A2018) : Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: theme.dividerColor.withValues(alpha: 0.1)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          // Restaurant & Status Header
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    Container(
                      width: 48.w,
                      height: 48.w,
                      decoration: BoxDecoration(
                        color: isDark
                            ? Colors.grey.shade800
                            : Colors.grey.shade200,
                        borderRadius: BorderRadius.circular(12.r),
                        border: Border.all(
                          color: theme.dividerColor.withValues(alpha: 0.1),
                        ),
                        image: const DecorationImage(
                          image: NetworkImage(
                            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=200&auto=format&fit=crop',
                          ), // Dummy Image
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            order.restaurantName,
                            style: AppTextStyles.titleMedium().copyWith(
                              fontWeight: FontWeight.bold,
                              height: 1.2,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                          SizedBox(height: 2.h),
                          Text(
                            'Local Area • 2.5 km', // Dummy Subtitle
                            style: AppTextStyles.labelSmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.5,
                              ),
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: statusBgColor,
                  borderRadius: BorderRadius.circular(4.r),
                  border: Border.all(color: statusBorderColor),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(statusIcon, size: 14.sp, color: statusTextColor),
                    SizedBox(width: 4.w),
                    Text(
                      order.statusLabel,
                      style: AppTextStyles.labelSmall(
                        color: statusTextColor,
                      ).copyWith(fontWeight: FontWeight.w500, fontSize: 12.sp),
                    ),
                  ],
                ),
              ),
            ],
          ),

          SizedBox(height: 16.h),

          // Order Details Box
          Container(
            padding: EdgeInsets.all(12.w),
            decoration: BoxDecoration(
              color: isDark
                  ? const Color(0xFF1F2937).withValues(alpha: 0.5)
                  : const Color(0xFFF9FAFB),
              borderRadius: BorderRadius.circular(8.r),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                RichText(
                  text: TextSpan(
                    style: TextStyle(
                      fontFamily: 'Plus Jakarta Sans',
                      color: isDark
                          ? const Color(0xFFD1D5DB)
                          : const Color(0xFF4B5563),
                      fontSize: 14.sp,
                    ),
                    children: [
                      TextSpan(
                        text: itemCountText,
                        style: TextStyle(
                          fontWeight: FontWeight.w500,
                          color: isDark
                              ? Colors.white
                              : const Color(0xFF111827),
                        ),
                      ),
                      TextSpan(text: ' • $itemsSummary'),
                    ],
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),

                SizedBox(height: 12.h),

                // Custom Dashed Divider
                LayoutBuilder(
                  builder: (context, constraints) {
                    final boxWidth = constraints.constrainWidth();
                    const dashWidth = 4.0;
                    const dashSpace = 4.0;
                    final dashCount = (boxWidth / (dashWidth + dashSpace))
                        .floor();
                    return Flex(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      direction: Axis.horizontal,
                      children: List.generate(dashCount, (_) {
                        return SizedBox(
                          width: dashWidth,
                          height: 1.h,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              color: isDark
                                  ? const Color(0xFF374151)
                                  : const Color(0xFFE5E7EB),
                            ),
                          ),
                        );
                      }),
                    );
                  },
                ),

                SizedBox(height: 12.h),

                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      formattedDate,
                      style: TextStyle(
                        fontFamily: 'Plus Jakarta Sans',
                        color: isDark
                            ? const Color(0xFF9CA3AF)
                            : const Color(0xFF6B7280),
                        fontSize: 12.sp,
                      ),
                    ),
                    Text(
                      _formatRupees(order.total),
                      style: TextStyle(
                        fontFamily: 'Plus Jakarta Sans',
                        fontWeight: FontWeight.bold,
                        color: isDark ? Colors.white : const Color(0xFF111827),
                        fontSize: 14.sp,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          SizedBox(height: 12.h),

          if (order.deliveryPartnerName != null ||
              order.deliveryPartnerPhone != null) ...[
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: isDark
                    ? Colors.green.shade900.withValues(alpha: 0.14)
                    : Colors.green.shade50,
                borderRadius: BorderRadius.circular(8.r),
                border: Border.all(
                  color: isDark
                      ? Colors.green.shade900.withValues(alpha: 0.22)
                      : Colors.green.shade100,
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.delivery_dining,
                    size: 18.sp,
                    color: Colors.green.shade700,
                  ),
                  SizedBox(width: 10.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          order.deliveryPartnerName ?? 'Delivery Partner',
                          style: AppTextStyles.labelMedium().copyWith(
                            fontWeight: FontWeight.w800,
                            color: isDark ? Colors.white : Colors.black,
                          ),
                        ),
                        if (order.deliveryPartnerPhone != null)
                          Text(
                            order.deliveryPartnerPhone!,
                            style: AppTextStyles.labelSmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.62,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: 12.h),
          ],

          // Action Buttons
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 36.h,
                  child: OutlinedButton(
                    onPressed: () {
                      context.pushNamed(
                        RouteNames.orderDetails,
                        pathParameters: {'orderId': order.id},
                      );
                    },
                    style: OutlinedButton.styleFrom(
                      padding: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8.r),
                      ),
                      side: BorderSide(
                        color: isDark
                            ? const Color(0xFF374151)
                            : const Color(0xFFE5E7EB),
                      ),
                      foregroundColor: order.status == 'cancelled'
                          ? (isDark
                                ? const Color(0xFFD1D5DB)
                                : const Color(0xFF4B5563))
                          : const Color(0xFFee8c2b),
                    ),
                    child: Text(
                      'View Details',
                      style: TextStyle(
                        fontFamily: 'Plus Jakarta Sans',
                        fontSize: 13.sp,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ),
              if (order.status != 'cancelled') ...[
                SizedBox(width: 8.w),
                if (order.status == 'delivered' && !order.isReviewed) ...[
                  Expanded(
                    child: SizedBox(
                      height: 36.h,
                      child: ElevatedButton(
                        onPressed: () => context.pushNamed(
                          RouteNames.rateOrder,
                          pathParameters: {'orderId': order.id},
                        ),
                        style: ElevatedButton.styleFrom(
                          padding: EdgeInsets.zero,
                          backgroundColor: Colors.amber.shade700,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          elevation: 0,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.star_outline, size: 16.sp),
                            SizedBox(width: 4.w),
                            Text(
                              'Rate Order',
                              style: TextStyle(
                                fontFamily: 'Plus Jakarta Sans',
                                fontSize: 13.sp,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                ],
                Expanded(
                  child: SizedBox(
                    height: 36.h,
                    child: ElevatedButton(
                      onPressed: () async {
                        if (order.isActive) {
                          context.pushNamed(
                            RouteNames.orderTracking,
                            pathParameters: {'orderId': order.id},
                          );
                        } else {
                          final success = await ref
                              .read(ordersNotifierProvider.notifier)
                              .reorder(order.id);
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  success
                                      ? 'Items added to cart!'
                                      : 'Failed to reorder',
                                ),
                                backgroundColor: success
                                    ? Colors.green
                                    : Colors.red,
                              ),
                            );
                            if (success) {
                              context.pushNamed(RouteNames.cart);
                            }
                          }
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        padding: EdgeInsets.zero,
                        backgroundColor: const Color(0xFFee8c2b),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        elevation: 0,
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            order.isActive
                                ? Icons.track_changes_outlined
                                : Icons.refresh,
                            size: 16.sp,
                          ),
                          SizedBox(width: 4.w),
                          Text(
                            order.isActive ? 'Track Order' : 'Reorder',
                            style: TextStyle(
                              fontFamily: 'Plus Jakarta Sans',
                              fontSize: 13.sp,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
