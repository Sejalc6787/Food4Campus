import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../shared/widgets/section_card.dart';
import '../../../shared/widgets/live_order_map.dart';
import '../../dashboard/data/delivery_repository.dart';
import '../domain/delivery_order.dart';

class OrderDetailScreen extends ConsumerWidget {
  const OrderDetailScreen({required this.orderId, super.key});

  static const routeBase = '/orders';
  static String route(String orderId) => '$routeBase/$orderId';

  final String orderId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(deliveryStateProvider);
    final order = state.orders.where((row) => row.id == orderId).firstOrNull;

    if (order == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.receipt_long, size: 48),
                const SizedBox(height: 12),
                const Text(
                  'Order is not in your current queue',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () =>
                      ref.read(deliveryStateProvider.notifier).refresh(),
                  child: const Text('Refresh orders'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text('#${order.orderNumber}')),
      body: RefreshIndicator(
        onRefresh: () => ref.read(deliveryStateProvider.notifier).refresh(),
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            _StatusHeader(order: order),
            const SizedBox(height: 12),
            _RouteMapCard(order: order),
            const SizedBox(height: 12),
            _StopCard(
              title: 'Pickup',
              name: order.restaurantName,
              address: order.restaurantAddress,
              phone: order.restaurantPhone,
              latitude: order.restaurantLatitude,
              longitude: order.restaurantLongitude,
              icon: Icons.storefront,
            ),
            const SizedBox(height: 12),
            _StopCard(
              title: 'Drop',
              name: order.customerName,
              address: order.deliveryAddress,
              phone: order.customerPhone,
              latitude: order.customerLatitude,
              longitude: order.customerLongitude,
              icon: Icons.home,
            ),
            const SizedBox(height: 12),
            _OrderItems(order: order),
            const SizedBox(height: 12),
            _PaymentCard(order: order),
            const SizedBox(height: 96),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        child: _OrderActions(order: order),
      ),
    );
  }
}

