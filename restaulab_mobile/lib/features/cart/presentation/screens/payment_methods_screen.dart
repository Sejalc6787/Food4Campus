import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../providers/cart_providers.dart';

/// Payment Methods Screen
class PaymentMethodsScreen extends ConsumerStatefulWidget {
  final bool isSelecting;
  final String? selectedId;
  final Function(PaymentMethod)? onSelect;

  const PaymentMethodsScreen({
    super.key,
    this.isSelecting = false,
    this.selectedId,
    this.onSelect,
  });

  @override
  ConsumerState<PaymentMethodsScreen> createState() =>
      _PaymentMethodsScreenState();
}

class _PaymentMethodsScreenState extends ConsumerState<PaymentMethodsScreen> {
  String? _selectedId;

  @override
  void initState() {
    super.initState();
    _selectedId = widget.selectedId;
  }

  void _selectMethod(PaymentMethod method) {
    if (widget.isSelecting) {
      widget.onSelect?.call(method);
      context.pop();
    } else {
      setState(() => _selectedId = method.id);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final methods = ref.watch(paymentMethodsProvider);
    final savedCards = methods.where((m) => m.type == 'card').toList();
    final upiMethods = methods.where((m) => m.type == 'upi').toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.isSelecting ? 'Select Payment' : 'Payment Methods'),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16.w),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildSectionTitle('Saved Cards'),
            SizedBox(height: 12.h),
            if (savedCards.isEmpty)
              _buildEmptyCard('No saved cards')
            else
              ...savedCards.map((card) => _buildCardTile(card)),
            _buildAddButton(
              'Add New Card',
              Icons.add_card,
              () => context.pushNamed(RouteNames.addCard),
            ),
            SizedBox(height: 24.h),
            _buildSectionTitle('UPI'),
            SizedBox(height: 12.h),
            if (upiMethods.isEmpty)
              _buildEmptyCard('No UPI IDs saved')
            else
              ...upiMethods.map((upi) => _buildUpiTile(upi)),
            _buildAddButton('Add New UPI ID', Icons.add, _showAddUpiDialog),
            SizedBox(height: 24.h),
            _buildSectionTitle('Other Options'),
            SizedBox(height: 12.h),
            _buildPaymentTile(
              id: 'cod',
              icon: Icons.money,
              iconColor: Colors.green,
              title: 'Cash on Delivery',
              subtitle: 'Pay when you receive your order',
            ),
            _buildPaymentTile(
              id: 'netbanking',
              icon: Icons.account_balance,
              iconColor: theme.colorScheme.primary,
              title: 'Net Banking',
              subtitle: 'All major banks supported',
            ),
            _buildPaymentTile(
              id: 'wallet',
              icon: Icons.account_balance_wallet,
              iconColor: Colors.purple,
              title: 'Wallets',
              subtitle: 'Paytm, PhonePe, Amazon Pay',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Text(title, style: AppTextStyles.titleMedium());
  }

