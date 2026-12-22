import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/dashboard/data/delivery_repository.dart';
import '../../features/dashboard/presentation/home_screen.dart';
import '../../features/earnings/presentation/earnings_screen.dart';
import '../../features/orders/domain/delivery_order.dart';
import '../../features/orders/presentation/order_detail_screen.dart';
import '../../features/orders/presentation/orders_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';

class DeliveryShell extends ConsumerStatefulWidget {
  const DeliveryShell({required this.child, super.key});

  final Widget child;

  @override
  ConsumerState<DeliveryShell> createState() => _DeliveryShellState();
}

class _DeliveryShellState extends ConsumerState<DeliveryShell> {
  final Set<String> _seenOfferOrderIds = <String>{};
  bool _isShowingOffer = false;

  @override
  Widget build(BuildContext context) {
    ref.listen<DeliveryState>(deliveryStateProvider, (_, next) {
      _showIncomingOfferIfNeeded(next);
    });

    final path = GoRouterState.of(context).uri.path;
    final tabs = [
      _Tab('Home', Icons.dashboard_rounded, HomeScreen.route),
      _Tab('Orders', Icons.local_shipping_rounded, OrdersScreen.route),
      _Tab(
        'Earnings',
        Icons.account_balance_wallet_rounded,
        EarningsScreen.route,
      ),
      _Tab('Profile', Icons.person_rounded, ProfileScreen.route),
    ];
    final matchedIndex = tabs.indexWhere(
      (tab) => path == tab.route || path.startsWith('${tab.route}/'),
    );
    final index = matchedIndex < 0 ? 0 : matchedIndex;
    return Scaffold(
      body: widget.child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (value) => context.go(tabs[value].route),
        destinations: [
          for (final tab in tabs)
            NavigationDestination(icon: Icon(tab.icon), label: tab.label),
        ],
      ),
    );
  }

  void _showIncomingOfferIfNeeded(DeliveryState state) {
    if (_isShowingOffer || !state.partner.isOnline) return;
    final offers = state.active
        .where((order) => order.status == DeliveryOrderStatus.accepted)
        .where((order) => !_seenOfferOrderIds.contains(order.id))
        .toList();
    if (offers.isEmpty) return;

    final order = offers.first;
    _seenOfferOrderIds.add(order.id);
    _isShowingOffer = true;
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) {
        _isShowingOffer = false;
        return;
      }
      final accepted = await showDialog<bool>(
        context: context,
        barrierDismissible: false,
        builder: (dialogContext) => _DeliveryOfferDialog(order: order),
      );
      if (!mounted) return;
      try {
        final controller = ref.read(deliveryStateProvider.notifier);
        if (accepted == true) {
          await controller.accept(order.id);
          if (mounted) context.go(OrderDetailScreen.route(order.id));
        } else {
          await controller.reject(order.id, 'Declined by delivery partner');
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('Order declined. Finding next delivery partner.'),
              ),
            );
          }
        }
      } catch (error) {
        if (mounted) {
          ScaffoldMessenger.of(
            context,
          ).showSnackBar(SnackBar(content: Text('$error')));
        }
      } finally {
        _isShowingOffer = false;
      }
    });
  }
}

class _Tab {
  const _Tab(this.label, this.icon, this.route);
  final String label;
  final IconData icon;
  final String route;
}

class _DeliveryOfferDialog extends StatelessWidget {
  const _DeliveryOfferDialog({required this.order});

  final DeliveryOrder order;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      title: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: .12),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.local_shipping_rounded,
              color: theme.colorScheme.primary,
            ),
          ),
          const SizedBox(width: 12),
          const Expanded(child: Text('New delivery request')),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            order.restaurantName,
            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
          ),
          const SizedBox(height: 10),
          _OfferLine(
            icon: Icons.storefront,
            text:
                'Pickup: ${order.restaurantAddress.isEmpty ? order.restaurantName : order.restaurantAddress}',
          ),
          const SizedBox(height: 8),
          _OfferLine(
            icon: Icons.person_pin_circle,
            text:
                'Drop: ${order.deliveryAddress.isEmpty ? 'Customer address' : order.deliveryAddress}',
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              Chip(label: Text('${order.itemCount} items')),
              Chip(label: Text('₹${order.earning.toStringAsFixed(0)} earning')),
              Chip(label: Text(order.paymentMethod)),
            ],
          ),
        ],
      ),
      actionsPadding: const EdgeInsets.fromLTRB(20, 0, 20, 18),
      actions: [
        OutlinedButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('Decline'),
        ),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(true),
          child: const Text('Accept'),
        ),
      ],
    );
  }
}

class _OfferLine extends StatelessWidget {
  const _OfferLine({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: Colors.black54),
        const SizedBox(width: 8),
        Expanded(child: Text(text)),
      ],
    );
  }
}
