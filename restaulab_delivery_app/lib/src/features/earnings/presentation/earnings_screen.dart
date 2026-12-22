import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../shared/widgets/section_card.dart';
import '../../dashboard/data/delivery_repository.dart';

class EarningsScreen extends ConsumerWidget {
  const EarningsScreen({super.key});
  static const route = '/earnings';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final partner = ref.watch(deliveryStateProvider).partner;
    final withdrawAmount = partner.availableBalance >= 500
        ? 500.0
        : partner.availableBalance;
    final canWithdraw = withdrawAmount > 0;
    return Scaffold(
      appBar: AppBar(title: const Text('Earnings')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SectionCard(
            child: Column(
              children: [
                const Text('Available balance'),
                Text(
                  '₹${partner.availableBalance.toStringAsFixed(0)}',
                  style: Theme.of(context).textTheme.displaySmall?.copyWith(
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: !canWithdraw
                      ? null
                      : () async {
                          try {
                            await ref
                                .read(deliveryStateProvider.notifier)
                                .withdraw(withdrawAmount);
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Withdraw request submitted'),
                                ),
                              );
                            }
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
                  child: Text(
                    canWithdraw
                        ? 'Request ₹${withdrawAmount.toStringAsFixed(0)} withdraw'
                        : 'No balance to withdraw',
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
