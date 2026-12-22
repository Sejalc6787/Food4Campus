import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../shared/widgets/metric_card.dart';
import '../../../shared/widgets/app_state_panel.dart';
import '../../../shared/widgets/section_card.dart';
import '../../orders/presentation/order_detail_screen.dart';
import '../../orders/presentation/orders_screen.dart';
import '../data/delivery_repository.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});
  static const route = '/home';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(deliveryStateProvider);
    final partner = state.partner;
    return Scaffold(
      appBar: AppBar(title: Text('Hi, ${partner.name.split(' ').first}')),
      body: RefreshIndicator(
        onRefresh: () => ref.read(deliveryStateProvider.notifier).refresh(),
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SectionCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    partner.isOnline ? 'You are ONLINE' : 'You are OFFLINE',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 10),
                  if (state.error != null) ...[
                    Text(
                      state.error!,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 10),
                  ],
                  FilledButton.icon(
                    onPressed: state.isLoading
                        ? null
                        : () async {
                            try {
                              await ref
                                  .read(deliveryStateProvider.notifier)
                                  .setOnline(!partner.isOnline);
                            } catch (error) {
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      error.toString().replaceFirst('Exception: ', ''),
                                    ),
                                  ),
                                );
                              }
                            }
                          },
                    icon: Icon(
                      partner.isOnline ? Icons.pause_circle : Icons.play_circle,
                    ),
                    label: Text(
                      state.isLoading
                          ? 'Syncing...'
                          : (partner.isOnline ? 'Go offline' : 'Go online'),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            GridView.count(
              crossAxisCount: 3,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 10,
              childAspectRatio: .9,
              children: [
                MetricCard(
                  label: 'Earned',
                  value: '₹${partner.todayEarnings.toStringAsFixed(0)}',
                  icon: Icons.currency_rupee,
                ),
                MetricCard(
                  label: 'Deliveries',
                  value: '${partner.totalDeliveries}',
                  icon: Icons.shopping_bag,
                ),
                MetricCard(
                  label: 'Balance',
                  value: '₹${partner.availableBalance.toStringAsFixed(0)}',
                  icon: Icons.wallet,
                ),
              ],
            ),
            const SizedBox(height: 14),
            if (!partner.isOnline) ...[
              AppStatePanel(
                icon: Icons.power_settings_new_rounded,
                title: 'Offline state',
                message:
                    'Go online when you are ready. New delivery requests will appear here with accept and decline controls.',
                actionLabel: 'Go online',
                onAction: state.isLoading
                    ? null
                    : () async {
                        try {
                          await ref
                              .read(deliveryStateProvider.notifier)
                              .setOnline(true);
                        } catch (error) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  error.toString().replaceFirst('Exception: ', ''),
                                ),
                              ),
                            );
                          }
                        }
                      },
              ),
              const SizedBox(height: 14),
            ],
            if (state.error != null &&
                _isConnectionError(state.error!)) ...[
              AppStatePanel(
                icon: Icons.wifi_off_rounded,
                title: 'No internet connection',
                message:
                    'We could not reach Food4Campus servers. Check mobile data or Wi-Fi, then refresh.',
                actionLabel: 'Refresh',
                onAction: () =>
                    ref.read(deliveryStateProvider.notifier).refresh(),
              ),
              const SizedBox(height: 14),
            ],
            if (state.active.isNotEmpty) ...[
              SectionCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Active order',
                      style: TextStyle(fontWeight: FontWeight.w900),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '#${state.active.first.orderNumber} • ${state.active.first.restaurantName}',
                    ),
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      onPressed: () => context.go(
                        OrderDetailScreen.route(state.active.first.id),
                      ),
                      icon: const Icon(Icons.route),
                      label: const Text('Open workflow'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
            ],
            OutlinedButton.icon(
              onPressed: () => context.go(OrdersScreen.route),
              icon: const Icon(Icons.local_shipping),
              label: Text('Available orders (${state.available.length})'),
            ),
          ],
        ),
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
