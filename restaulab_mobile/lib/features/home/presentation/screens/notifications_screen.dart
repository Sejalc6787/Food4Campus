import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/router/app_router.dart';
import '../../../profile/data/repositories/profile_repository.dart';

/// Notification Model
class AppNotification {
  final String id;
  final String title;
  final String body;
  final String time;
  final NotificationType type;
  final bool isRead;
  final String? orderId;
  final String? imageUrl;

  const AppNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.time,
    required this.type,
    this.isRead = false,
    this.orderId,
    this.imageUrl,
  });

  factory AppNotification.fromMap(Map<String, dynamic> json) {
    return AppNotification(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      body: json['body']?.toString() ?? json['message']?.toString() ?? '',
      time: _formatTime(
        json['createdAt']?.toString() ?? json['time']?.toString() ?? '',
      ),
      type: _parseType(json['type']?.toString() ?? ''),
      isRead: json['isRead'] as bool? ?? json['read'] as bool? ?? false,
      orderId: json['orderId']?.toString(),
      imageUrl: json['imageUrl']?.toString(),
    );
  }

  static String _formatTime(String raw) {
    if (raw.isEmpty) return '';
    try {
      final dt = DateTime.parse(raw);
      final diff = DateTime.now().difference(dt);
      if (diff.inMinutes < 1) return 'Just now';
      if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
      if (diff.inHours < 24) return '${diff.inHours}h ago';
      if (diff.inDays < 7) return '${diff.inDays}d ago';
      return '${dt.day}/${dt.month}/${dt.year}';
    } catch (_) {
      return raw;
    }
  }

  static NotificationType _parseType(String type) {
    switch (type.toLowerCase()) {
      case 'order':
      case 'order_update':
        return NotificationType.order;
      case 'offer':
      case 'promo':
      case 'promotion':
        return NotificationType.offer;
      default:
        return NotificationType.general;
    }
  }
}

enum NotificationType { order, offer, general }

/// Notifications Provider — fetches from API
final notificationsProvider = FutureProvider<List<AppNotification>>((
  ref,
) async {
  final repository = ref.read(profileRepositoryProvider);
  final rawList = await repository.getNotifications();
  return rawList.map((m) => AppNotification.fromMap(m)).toList();
});

/// Notifications Screen
class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final notificationsAsync = ref.watch(notificationsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          TextButton(
            onPressed: () async {
              final repository = ref.read(profileRepositoryProvider);
              await repository.markAllNotificationsRead();
              ref.invalidate(notificationsProvider);
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('All notifications marked as read'),
                  ),
                );
              }
            },
            child: const Text('Mark all read'),
          ),
        ],
      ),
      body: notificationsAsync.when(
        data: (notifications) {
          if (notifications.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.notifications_off_outlined,
                    size: 80.w,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
                  ),
                  SizedBox(height: 16.h),
                  Text('No notifications', style: AppTextStyles.titleLarge()),
                  SizedBox(height: 8.h),
                  Text(
                    "You're all caught up!",
                    style: AppTextStyles.bodyMedium(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                    ),
                  ),
                ],
              ),
            );
          }

          return ListView.separated(
            padding: EdgeInsets.symmetric(vertical: 8.h),
            itemCount: notifications.length,
            separatorBuilder: (_, __) => Divider(height: 1.h),
            itemBuilder: (context, index) {
              final notification = notifications[index];
              return _NotificationTile(notification: notification);
            },
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.error_outline,
                size: 48.w,
                color: theme.colorScheme.error,
              ),
              SizedBox(height: 16.h),
              Text(
                'Failed to load notifications',
                style: AppTextStyles.bodyMedium(),
              ),
              SizedBox(height: 8.h),
              TextButton(
                onPressed: () => ref.invalidate(notificationsProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  final AppNotification notification;

  const _NotificationTile({required this.notification});

  IconData get _icon {
    switch (notification.type) {
      case NotificationType.order:
        return Icons.receipt_long;
      case NotificationType.offer:
        return Icons.local_offer;
      case NotificationType.general:
        return Icons.info;
    }
  }

  Color _getIconColor(ThemeData theme) {
    switch (notification.type) {
      case NotificationType.order:
        return Colors.green;
      case NotificationType.offer:
        return Colors.orange;
      case NotificationType.general:
        return theme.colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final iconColor = _getIconColor(theme);

    return Container(
      color: notification.isRead
          ? null
          : theme.colorScheme.primary.withValues(alpha: 0.05),
      child: ListTile(
        contentPadding: EdgeInsets.symmetric(
          horizontal: AppSpacing.pagePaddingHorizontal,
          vertical: 8.h,
        ),
        leading: Container(
          padding: EdgeInsets.all(10.w),
          decoration: BoxDecoration(
            color: iconColor.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(10.r),
          ),
          child: Icon(_icon, color: iconColor, size: 22.w),
        ),
        title: Text(
          notification.title,
          style: AppTextStyles.titleSmall(
            fontWeight: notification.isRead
                ? FontWeight.normal
                : FontWeight.w600,
          ),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: 4.h),
            Text(
              notification.body,
              style: AppTextStyles.bodySmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
              ),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            if (notification.imageUrl?.isNotEmpty == true) ...[
              SizedBox(height: 8.h),
              ClipRRect(
                borderRadius: BorderRadius.circular(10.r),
                child: Image.network(
                  notification.imageUrl!,
                  height: 84.h,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                ),
              ),
            ],
            SizedBox(height: 4.h),
            Text(
              notification.time,
              style: AppTextStyles.labelSmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
              ),
            ),
          ],
        ),
        onTap: () {
          if (notification.type == NotificationType.order &&
              notification.orderId != null) {
            context.pushNamed(
              RouteNames.orderDetails,
              pathParameters: {'orderId': notification.orderId!},
            );
          }
        },
      ),
    );
  }
}