  Widget _buildEmptyCard(String message) {
    final theme = Theme.of(context);
    return Container(
      padding: EdgeInsets.all(16.w),
      margin: EdgeInsets.only(bottom: 8.h),
      decoration: BoxDecoration(
        border: Border.all(color: theme.dividerColor),
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Center(
        child: Text(
          message,
          style: AppTextStyles.bodyMedium(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
          ),
        ),
      ),
    );
  }

  Widget _buildCardTile(PaymentMethod card) {
    final theme = Theme.of(context);
    final isSelected = _selectedId == card.id;

    return Container(
      margin: EdgeInsets.only(bottom: 8.h),
      child: InkWell(
        onTap: () => _selectMethod(card),
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            border: Border.all(
              color: isSelected
                  ? theme.colorScheme.primary
                  : theme.dividerColor,
              width: isSelected ? 2 : 1,
            ),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Row(
            children: [
              // Card Brand Icon
              Container(
                width: 48.w,
                height: 32.h,
                decoration: BoxDecoration(
                  color: Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(4.r),
                ),
                child: Center(
                  child: Text(
                    card.brand ?? 'Card',
                    style: AppTextStyles.labelSmall(),
                  ),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          '•••• •••• •••• ${card.last4 ?? '****'}',
                          style: AppTextStyles.bodyMedium(),
                        ),
                        if (card.isDefault) ...[
                          SizedBox(width: 8.w),
                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: 6.w,
                              vertical: 2.h,
                            ),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.primary.withValues(
                                alpha: 0.1,
                              ),
                              borderRadius: BorderRadius.circular(4.r),
                            ),
                            child: Text(
                              'Default',
                              style: AppTextStyles.labelSmall(
                                color: theme.colorScheme.primary,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    Text(
                      card.brand ?? 'Card',
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.5,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (widget.isSelecting)
                Icon(
                  isSelected
                      ? Icons.check_circle
                      : Icons.radio_button_unchecked,
                  color: isSelected
                      ? theme.colorScheme.primary
                      : theme.colorScheme.onSurface.withValues(alpha: 0.3),
                )
              else
                PopupMenuButton(
                  itemBuilder: (context) => [
                    PopupMenuItem(
                      value: 'default',
                      child: const Text('Set as Default'),
                    ),
                    PopupMenuItem(
                      value: 'delete',
                      child: Text(
                        'Remove',
                        style: TextStyle(color: theme.colorScheme.error),
                      ),
                    ),
                  ],
                  onSelected: (value) {
                    if (value == 'default') {
                      ref
                          .read(paymentMethodsNotifierProvider.notifier)
                          .setDefault(card.id);
                    } else if (value == 'delete') {
                      ref
                          .read(paymentMethodsNotifierProvider.notifier)
                          .remove(card.id);
                    }
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildUpiTile(PaymentMethod upi) {
    final theme = Theme.of(context);
    final isSelected = _selectedId == upi.id;

    return Container(
      margin: EdgeInsets.only(bottom: 8.h),
      child: InkWell(
        onTap: () => _selectMethod(upi),
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            border: Border.all(
              color: isSelected
                  ? theme.colorScheme.primary
                  : theme.dividerColor,
              width: isSelected ? 2 : 1,
            ),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Row(
            children: [
              Container(
                width: 40.w,
                height: 40.w,
                decoration: BoxDecoration(
                  color: theme.colorScheme.primary.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Icon(
                  Icons.account_balance_wallet,
                  color: theme.colorScheme.primary,
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(upi.label, style: AppTextStyles.bodyMedium()),
                    if (upi.upiId != null)
                      Text(
                        upi.upiId!,
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              if (widget.isSelecting)
                Icon(
                  isSelected
                      ? Icons.check_circle
                      : Icons.radio_button_unchecked,
                  color: isSelected
                      ? theme.colorScheme.primary
                      : theme.colorScheme.onSurface.withValues(alpha: 0.3),
                )
              else
                Icon(
                  Icons.chevron_right,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPaymentTile({
    required String id,
    required IconData icon,
    required Color iconColor,
    required String title,
    required String subtitle,
  }) {
    final theme = Theme.of(context);
    final isSelected = _selectedId == id;

    return Container(
      margin: EdgeInsets.only(bottom: 8.h),
      child: InkWell(
        onTap: () {
          if (widget.isSelecting) {
            final method = PaymentMethod(id: id, type: id, label: title);
            widget.onSelect?.call(method);
            context.pop();
          } else {
            setState(() => _selectedId = id);
          }
        },
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            border: Border.all(
              color: isSelected
                  ? theme.colorScheme.primary
                  : theme.dividerColor,
              width: isSelected ? 2 : 1,
            ),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Row(
            children: [
              Container(
                width: 40.w,
                height: 40.w,
                decoration: BoxDecoration(
                  color: iconColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Icon(icon, color: iconColor),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: AppTextStyles.bodyMedium()),
                    Text(
                      subtitle,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.5,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (widget.isSelecting)
                Icon(
                  isSelected
                      ? Icons.check_circle
                      : Icons.radio_button_unchecked,
                  color: isSelected
                      ? theme.colorScheme.primary
                      : theme.colorScheme.onSurface.withValues(alpha: 0.3),
                )
              else
                Icon(
                  Icons.chevron_right,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAddButton(String text, IconData icon, VoidCallback onTap) {
    final theme = Theme.of(context);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12.r),
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          border: Border.all(
            color: theme.colorScheme.primary,
            style: BorderStyle.solid,
          ),
          borderRadius: BorderRadius.circular(12.r),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: theme.colorScheme.primary, size: 20.w),
            SizedBox(width: 8.w),
            Text(
              text,
              style: AppTextStyles.labelLarge(color: theme.colorScheme.primary),
            ),
          ],
        ),
      ),
    );
  }

  void _showAddUpiDialog() {
    final controller = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Add UPI ID'),
        content: TextField(
          controller: controller,
          decoration: const InputDecoration(
            hintText: 'yourname@upi',
            labelText: 'UPI ID',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () async {
              final upiId = controller.text.trim();
              // Validate: localpart@provider — e.g. name@okaxis, 9999999999@paytm
              final upiRegex = RegExp(r'^[\w.\-+]+@[a-zA-Z]+$');
              if (!upiRegex.hasMatch(upiId)) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text(
                      'Invalid UPI ID. Use format: name@okaxis or 9999@paytm',
                    ),
                  ),
                );
                return;
              }
              Navigator.pop(context);
              ref.read(paymentMethodsNotifierProvider.notifier).addUpi(upiId);
              if (context.mounted) {
                ScaffoldMessenger.of(
                  context,
                ).showSnackBar(SnackBar(content: Text('$upiId saved')));
              }
            },
            child: const Text('Add'),
          ),
        ],
      ),
    );
  }
}
