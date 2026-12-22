import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:restaulab_mobile/core/network/api_endpoints.dart';
import 'package:flutter/foundation.dart';

class SocketService {
  static final SocketService _instance = SocketService._internal();
  factory SocketService() => _instance;
  SocketService._internal();

  io.Socket? _socket;
  final _orderUpdateController =
      StreamController<Map<String, dynamic>>.broadcast();

  Stream<Map<String, dynamic>> get orderUpdates =>
      _orderUpdateController.stream;

  void initSocket() {
    if (_socket != null && _socket!.connected) return;

    // Remove the /api/v1 part from baseUrl to get the host url
    final hostUrl = ApiEndpoints.baseUrl.replaceAll('/api/v1', '');

    _socket = io.io(hostUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': true,
    });

    _socket!.onConnect((_) {
      debugPrint('Socket connected: ${_socket!.id}');
    });

    _socket!.on('orderStatusUpdated', (data) {
      debugPrint('Push Notification - Order Update: $data');
      if (data is Map) {
        _orderUpdateController.add(Map<String, dynamic>.from(data));
      }
    });

    _socket!.on('order.event', (data) {
      debugPrint('Realtime Order Event: $data');
      if (data is Map) {
        final event = Map<String, dynamic>.from(data);
        final order = event['order'];
        if (order is Map) {
          final orderMap = Map<String, dynamic>.from(order);
          _orderUpdateController.add({
            'type': event['type'],
            'orderId': orderMap['id'],
            'orderNumber': orderMap['orderNumber'],
            'status': orderMap['status'],
            'paymentStatus': orderMap['paymentStatus'],
            'deliveryPartnerId': orderMap['deliveryPartnerId'],
            'emittedAt': event['emittedAt'],
          });
        }
      }
    });

    _socket!.onDisconnect((_) {
      debugPrint('Socket disconnected');
    });
  }

  void joinRoom(String roomId) {
    if (_socket?.connected ?? false) {
      _socket!.emit('joinRoom', roomId);
      debugPrint('Socket Joined room: $roomId');
    }
  }

  void joinOrderRooms({
    required String tenantId,
    String? userId,
    String? restaurantId,
    String? deliveryPartnerId,
    List<String> roles = const [],
  }) {
    final payload = <String, dynamic>{
      'tenantId': tenantId,
      if (userId != null) 'userId': userId,
      if (restaurantId != null) 'restaurantId': restaurantId,
      if (deliveryPartnerId != null) 'deliveryPartnerId': deliveryPartnerId,
      if (roles.isNotEmpty) 'roles': roles,
    };

    if (_socket?.connected ?? false) {
      _socket!.emit('joinOrderRooms', payload);
      debugPrint('Socket joined order rooms: $payload');
    } else {
      _socket?.onConnect((_) {
        _socket?.emit('joinOrderRooms', payload);
        debugPrint('Socket joined order rooms after connect: $payload');
      });
    }
  }

  void leaveRoom(String roomId) {
    if (_socket?.connected ?? false) {
      _socket!.emit('leaveRoom', roomId);
    }
  }

  void dispose() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
  }
}

final socketService = SocketService();
