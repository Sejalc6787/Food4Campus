import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/cart_providers.dart';

class AddCardScreen extends ConsumerStatefulWidget {
  const AddCardScreen({super.key});

  @override
  ConsumerState<AddCardScreen> createState() => _AddCardScreenState();
}

class _AddCardScreenState extends ConsumerState<AddCardScreen> {
  final _formKey = GlobalKey<FormState>();
  final _cardNumberController = TextEditingController();
  final _expiryController = TextEditingController();
  final _cvvController = TextEditingController();
  final _nameController = TextEditingController();

  bool _saveCard = true;
  bool _isLoading = false;
  String? _cardBrand;

  @override
  void dispose() {
    _cardNumberController.dispose();
    _expiryController.dispose();
    _cvvController.dispose();
    _nameController.dispose();
    super.dispose();
  }

  void _detectCardBrand(String number) {
    final cleaned = number.replaceAll(' ', '');
    String? brand;
    if (cleaned.startsWith('4')) {
      brand = 'Visa';
    } else if (cleaned.startsWith('5') || cleaned.startsWith('2')) {
      brand = 'Mastercard';
    } else if (cleaned.startsWith('3')) {
      brand = 'Amex';
    } else if (cleaned.startsWith('6')) {
      brand = 'Discover';
    }
    if (brand != _cardBrand) setState(() => _cardBrand = brand);
  }

  /// Luhn algorithm — validates card number checksum
  bool _luhnCheck(String number) {
    final digits = number.replaceAll(' ', '').split('').map(int.parse).toList();
    int sum = 0;
    bool alternate = false;
    for (int i = digits.length - 1; i >= 0; i--) {
      int n = digits[i];
      if (alternate) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alternate = !alternate;
    }
    return sum % 10 == 0;
  }

