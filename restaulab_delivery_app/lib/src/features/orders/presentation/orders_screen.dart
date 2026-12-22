import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../shared/widgets/app_state_panel.dart';
import '../../dashboard/data/delivery_repository.dart';
import '../domain/delivery_order.dart';
import 'order_detail_screen.dart';

class OrdersScreen extends ConsumerWidget {
  const OrdersScreen({super.key});
  static const route = '/orders';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(deliveryStateProvider);
    final orders = [...state.active, ...state.available, ...state.history];
    if (state.error != null && _isConnectionError(state.error!)) {
      return Scaffold(
        appBar: AppBar(title: const Text('Orders')),
        body: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            AppStatePanel(
              icon: Icons.wifi_off_rounded,
              title: 'No internet connection',
              message:
                  'Orders could not refresh. Check mobile data or Wi-Fi, then try again.',
              actionLabel: 'Refresh orders',
              onAction: () => ref.read(deliveryStateProvider.notifier).refresh(),
            ),
          ],
        ),
      );
    }
    if (orders.isEmpty) {
      final partner = state.partner;
      return Scaffold(
        appBar: AppBar(title: const Text('Orders')),
        body: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            AppStatePanel(
              icon: partner.isOnline
                  ? Icons.search_off_rounded
                  : Icons.power_settings_new_rounded,
              title: partner.isOnline
                  ? 'Service not available right now'
                  : 'Offline state',
              message: partner.isOnline
                  ? 'No delivery request is available for your area yet. Stay online, new orders will appear automatically.'
                  : 'You are offline. Go online to receive delivery requests.',
              actionLabel: partner.isOnline ? 'Refresh' : 'Go online',
              onAction: partner.isOnline
                  ? () => ref.read(deliveryStateProvider.notifier).refresh()
                  : () => ref
                        .read(deliveryStateProvider.notifier)
                        .setOnline(true),
            ),
          ],
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: const Text('Orders')),
      body: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: orders.length + (state.error == null ? 0 : 1),
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          if (state.error != null && index == 0) {
            return Text(
              state.error!,
              style: TextStyle(
                color: Theme.of(context).colorScheme.error,
                fontWeight: FontWeight.w700,
              ),
            );
          }
          final orderIndex = state.error == null ? index : index - 1;
          final order = orders[orderIndex];
          return InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: () => context.go(OrderDetailScreen.route(order.id)),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '#${order.orderNumber} • ${order.restaurantName}',
                            style: const TextStyle(fontWeight: FontWeight.w900),
                          ),
                        ),
                        _StatusChip(status: order.status),
                      ],
                    ),
                    const SizedBox(height: 8),
                    _ContactLine(
                      icon: Icons.storefront,
                      label: 'Restaurant',
                      name: order.restaurantName,
                      phone: order.restaurantPhone,
                    ),
                    const SizedBox(height: 4),
                    _ContactLine(
                      icon: Icons.person_pin_circle,
                      label: 'Customer',
                      name: order.customerName,
                      phone: order.customerPhone,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Pickup: ${order.restaurantAddress.isEmpty ? order.restaurantName : order.restaurantAddress}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Drop: ${order.deliveryAddress.isEmpty ? 'Address unavailable' : order.deliveryAddress}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${order.itemCount} items • ${order.paymentMethod} • ₹${order.earning.toStringAsFixed(0)} earning',
                    ),
                    const SizedBox(height: 10),
                    _Action(order: order),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  bool _isConnectionError(String error) {
    final lower = error.toLowerCase();
    return lower.contains('connect') ||
        lower.contains('timeout') ||
        lower.contains('server');
  }
}

class _ContactLine extends StatelessWidget {
  const _ContactLine({
    required this.icon,
    required this.label,
    required this.name,
    this.phone,
  });

  final IconData icon;
  final String label;
  final String name;
  final String? phone;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Row(
      children: [
        Icon(icon, size: 16, color: Colors.black54),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            '$label: $name${phone == null || phone!.isEmpty ? '' : ' • $phone'}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.status});

  final DeliveryOrderStatus status;

  @override
  Widget build(BuildContext context) {
    final label = switch (status) {
      DeliveryOrderStatus.available => 'Available',
      DeliveryOrderStatus.accepted => 'Accepted',
      DeliveryOrderStatus.pickedUp => 'Picked up',
      DeliveryOrderStatus.delivered => 'Delivered',
      DeliveryOrderStatus.cancelled => 'Cancelled',
    };
    final color = switch (status) {
      DeliveryOrderStatus.available => Theme.of(context).colorScheme.primary,
      DeliveryOrderStatus.accepted => Colors.blue,
      DeliveryOrderStatus.pickedUp => Colors.deepPurple,
      DeliveryOrderStatus.delivered => Colors.green,
      DeliveryOrderStatus.cancelled => Colors.red,
    };
    return DecoratedBox(
      decoration: BoxDecoration(
        color: color.withValues(alpha: .1),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        child: Text(
          label,
          style: TextStyle(
            color: color,
            fontSize: 12,
            fontWeight: FontWeight.w900,
          ),
        ),
      ),
    );
  }
}

class _Action extends ConsumerWidget {
  const _Action({required this.order});
  final DeliveryOrder order;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(deliveryStateProvider.notifier);
    return switch (order.status) {
      DeliveryOrderStatus.available => FilledButton(
        onPressed: () => _run(
          context,
          () => controller.accept(order.id),
          afterSuccess: () => context.go(OrderDetailScreen.route(order.id)),
        ),
        child: const Text('Accept'),
      ),
      DeliveryOrderStatus.accepted => FilledButton(
        onPressed: () => _run(context, () => controller.markPickedUp(order.id)),
        child: const Text('Picked up'),
      ),
      DeliveryOrderStatus.pickedUp => FilledButton(
        onPressed: () => _markDeliveredWithOtp(context, controller, order.id),
        child: const Text('Delivered'),
      ),
      DeliveryOrderStatus.delivered => const Text(
        'Delivered',
        style: TextStyle(color: Colors.green, fontWeight: FontWeight.w900),
      ),
      DeliveryOrderStatus.cancelled => const Text(
        'Cancelled',
        style: TextStyle(color: Colors.red, fontWeight: FontWeight.w900),
      ),
    };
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

  Future<void> _run(
    BuildContext context,
    Future<void> Function() action, {
    VoidCallback? afterSuccess,
  }) async {
    try {
      await action();
      if (context.mounted) afterSuccess?.call();
    } catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error.toString().replaceFirst('Exception: ', ''))),
        );
      }
    }
  }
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
