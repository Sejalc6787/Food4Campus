import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Notification Service Provider
final notificationServiceProvider = Provider<NotificationService>((ref) {
  return NotificationService();
});

/// Push Notification Model
class PushNotification {
  final String id;
  final String title;
  final String body;
  final Map<String, dynamic>? data;
  final DateTime receivedAt;
  final NotificationType type;
  final bool isRead;

  const PushNotification({
    required this.id,
    required this.title,
    required this.body,
    this.data,
    required this.receivedAt,
    required this.type,
    this.isRead = false,
  });

  PushNotification copyWith({bool? isRead}) {
    return PushNotification(
      id: id,
      title: title,
      body: body,
      data: data,
      receivedAt: receivedAt,
      type: type,
      isRead: isRead ?? this.isRead,
    );
  }
}

enum NotificationType {
  orderUpdate,
  promotion,
  newRestaurant,
  general,
}

/// Notification Service - Handles FCM and local notifications
class NotificationService {
  /// Initialize notification service
  Future<void> initialize() async {
    // TODO: Initialize Firebase Messaging
    // await Firebase.initializeApp();
    // await _requestPermission();
    // await _setupForegroundHandler();
    // await _setupBackgroundHandler();
    debugPrint('NotificationService initialized');
  }

  /// Request notification permission
  Future<bool> requestPermission() async {
    // TODO: Request FCM permission
    // final settings = await FirebaseMessaging.instance.requestPermission(
    //   alert: true,
    //   badge: true,
    //   sound: true,
    // );
    // return settings.authorizationStatus == AuthorizationStatus.authorized;
    return true;
  }

  /// Get FCM token
  Future<String?> getToken() async {
    // TODO: Get FCM token
    // return await FirebaseMessaging.instance.getToken();
    return 'mock_fcm_token_${DateTime.now().millisecondsSinceEpoch}';
  }

  /// Subscribe to topic
  Future<void> subscribeToTopic(String topic) async {
    // TODO: Subscribe to FCM topic
    // await FirebaseMessaging.instance.subscribeToTopic(topic);
    debugPrint('Subscribed to topic: $topic');
  }

  /// Unsubscribe from topic
  Future<void> unsubscribeFromTopic(String topic) async {
    // TODO: Unsubscribe from FCM topic
    // await FirebaseMessaging.instance.unsubscribeFromTopic(topic);
    debugPrint('Unsubscribed from topic: $topic');
  }

  /// Handle foreground notification
  void handleForegroundNotification(PushNotification notification) {
    // TODO: Show local notification or in-app banner
    debugPrint('Foreground notification: ${notification.title}');
  }

  /// Handle notification tap (when app opened from notification)
  void handleNotificationTap(PushNotification notification) {
    // TODO: Navigate based on notification type and data
    switch (notification.type) {
      case NotificationType.orderUpdate:
        // Navigate to order detail
        final orderId = notification.data?['orderId'];
        debugPrint('Navigate to order: $orderId');
        break;
      case NotificationType.promotion:
        // Navigate to promo/restaurant
        final restaurantId = notification.data?['restaurantId'];
        debugPrint('Navigate to restaurant: $restaurantId');
        break;
      case NotificationType.newRestaurant:
        // Navigate to restaurant
        final restaurantId = notification.data?['restaurantId'];
        debugPrint('Navigate to restaurant: $restaurantId');
        break;
      case NotificationType.general:
        // Navigate to notifications screen
        debugPrint('Navigate to notifications');
        break;
    }
  }

  /// Show local notification
  Future<void> showLocalNotification({
    required String title,
    required String body,
    Map<String, dynamic>? payload,
  }) async {
    // TODO: Show local notification using flutter_local_notifications
    // await FlutterLocalNotificationsPlugin().show(
    //   id,
    //   title,
    //   body,
    //   notificationDetails,
    //   payload: jsonEncode(payload),
    // );
    debugPrint('Local notification: $title - $body');
  }

  /// Cancel all notifications
  Future<void> cancelAllNotifications() async {
    // TODO: Cancel all local notifications
    // await FlutterLocalNotificationsPlugin().cancelAll();
    debugPrint('Cancelled all notifications');
  }

  /// Parse notification type from data
  NotificationType parseNotificationType(Map<String, dynamic>? data) {
    final type = data?['type'] as String?;
    switch (type) {
      case 'order_update':
        return NotificationType.orderUpdate;
      case 'promotion':
        return NotificationType.promotion;
      case 'new_restaurant':
        return NotificationType.newRestaurant;
      default:
        return NotificationType.general;
    }
  }
}

/// Notifications State Provider
final notificationsProvider = StateNotifierProvider<NotificationsNotifier, NotificationsState>((ref) {
  return NotificationsNotifier();
});

class NotificationsState {
  final List<PushNotification> notifications;
  final int unreadCount;

  const NotificationsState({
    this.notifications = const [],
    this.unreadCount = 0,
  });

  NotificationsState copyWith({
    List<PushNotification>? notifications,
    int? unreadCount,
  }) {
    return NotificationsState(
      notifications: notifications ?? this.notifications,
      unreadCount: unreadCount ?? this.unreadCount,
    );
  }
}

class NotificationsNotifier extends StateNotifier<NotificationsState> {
  NotificationsNotifier() : super(const NotificationsState());

  void addNotification(PushNotification notification) {
    state = state.copyWith(
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    );
  }

  void markAsRead(String notificationId) {
    final updated = state.notifications.map((n) {
      if (n.id == notificationId && !n.isRead) {
        return n.copyWith(isRead: true);
      }
      return n;
    }).toList();

    final unread = updated.where((n) => !n.isRead).length;
    state = state.copyWith(notifications: updated, unreadCount: unread);
  }

  void markAllAsRead() {
    final updated = state.notifications.map((n) => n.copyWith(isRead: true)).toList();
    state = state.copyWith(notifications: updated, unreadCount: 0);
  }

  void clearNotifications() {
    state = const NotificationsState();
  }
}