  Future<void> _addCard() async {
    if (!_formKey.currentState!.validate()) return;

    final cleaned = _cardNumberController.text.replaceAll(' ', '');
    if (!_luhnCheck(cleaned)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Invalid card number. Please check and try again.'),
        ),
      );
      return;
    }

    setState(() => _isLoading = true);
    await Future.delayed(const Duration(milliseconds: 400));

    if (mounted) {
      setState(() => _isLoading = false);
      ref
          .read(paymentMethodsNotifierProvider.notifier)
          .addCard(
            last4: cleaned.substring(cleaned.length - 4),
            brand: _cardBrand ?? 'Card',
            label:
                '${_cardBrand ?? 'Card'} ••••${cleaned.substring(cleaned.length - 4)}',
          );
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Card saved successfully')));
      context.pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Add Card')),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16.w),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Card preview
              Container(
                width: double.infinity,
                height: 200.h,
                padding: EdgeInsets.all(20.w),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      theme.colorScheme.primary,
                      theme.colorScheme.primary.withValues(alpha: 0.7),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(16.r),
                  boxShadow: [
                    BoxShadow(
                      color: theme.colorScheme.primary.withValues(alpha: 0.3),
                      blurRadius: 20,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Icon(
                          Icons.credit_card,
                          color: Colors.white.withValues(alpha: 0.8),
                          size: 32.w,
                        ),
                        if (_cardBrand != null)
                          Text(
                            _cardBrand!,
                            style: AppTextStyles.titleMedium(
                              color: Colors.white,
                            ),
                          ),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _cardNumberController.text.isEmpty
                              ? '•••• •••• •••• ••••'
                              : _cardNumberController.text,
                          style: AppTextStyles.headlineSmall(
                            color: Colors.white,
                          ),
                        ),
                        SizedBox(height: 8.h),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'CARD HOLDER',
                                  style: AppTextStyles.labelSmall(
                                    color: Colors.white.withValues(alpha: 0.7),
                                  ),
                                ),
                                Text(
                                  _nameController.text.isEmpty
                                      ? 'YOUR NAME'
                                      : _nameController.text.toUpperCase(),
                                  style: AppTextStyles.labelMedium(
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'EXPIRES',
                                  style: AppTextStyles.labelSmall(
                                    color: Colors.white.withValues(alpha: 0.7),
                                  ),
                                ),
                                Text(
                                  _expiryController.text.isEmpty
                                      ? 'MM/YY'
                                      : _expiryController.text,
                                  style: AppTextStyles.labelMedium(
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              SizedBox(height: 32.h),

              // Card number
              AppTextField(
                label: 'Card Number',
                hint: '0000 0000 0000 0000',
                controller: _cardNumberController,
                keyboardType: TextInputType.number,
                prefixIcon: Icon(Icons.credit_card, size: 20.w),
                maxLength: 19,
                onChanged: (value) {
                  _detectCardBrand(value);
                  setState(() {});
                },
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return 'Please enter card number';
                  }
                  final cleaned = value.replaceAll(' ', '');
                  if (cleaned.length < 13 || cleaned.length > 19) {
                    return 'Please enter a valid card number';
                  }
                  return null;
                },
              ),

              SizedBox(height: 16.h),

              Row(
                children: [
                  // Expiry
                  Expanded(
                    child: AppTextField(
                      label: 'Expiry Date',
                      hint: 'MM/YY',
                      controller: _expiryController,
                      keyboardType: TextInputType.number,
                      maxLength: 5,
                      onChanged: (value) {
                        if (value.length == 2 && !value.contains('/')) {
                          _expiryController.text = '$value/';
                          _expiryController
                              .selection = TextSelection.fromPosition(
                            TextPosition(offset: _expiryController.text.length),
                          );
                        }
                        setState(() {});
                      },
                      validator: (value) {
                        if (value == null || value.isEmpty) return 'Required';
                        final expiryRegex = RegExp(r'^\d{2}/\d{2}$');
                        if (!expiryRegex.hasMatch(value)) {
                          return 'Use MM/YY format';
                        }
                        final parts = value.split('/');
                        final month = int.tryParse(parts[0]) ?? 0;
                        final year = int.tryParse('20${parts[1]}') ?? 0;
                        final now = DateTime.now();
                        if (month < 1 || month > 12) return 'Invalid month';
                        if (year < now.year ||
                            (year == now.year && month < now.month)) {
                          return 'Card expired';
                        }
                        return null;
                      },
                    ),
                  ),
                  SizedBox(width: 16.w),
                  // CVV
                  Expanded(
                    child: AppTextField(
                      label: 'CVV',
                      hint: '•••',
                      controller: _cvvController,
                      keyboardType: TextInputType.number,
                      obscureText: true,
                      maxLength: 4,
                      suffixIcon: IconButton(
                        icon: Icon(Icons.info_outline, size: 20.w),
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text(
                                '3 or 4 digit code on back of card',
                              ),
                            ),
                          );
                        },
                      ),
                      validator: (value) {
                        if (value == null || value.isEmpty) return 'Required';
                        if (value.length < 3) return 'Invalid CVV';
                        return null;
                      },
                    ),
                  ),
                ],
              ),

              SizedBox(height: 16.h),

              // Cardholder name
              AppTextField(
                label: 'Cardholder Name',
                hint: 'Name on card',
                controller: _nameController,
                prefixIcon: Icon(Icons.person_outline, size: 20.w),
                onChanged: (value) => setState(() {}),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter name on card';
                  }
                  return null;
                },
              ),

              SizedBox(height: 24.h),

              SwitchListTile(
                title: Text(
                  'Save card for future payments',
                  style: AppTextStyles.bodyMedium(),
                ),
                subtitle: Text(
                  'Your card details are securely encrypted',
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
                value: _saveCard,
                onChanged: (value) => setState(() => _saveCard = value),
                contentPadding: EdgeInsets.zero,
              ),

              SizedBox(height: 32.h),

              Container(
                padding: EdgeInsets.all(12.w),
                decoration: BoxDecoration(
                  color: Colors.green.shade50,
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.security,
                      color: Colors.green.shade700,
                      size: 24.w,
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Text(
                        'Your payment info is stored securely. We never share your card details.',
                        style: AppTextStyles.bodySmall(
                          color: Colors.green.shade700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              SizedBox(height: 32.h),

              AppButton(
                text: 'Add Card',
                onPressed: _addCard,
                isLoading: _isLoading,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