class _RouteMapCard extends StatelessWidget {
  const _RouteMapCard({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context) {
    if (order.restaurantLatitude == null ||
        order.restaurantLongitude == null ||
        order.customerLatitude == null ||
        order.customerLongitude == null) {
      return SectionCard(
        child: Row(
          children: [
            Icon(
              Icons.map_outlined,
              color: Theme.of(context).colorScheme.primary,
            ),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                'Map will appear after outlet and customer coordinates are available.',
              ),
            ),
          ],
        ),
      );
    }

    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.map_outlined),
              SizedBox(width: 8),
              Text('Live route', style: TextStyle(fontWeight: FontWeight.w900)),
            ],
          ),
          const SizedBox(height: 12),
          StreamBuilder(
            stream: riderPositionStream(),
            builder: (context, snapshot) {
              final position = snapshot.data;
              return LiveOrderMap(
                pickupLatitude: order.restaurantLatitude!,
                pickupLongitude: order.restaurantLongitude!,
                dropLatitude: order.customerLatitude!,
                dropLongitude: order.customerLongitude!,
                riderLatitude: position?.latitude,
                riderLongitude: position?.longitude,
                riderName: 'You',
              );
            },
          ),
          const SizedBox(height: 10),
          Text(
            order.status == DeliveryOrderStatus.pickedUp
                ? 'Navigate from your current location to the customer.'
                : 'Navigate to pickup first, then continue to the customer.',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Colors.black.withValues(alpha: .62),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusHeader extends StatelessWidget {
  const _StatusHeader({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context) {
    final (label, color, icon) = switch (order.status) {
      DeliveryOrderStatus.available => (
        'Available for pickup',
        Theme.of(context).colorScheme.primary,
        Icons.local_shipping_outlined,
      ),
      DeliveryOrderStatus.accepted => (
        'Accepted - go to pickup',
        Colors.blue,
        Icons.route,
      ),
      DeliveryOrderStatus.pickedUp => (
        'Picked up - deliver now',
        Colors.deepPurple,
        Icons.delivery_dining,
      ),
      DeliveryOrderStatus.delivered => (
        'Delivered',
        Colors.green,
        Icons.check_circle,
      ),
      DeliveryOrderStatus.cancelled => ('Cancelled', Colors.red, Icons.cancel),
    };

    return SectionCard(
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: color.withValues(alpha: .12),
            foregroundColor: color,
            child: Icon(icon),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 4),
                Text(
                  '${order.itemCount} items • ₹${order.earning.toStringAsFixed(0)} earning',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: Colors.black.withValues(alpha: .62),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StopCard extends StatelessWidget {
  const _StopCard({
    required this.title,
    required this.name,
    required this.address,
    required this.icon,
    this.phone,
    this.latitude,
    this.longitude,
  });

  final String title;
  final String name;
  final String address;
  final String? phone;
  final double? latitude;
  final double? longitude;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 20),
              const SizedBox(width: 8),
              Text(title, style: const TextStyle(fontWeight: FontWeight.w900)),
            ],
          ),
          const SizedBox(height: 12),
          Text(name, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(address.isEmpty ? 'Address unavailable' : address),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: latitude != null && longitude != null
                      ? () => _openMapsToCoordinates(latitude!, longitude!)
                      : address.isEmpty
                      ? null
                      : () => _openMaps(address),
                  icon: const Icon(Icons.navigation),
                  label: const Text('Navigate'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: phone == null || phone!.isEmpty
                      ? null
                      : () => _call(phone!),
                  icon: const Icon(Icons.call),
                  label: const Text('Call'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _OrderItems extends StatelessWidget {
  const _OrderItems({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Items', style: TextStyle(fontWeight: FontWeight.w900)),
          const SizedBox(height: 10),
          if (order.items.isEmpty)
            Text('${order.itemCount} item(s)')
          else
            ...order.items.map(
              (item) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    const Icon(Icons.circle, size: 7),
                    const SizedBox(width: 8),
                    Expanded(child: Text(item)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _PaymentCard extends StatelessWidget {
  const _PaymentCard({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context) {
    final isCod = order.codAmount > 0;
    return SectionCard(
      child: Row(
        children: [
          Icon(isCod ? Icons.payments : Icons.verified),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isCod ? 'Collect payment' : 'Payment already handled',
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 4),
                Text(
                  isCod
                      ? 'Collect ₹${order.codAmount.toStringAsFixed(0)} by cash or UPI from customer'
                      : order.paymentMethod,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _OrderActions extends ConsumerWidget {
  const _OrderActions({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(deliveryStateProvider.notifier);

    return switch (order.status) {
      DeliveryOrderStatus.available => Row(
        children: [
          Expanded(
            child: OutlinedButton(
              onPressed: () => _reject(context, controller, order.id),
              child: const Text('Reject'),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: FilledButton(
              onPressed: () => _run(context, () => controller.accept(order.id)),
              child: const Text('Accept order'),
            ),
          ),
        ],
      ),
      DeliveryOrderStatus.accepted => Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () =>
                  _run(context, () => controller.markReachedPickup(order.id)),
              icon: const Icon(Icons.store_mall_directory),
              label: const Text('Reached pickup'),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: FilledButton.icon(
              onPressed: () =>
                  _run(context, () => controller.markPickedUp(order.id)),
              icon: const Icon(Icons.shopping_bag),
              label: const Text('Picked up'),
            ),
          ),
        ],
      ),
      DeliveryOrderStatus.pickedUp => Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () =>
                  _run(context, () => controller.markAtDoorstep(order.id)),
              icon: const Icon(Icons.door_front_door),
              label: const Text('At doorstep'),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: FilledButton.icon(
              onPressed: () =>
                  _markDeliveredWithOtp(context, controller, order.id),
              icon: const Icon(Icons.check_circle),
              label: const Text('Delivered'),
            ),
          ),
        ],
      ),
      DeliveryOrderStatus.delivered => const FilledButton(
        onPressed: null,
        child: Text('Delivered'),
      ),
      DeliveryOrderStatus.cancelled => const FilledButton(
        onPressed: null,
        child: Text('Cancelled'),
      ),
    };
  }
}

Future<void> _reject(
  BuildContext context,
  DeliveryController controller,
  String orderId,
) async {
  final reason = await showModalBottomSheet<String>(
    context: context,
    showDragHandle: true,
    builder: (context) => const _RejectSheet(),
  );
  if (reason == null || reason.isEmpty) return;
  if (!context.mounted) return;
  await _run(context, () => controller.reject(orderId, reason));
}

class _RejectSheet extends StatelessWidget {
  const _RejectSheet();

  @override
  Widget build(BuildContext context) {
    final reasons = [
      'Too far from pickup',
      'Vehicle issue',
      'Shift ending',
      'Unable to accept now',
    ];
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Reject order',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 10),
            for (final reason in reasons)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: OutlinedButton(
                  onPressed: () => Navigator.of(context).pop(reason),
                  child: Text(reason),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

Future<void> _markDeliveredWithOtp(
  BuildContext context,
  DeliveryController controller,
  String orderId,
) async {
  final input = await showDialog<_DeliveryCompletionInput>(
    context: context,
    builder: (_) => const _DeliveryCompletionDialog(),
  );
  if (input == null || input.otp.length != 6) return;
  if (!context.mounted) return;
  await _run(
    context,
    () => controller.markDelivered(
      orderId,
      input.otp,
      paymentCollectionMethod: input.paymentMethod,
    ),
  );
}

class _DeliveryCompletionInput {
  const _DeliveryCompletionInput({
    required this.otp,
    required this.paymentMethod,
  });

  final String otp;
  final String paymentMethod;
}

class _DeliveryCompletionDialog extends StatefulWidget {
  const _DeliveryCompletionDialog();

  @override
  State<_DeliveryCompletionDialog> createState() =>
      _DeliveryCompletionDialogState();
}

class _DeliveryCompletionDialogState extends State<_DeliveryCompletionDialog> {
  final otpController = TextEditingController();
  String paymentMethod = 'CASH';

  @override
  void dispose() {
    otpController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Complete delivery'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: otpController,
            autofocus: true,
            maxLength: 6,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(
              labelText: '6 digit OTP from customer',
              counterText: '',
            ),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: paymentMethod,
            decoration: const InputDecoration(
              labelText: 'Payment collected via',
            ),
            items: const [
              DropdownMenuItem(value: 'CASH', child: Text('Cash')),
              DropdownMenuItem(value: 'UPI', child: Text('UPI')),
            ],
            onChanged: (value) {
              if (value == null) return;
              setState(() => paymentMethod = value);
            },
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(
            _DeliveryCompletionInput(
              otp: otpController.text.trim(),
              paymentMethod: paymentMethod,
            ),
          ),
          child: const Text('Verify'),
        ),
      ],
    );
  }
}

Future<void> _run(BuildContext context, Future<void> Function() action) async {
  try {
    await action();
    if (context.mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Order updated')));
    }
  } catch (error) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.toString().replaceFirst('Exception: ', ''))),
      );
    }
  }
}

Future<void> _call(String phone) async {
  final uri = Uri(scheme: 'tel', path: phone);
  await launchUrl(uri);
}

Future<void> _openMaps(String address) async {
  final uri = Uri.https('www.google.com', '/maps/search/', {
    'api': '1',
    'query': address,
  });
  await launchUrl(uri, mode: LaunchMode.externalApplication);
}

Future<void> _openMapsToCoordinates(double latitude, double longitude) async {
  final uri = Uri.https('www.google.com', '/maps/dir/', {
    'api': '1',
    'destination': '$latitude,$longitude',
    'travelmode': 'driving',
  });
  await launchUrl(uri, mode: LaunchMode.externalApplication);
}
