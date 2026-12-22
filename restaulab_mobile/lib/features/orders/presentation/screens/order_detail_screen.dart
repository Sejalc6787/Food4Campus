import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/utils/invoice_generator.dart';
import '../providers/orders_providers.dart';

/// Order Detail Screen
class OrderDetailScreen extends ConsumerWidget {
  final String orderId;

  const OrderDetailScreen({super.key, required this.orderId});

  static String _formatRupees(num amount) {
    final value = amount.toDouble();
    if (value == value.roundToDouble()) {
      return '₹${value.toStringAsFixed(0)}';
    }
    return '₹${value.toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final orderAsync = ref.watch(orderDetailProvider(orderId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Order Details'),
        actions: [
          IconButton(
            icon: const Icon(Icons.help_outline),
            onPressed: () => _openOrderHelp(context, orderAsync.valueOrNull),
          ),
        ],
      ),
      body: orderAsync.when(
        data: (order) => _buildContent(context, ref, theme, order),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppEmptyState(
          icon: Icons.receipt_outlined,
          title: 'Failed to load order',
          subtitle: err.toString(),
        ),
      ),
    );
  }

  Widget _buildContent(
    BuildContext context,
    WidgetRef ref,
    ThemeData theme,
    Order order,
  ) {
    final statusColor = _getStatusColor(order.status);

    return SingleChildScrollView(
      child: Column(
        children: [
          // Status Banner
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(16.w),
            color: statusColor.withValues(alpha: 0.1),
            child: Row(
              children: [
                Icon(
                  _getStatusIcon(order.status),
                  color: statusColor,
                  size: 24.w,
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        order.statusLabel,
                        style: AppTextStyles.titleMedium(color: statusColor),
                      ),
                      Text(
                        DateFormat(
                          'dd MMM yyyy, hh:mm a',
                        ).format(order.createdAt),
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.6,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  order.publicOrderLabel,
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),

          if (order.deliveryOtp != null &&
              order.deliveryOtp!.isNotEmpty &&
              !order.isDelivered &&
              !order.isCancelled)
            Padding(
              padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 0),
              child: AppCard(
                child: Row(
                  children: [
                    Container(
                      width: 44.w,
                      height: 44.w,
                      decoration: BoxDecoration(
                        color: Colors.orange.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(12.r),
                      ),
                      child: const Icon(
                        Icons.pin_outlined,
                        color: Colors.orange,
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Delivery OTP',
                            style: AppTextStyles.titleSmall(),
                          ),
                          SizedBox(height: 4.h),
                          Text(
                            'Share this OTP only when the delivery partner reaches you.',
                            style: AppTextStyles.bodySmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.6,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      order.deliveryOtp!,
                      style: AppTextStyles.headlineSmall().copyWith(
                        color: Colors.orange.shade800,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 2,
                      ),
                    ),
                  ],
                ),
              ),
            ),

          Padding(
            padding: EdgeInsets.all(16.w),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Restaurant Info
                AppCard(
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8.r),
                        child: Container(
                          width: 60.w,
                          height: 60.w,
                          color: Colors.grey.shade200,
                          child: order.restaurantImage.isNotEmpty
                              ? Image.network(
                                  order.restaurantImage,
                                  fit: BoxFit.cover,
                                  errorBuilder: (_, __, ___) => const Icon(
                                    Icons.restaurant,
                                    color: Colors.grey,
                                  ),
                                )
                              : const Icon(
                                  Icons.restaurant,
                                  color: Colors.grey,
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
                              style: AppTextStyles.titleMedium(),
                            ),
                            SizedBox(height: 4.h),
                            Text(
                              '${order.items.length} items • ${_formatRupees(order.total)}',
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
                ),

                SizedBox(height: 16.h),

                // Order Items
                Text('Order Items', style: AppTextStyles.titleMedium()),
                SizedBox(height: 12.h),
                AppCard(
                  padding: EdgeInsets.zero,
                  child: Column(
                    children: order.items.asMap().entries.map((entry) {
                      final index = entry.key;
                      final item = entry.value;
                      return Column(
                        children: [
                          Padding(
                            padding: EdgeInsets.all(16.w),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  padding: EdgeInsets.all(2.w),
                                  decoration: BoxDecoration(
                                    border: Border.all(
                                      color: item.isVeg
                                          ? Colors.green
                                          : Colors.red,
                                      width: 2,
                                    ),
                                  ),
                                  child: Icon(
                                    Icons.circle,
                                    size: 8.w,
                                    color: item.isVeg
                                        ? Colors.green
                                        : Colors.red,
                                  ),
                                ),
                                SizedBox(width: 12.w),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        item.name,
                                        style: AppTextStyles.bodyMedium(),
                                      ),
                                      if (item.addons.isNotEmpty)
                                        Padding(
                                          padding: EdgeInsets.only(top: 4.h),
                                          child: Text(
                                            'Add-ons: ${item.addons.join(', ')}',
                                            style: AppTextStyles.bodySmall(
                                              color: theme.colorScheme.onSurface
                                                  .withValues(alpha: 0.6),
                                            ),
                                          ),
                                        ),
                                      if (item
                                              .specialInstructions
                                              ?.isNotEmpty ==
                                          true)
                                        Padding(
                                          padding: EdgeInsets.only(top: 4.h),
                                          child: Text(
                                            item.specialInstructions!,
                                            style:
                                                AppTextStyles.bodySmall(
                                                  color: theme
                                                      .colorScheme
                                                      .onSurface
                                                      .withValues(alpha: 0.5),
                                                ).copyWith(
                                                  fontStyle: FontStyle.italic,
                                                ),
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                                Text(
                                  '${item.quantity} x ₹${item.price.toStringAsFixed(0)}',
                                  style: AppTextStyles.bodyMedium(),
                                ),
                              ],
                            ),
                          ),
                          if (index < order.items.length - 1)
                            Divider(height: 1, indent: 16.w, endIndent: 16.w),
                        ],
                      );
                    }).toList(),
                  ),
                ),

                SizedBox(height: 16.h),

                // Bill Details
                Text('Bill Details', style: AppTextStyles.titleMedium()),
                SizedBox(height: 12.h),
                AppCard(
                  child: Column(
                    children: [
                      _buildBillRow(
                        'Item Total',
                        _formatRupees(order.subtotal ?? order.total),
                        theme,
                      ),
                      if ((order.deliveryFee ?? 0) > 0) ...[
                        SizedBox(height: 8.h),
                        _buildBillRow(
                          'Delivery Fee',
                          _formatRupees(order.deliveryFee!),
                          theme,
                        ),
                      ],
                      if ((order.packagingFee ?? 0) > 0) ...[
                        SizedBox(height: 8.h),
                        _buildBillRow(
                          'Packaging Fee',
                          _formatRupees(order.packagingFee!),
                          theme,
                        ),
                      ],
                      if ((order.discount ?? 0) > 0) ...[
                        SizedBox(height: 8.h),
                        _buildBillRow(
                          'Discount',
                          '-${_formatRupees(order.discount!)}',
                          theme,
                          valueColor: Colors.green,
                        ),
                      ],
                      if ((order.tax ?? 0) > 0) ...[
                        SizedBox(height: 8.h),
                        _buildBillRow(
                          'Taxes & Charges',
                          _formatRupees(order.tax!),
                          theme,
                        ),
                      ],
                      Divider(height: 24.h),
                      _buildBillRow(
                        'Total',
                        _formatRupees(order.total),
                        theme,
                        isBold: true,
                      ),
                      SizedBox(height: 8.h),
                      _buildBillRow(
                        'Payment',
                        order.payment?.method ?? 'N/A',
                        theme,
                      ),
                    ],
                  ),
                ),

                SizedBox(height: 16.h),

                // Delivery Address
                if (order.deliveryAddress != null) ...[
                  Text('Delivered To', style: AppTextStyles.titleMedium()),
                  SizedBox(height: 12.h),
                  AppCard(
                    child: Row(
                      children: [
                        Icon(
                          Icons.location_on_outlined,
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.6,
                          ),
                        ),
                        SizedBox(width: 12.w),
                        Expanded(
                          child: Text(
                            order.deliveryAddress!.address,
                            style: AppTextStyles.bodyMedium(),
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 16.h),
                ],

                // Delivery Partner
                if (order.deliveryPartnerName != null ||
                    order.deliveryPartnerPhone != null) ...[
                  Text('Delivery Partner', style: AppTextStyles.titleMedium()),
                  SizedBox(height: 12.h),
                  AppCard(
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 20.r,
                          child: const Icon(Icons.person),
                        ),
                        SizedBox(width: 12.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                order.deliveryPartnerName ?? 'Assigned rider',
                                style: AppTextStyles.bodyMedium(),
                              ),
                              if (order.deliveryPartnerPhone != null)
                                Text(
                                  order.deliveryPartnerPhone!,
                                  style: AppTextStyles.bodySmall(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.6),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  SizedBox(height: 16.h),
                ],

                SizedBox(height: 8.h),

                // Action Buttons
                _buildActionButtons(context, ref, theme, order),

                SizedBox(height: 12.h),

                if (!order.isReviewed)
                  AppButton(
                    text: 'Rate Order',
                    isOutlined: true,
                    onPressed: () {
                      context.push('/order/${order.id}/rate');
                    },
                  ),

                SizedBox(height: 12.h),

                // Download Invoice
                Center(
                  child: TextButton.icon(
                    onPressed: () async {
                      try {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Generating invoice...'),
                          ),
                        );
                        await InvoiceGenerator.downloadAndShareInvoice(order);
                      } catch (e) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Failed to generate invoice: \$e'),
                            ),
                          );
                        }
                      }
                    },
                    icon: Icon(Icons.download, size: 20.w),
                    label: const Text('Download Invoice'),
                  ),
                ),

                SizedBox(height: 16.h),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(
    BuildContext context,
    WidgetRef ref,
    ThemeData theme,
    Order order,
  ) {
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Need anything else?', style: AppTextStyles.titleMedium()),
          SizedBox(height: 12.h),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: order.isActive
                      ? () => context.pushNamed(
                          RouteNames.orderTracking,
                          pathParameters: {'orderId': order.id},
                        )
                      : () => _handleReorder(context, ref, order),
                  icon: Icon(
                    order.isActive
                        ? Icons.track_changes_rounded
                        : Icons.refresh_rounded,
                    size: 18.w,
                  ),
                  label: Text(order.isActive ? 'Track Order' : 'Reorder'),
                  style: ElevatedButton.styleFrom(
                    padding: EdgeInsets.symmetric(vertical: 12.h),
                  ),
                ),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _openOrderHelp(context, order),
                  icon: Icon(Icons.support_agent_rounded, size: 18.w),
                  label: const Text('Help'),
                  style: OutlinedButton.styleFrom(
                    padding: EdgeInsets.symmetric(vertical: 12.h),
                  ),
                ),
              ),
            ],
          ),
          if (_canShowRefundHint(order)) ...[
            SizedBox(height: 12.h),
            InkWell(
              onTap: () => _requestRefund(context, ref, order),
              borderRadius: BorderRadius.circular(12.r),
              child: Container(
                padding: EdgeInsets.all(12.w),
                decoration: BoxDecoration(
                  color: Colors.orange.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12.r),
                  border: Border.all(
                    color: Colors.orange.withValues(alpha: 0.22),
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.currency_rupee_rounded,
                      color: Colors.orange.shade800,
                      size: 18.w,
                    ),
                    SizedBox(width: 10.w),
                    Expanded(
                      child: Text(
                        'Refund or payment issue? Submit request to admin.',
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.75,
                          ),
                        ),
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, size: 18.w),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  bool _canShowRefundHint(Order order) {
    final paymentStatus = order.payment?.status.toLowerCase();
    return order.isCancelled ||
        paymentStatus == 'paid' ||
        paymentStatus == 'refunded' ||
        paymentStatus == 'refund_pending';
  }

  Future<void> _handleReorder(
    BuildContext context,
    WidgetRef ref,
    Order order,
  ) async {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Adding previous items to cart...')),
    );

    final success = await ref
        .read(ordersNotifierProvider.notifier)
        .reorder(order.id);

    if (!context.mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(success ? 'Items added to cart' : 'Failed to reorder'),
        backgroundColor: success ? Colors.green : Colors.red,
      ),
    );

    if (success) {
      context.pushNamed(RouteNames.cart);
    }
  }

  Future<void> _requestRefund(
    BuildContext context,
    WidgetRef ref,
    Order order,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Request refund'),
        content: Text(
          'Submit refund request for ${order.publicOrderLabel}? Admin team will review it.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Submit'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    final success = await ref
        .read(ordersNotifierProvider.notifier)
        .requestRefund(order.id);
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          success
              ? 'Refund request sent to admin'
              : 'Refund request failed. Try again.',
        ),
        backgroundColor: success ? Colors.green : Colors.red,
      ),
    );
  }

  void _openOrderHelp(
    BuildContext context,
    Order? order, {
    bool refundFocused = false,
  }) {
    final theme = Theme.of(context);
    showModalBottomSheet(
      context: context,
      showDragHandle: true,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22.r)),
      ),
      builder: (context) {
        final orderLabel = order == null
            ? 'this order'
            : order.publicOrderLabel;
        return Padding(
          padding: EdgeInsets.fromLTRB(20.w, 8.h, 20.w, 24.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                refundFocused ? 'Refund support' : 'Order support',
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                refundFocused
                    ? 'Share $orderLabel with support so the payment/refund can be checked quickly.'
                    : 'Share $orderLabel with support for food, delivery, payment, or cancellation help.',
                style: AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                ),
              ),
              SizedBox(height: 18.h),
              _supportSheetAction(
                context,
                icon: Icons.support_agent_rounded,
                title: 'Contact support',
                subtitle: 'Open help centre with email and call options',
                onTap: () {
                  context.pop();
                  context.pushNamed(RouteNames.help);
                },
              ),
              if (order != null) ...[
                SizedBox(height: 10.h),
                _supportSheetAction(
                  context,
                  icon: Icons.receipt_long_rounded,
                  title: 'Download invoice',
                  subtitle: 'Use invoice for payment or refund follow-up',
                  onTap: () async {
                    context.pop();
                    try {
                      await InvoiceGenerator.downloadAndShareInvoice(order);
                    } catch (_) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Failed to generate invoice'),
                          ),
                        );
                      }
                    }
                  },
                ),
              ],
            ],
          ),
        );
      },
    );
  }

  Widget _supportSheetAction(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    final theme = Theme.of(context);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14.r),
      child: Container(
        padding: EdgeInsets.all(14.w),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14.r),
          border: Border.all(color: theme.dividerColor.withValues(alpha: 0.2)),
        ),
        child: Row(
          children: [
            Icon(icon, color: theme.colorScheme.primary, size: 22.w),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTextStyles.bodyMedium().copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  SizedBox(height: 2.h),
                  Text(
                    subtitle,
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(
                        alpha: 0.55,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, size: 20.w),
          ],
        ),
      ),
    );
  }

  Widget _buildBillRow(
    String label,
    String value,
    ThemeData theme, {
    bool isBold = false,
    Color? valueColor,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: isBold
              ? AppTextStyles.titleMedium()
              : AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
                ),
        ),
        Text(
          value,
          style: isBold
              ? AppTextStyles.titleMedium()
              : AppTextStyles.bodyMedium(color: valueColor),
        ),
      ],
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'delivered':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      case 'preparing':
      case 'confirmed':
        return Colors.orange;
      case 'on_the_way':
      case 'picked_up':
        return Colors.blue;
      case 'ready':
        return Colors.teal;
      default:
        return Colors.grey;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'delivered':
        return Icons.check_circle;
      case 'cancelled':
        return Icons.cancel;
      case 'preparing':
      case 'confirmed':
        return Icons.restaurant;
      case 'on_the_way':
      case 'picked_up':
        return Icons.delivery_dining;
      case 'ready':
        return Icons.check_circle_outline;
      default:
        return Icons.pending;
    }
  }
}
