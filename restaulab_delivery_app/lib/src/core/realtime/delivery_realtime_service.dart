import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../config/app_config.dart';

final deliveryRealtimeServiceProvider = Provider((ref) {
  final service = DeliveryRealtimeService();
  ref.onDispose(service.dispose);
  return service;
});

class DeliveryRealtimeService {
  io.Socket? _socket;
  final _events = StreamController<Map<String, dynamic>>.broadcast();

  Stream<Map<String, dynamic>> get events => _events.stream;

  void connect() {
    if (_socket?.connected ?? false) return;

    final socketUrl = AppConfig.baseUrl.replaceFirst(
      RegExp(r'/api/v\d+/?$'),
      '',
    );
    _socket = io.io(socketUrl, <String, dynamic>{
      'transports': ['websocket', 'polling'],
      'autoConnect': true,
    });

    _socket?.onConnect((_) {
      debugPrint('Delivery socket connected: ${_socket?.id}');
    });

    _socket?.on('order.event', (data) {
      if (data is! Map) return;
      final event = Map<String, dynamic>.from(data);
      final order = event['order'];
      if (order is! Map) return;
      final orderMap = Map<String, dynamic>.from(order);
      _events.add({
        'type': event['type'],
        'orderId': orderMap['id'],
        'orderNumber': orderMap['orderNumber'],
        'status': orderMap['status'],
        'deliveryPartnerId': orderMap['deliveryPartnerId'],
        'emittedAt': event['emittedAt'],
      });
    });

    _socket?.onDisconnect((_) {
      debugPrint('Delivery socket disconnected');
    });
  }

  void joinOrderRooms({
    required String tenantId,
    required String deliveryPartnerId,
  }) {
    connect();
    final payload = {
      'tenantId': tenantId,
      'deliveryPartnerId': deliveryPartnerId,
      'roles': const ['DELIVERY_PARTNER'],
    };

    if (_socket?.connected ?? false) {
      _socket?.emit('joinOrderRooms', payload);
    } else {
      _socket?.onConnect((_) => _socket?.emit('joinOrderRooms', payload));
    }
  }

  void dispose() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _events.close();
  }
}
