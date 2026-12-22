import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/menu_item_model.dart';
import '../../../cart/presentation/providers/cart_providers.dart';

typedef ItemCustomizationSubmit =
    void Function({
      required int quantity,
      required List<Addon> addons,
      String? specialInstructions,
    });

/// Item Customization Bottom Sheet
/// Allows users to customize menu items with add-ons.
class ItemCustomizationSheet extends ConsumerStatefulWidget {
  final MenuItem item;
  final String restaurantId;
  final String restaurantName;
  final int initialQuantity;
  final List<Addon>? initialAddons;
  final String? initialSpecialInstructions;
  final ItemCustomizationSubmit? onSubmit;
  final String primaryActionLabel;
  final bool showBuyNowButton;

  const ItemCustomizationSheet({
    super.key,
    required this.item,
    required this.restaurantId,
    required this.restaurantName,
    this.initialQuantity = 1,
    this.initialAddons,
    this.initialSpecialInstructions,
    this.onSubmit,
    this.primaryActionLabel = 'Add to Cart',
    this.showBuyNowButton = true,
  });

  static Future<void> show(
    BuildContext context, {
    required MenuItem item,
    required String restaurantId,
    required String restaurantName,
    int initialQuantity = 1,
    List<Addon>? initialAddons,
    String? initialSpecialInstructions,
    ItemCustomizationSubmit? onSubmit,
    String primaryActionLabel = 'Add to Cart',
    bool showBuyNowButton = true,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => ItemCustomizationSheet(
        item: item,
        restaurantId: restaurantId,
        restaurantName: restaurantName,
        initialQuantity: initialQuantity,
        initialAddons: initialAddons,
        initialSpecialInstructions: initialSpecialInstructions,
        onSubmit: onSubmit,
        primaryActionLabel: primaryActionLabel,
        showBuyNowButton: showBuyNowButton,
      ),
    );
  }

  @override
  ConsumerState<ItemCustomizationSheet> createState() =>
      _ItemCustomizationSheetState();
}

class _ItemCustomizationSheetState
    extends ConsumerState<ItemCustomizationSheet> {
  late int _quantity;
  late Map<String, String> _selectedOptionByGroup;
  final Set<String> _selectedLegacyAddons = {};
  final _instructionsController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _quantity = widget.initialQuantity;
    _selectedOptionByGroup = widget.item.defaultSelectedOptions();

    if (widget.initialAddons != null) {
      for (final addon in widget.initialAddons!) {
        if (addon.groupId != null) {
          _selectedOptionByGroup[addon.groupId!] = addon.id;
        } else {
          _selectedLegacyAddons.add(addon.id);
        }
      }
    }
    _ensureSingleLegacyPortionSelection();

    if (widget.initialSpecialInstructions?.isNotEmpty == true) {
      _instructionsController.text = widget.initialSpecialInstructions!;
    }
  }

  @override
  void dispose() {
    _instructionsController.dispose();
    super.dispose();
  }

  double get _totalPrice {
    if (widget.item.appVisibleCustomizations.isNotEmpty) {
      return widget.item.resolveUnitPrice(_selectedOptionByGroup) * _quantity;
    }

    return _legacyUnitPrice * _quantity;
  }

  int? get _maxAvailableQuantity {
    final stockLimit = widget.item.remainingStock;
    if (stockLimit == null) return null;
    final quantityAlreadyInCart = ref
        .read(cartProvider)
        .items
        .where((cartItem) => cartItem.item.id == widget.item.id)
        .fold<int>(0, (sum, cartItem) => sum + cartItem.quantity);
    final maxQuantity =
        stockLimit - quantityAlreadyInCart + widget.initialQuantity;
    return maxQuantity < 0 ? 0 : maxQuantity;
  }

  void _incrementQuantity() {
    final maxQuantity = _maxAvailableQuantity;
    if (maxQuantity != null && _quantity >= maxQuantity) {
      _showStockLimitMessage(maxQuantity);
      return;
    }
    setState(() => _quantity++);
  }

  void _showStockLimitMessage(int maxQuantity) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: Colors.orange.shade700,
          content: Text(
            maxQuantity <= 0
                ? '${widget.item.name} is out of stock right now.'
                : 'Only $maxQuantity plate${maxQuantity == 1 ? '' : 's'} available for ${widget.item.name}.',
          ),
        ),
      );
  }

  double get _legacyUnitPrice {
    final selectedAddons = widget.item.addons
        .where(
          (addon) =>
              _selectedLegacyAddons.contains(addon.id) &&
              !_isLegacyPortionAddon(addon),
        )
        .toList();
    final addonTotal = selectedAddons.fold(
      0.0,
      (sum, addon) => sum + addon.price,
    );
    return widget.item.price + addonTotal;
  }

  String? get _normalizedInstructions {
    final trimmed = _instructionsController.text.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  List<Addon> get _selectedAddonsList {
    if (widget.item.appVisibleCustomizations.isNotEmpty) {
      return widget.item.selectedAddonsFrom(_selectedOptionByGroup);
    }

    return widget.item.addons
        .where(
          (addon) =>
              _selectedLegacyAddons.contains(addon.id) &&
              !_isLegacyPortionAddon(addon),
        )
        .toList();
  }

  bool _isLegacyPortionAddon(Addon addon) {
    final groupName = addon.groupName?.toLowerCase() ?? '';
    final name = addon.name.toLowerCase();
    return groupName.contains('portion') ||
        groupName.contains('size') ||
        name.startsWith('portion size:');
  }

  void _ensureSingleLegacyPortionSelection() {
    _selectedLegacyAddons.removeWhere(
      (id) => widget.item.addons.any(
        (addon) => addon.id == id && _isLegacyPortionAddon(addon),
      ),
    );
  }

  void _addToCart() {
    if (widget.onSubmit != null) {
      widget.onSubmit!(
        quantity: _quantity,
        addons: _selectedAddonsList,
        specialInstructions: _normalizedInstructions,
      );
      Navigator.pop(context);
      return;
    }

    ref
        .read(cartProvider.notifier)
        .addItem(
          item: widget.item,
          quantity: _quantity,
          addons: _selectedAddonsList,
          specialInstructions: _normalizedInstructions,
          restaurantId: widget.restaurantId,
          restaurantName: widget.restaurantName,
        );

    Navigator.pop(context);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('${widget.item.name} added to cart'),
        behavior: SnackBarBehavior.floating,
        action: SnackBarAction(
          label: 'View Cart',
          onPressed: () {
            // Navigate to cart
          },
        ),
      ),
    );
  }

  void _buyNow() {
    ref
        .read(cartProvider.notifier)
        .addItem(
          item: widget.item,
          quantity: _quantity,
          addons: _selectedAddonsList,
          specialInstructions: _normalizedInstructions,
          restaurantId: widget.restaurantId,
          restaurantName: widget.restaurantName,
        );

    Navigator.pop(context);
    context.goNamed(RouteNames.cart);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20.r)),
      ),
      child: Column(
        children: [
          // Handle
          Container(
            margin: EdgeInsets.only(top: 12.h),
            width: 40.w,
            height: 4.h,
            decoration: BoxDecoration(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(2.r),
            ),
          ),

          // Content
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Item Image
                  if (widget.item.imageUrl != null)
                    Container(
                      height: 200.h,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade200,
                        image: DecorationImage(
                          image: NetworkImage(widget.item.imageUrl!),
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),

                  Padding(
                    padding: EdgeInsets.all(16.w),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Item Info
                        Row(
                          children: [
                            // Veg/Non-veg indicator
                            Container(
                              padding: EdgeInsets.all(2.w),
                              decoration: BoxDecoration(
                                border: Border.all(
                                  color: widget.item.isVeg
                                      ? Colors.green
                                      : Colors.red,
                                  width: 2,
                                ),
                              ),
                              child: Icon(
                                Icons.circle,
                                size: 10.w,
                                color: widget.item.isVeg
                                    ? Colors.green
                                    : Colors.red,
                              ),
                            ),
                            SizedBox(width: 8.w),
                            if (widget.item.isBestseller)
                              Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 8.w,
                                  vertical: 2.h,
                                ),
                                decoration: BoxDecoration(
                                  color: Colors.amber.shade100,
                                  borderRadius: BorderRadius.circular(4.r),
                                ),
                                child: Text(
                                  'Bestseller',
                                  style: AppTextStyles.labelSmall(
                                    color: Colors.amber.shade800,
                                  ),
                                ),
                              ),
                          ],
                        ),

                        SizedBox(height: 12.h),

                        Text(
                          widget.item.name,
                          style: AppTextStyles.headlineSmall(),
                        ),

                        SizedBox(height: 4.h),

                        Text(
                          '₹${(_totalPrice / _quantity).toStringAsFixed(0)}',
                          style: AppTextStyles.titleLarge(
                            color: theme.colorScheme.primary,
                          ),
                        ),

                        if (widget.item.description != null) ...[
                          SizedBox(height: 8.h),
                          Text(
                            widget.item.description!,
                            style: AppTextStyles.bodyMedium(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.7,
                              ),
                            ),
                          ),
                        ],

                        SizedBox(height: 24.h),
                        Divider(),
                        SizedBox(height: 16.h),

                        if (widget.item.appVisibleCustomizations.isNotEmpty)
                          ...widget.item.appVisibleCustomizations.map((group) {
                            return Padding(
                              padding: EdgeInsets.only(bottom: 24.h),
                              child: _buildCustomizationGroup(group),
                            );
                          })
                        else if (widget.item.addons
                            .where((addon) => !_isLegacyPortionAddon(addon))
                            .isNotEmpty) ...[
                          SizedBox(height: 24.h),
                          _buildSection(
                            title: 'Add-ons',
                            isRequired: false,
                            child: Column(
                              children: widget.item.addons
                                  .where(
                                    (addon) => !_isLegacyPortionAddon(addon),
                                  )
                                  .map((addon) {
                                    final isSelected = _selectedLegacyAddons
                                        .contains(addon.id);
                                    final priceLabel =
                                        '+₹${addon.price.toStringAsFixed(0)}';

                                    return CheckboxListTile(
                                      title: Text(addon.name),
                                      subtitle: Text(priceLabel),
                                      value: isSelected,
                                      onChanged: (value) {
                                        setState(() {
                                          if (value == true) {
                                            _selectedLegacyAddons.add(addon.id);
                                          } else {
                                            _selectedLegacyAddons.remove(
                                              addon.id,
                                            );
                                          }
                                        });
                                      },
                                      contentPadding: EdgeInsets.zero,
                                      dense: true,
                                    );
                                  })
                                  .toList(),
                            ),
                          ),
                        ],

                        // Special Instructions
                        SizedBox(height: 24.h),
                        _buildSection(
                          title: 'Special Instructions',
                          isRequired: false,
                          child: TextField(
                            controller: _instructionsController,
                            maxLines: 3,
                            decoration: InputDecoration(
                              hintText: 'E.g., no onions, extra sauce...',
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8.r),
                              ),
                            ),
                          ),
                        ),

                        SizedBox(height: 100.h),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Bottom Bar
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.1),
                  blurRadius: 8,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: SafeArea(
              child: Row(
                children: [
                  // Quantity Selector
                  Container(
                    decoration: BoxDecoration(
                      border: Border.all(color: theme.dividerColor),
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Row(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.remove),
                          onPressed: _quantity > 1
                              ? () => setState(() => _quantity--)
                              : null,
                          iconSize: 20.w,
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 12.w),
                          child: Text(
                            _quantity.toString(),
                            style: AppTextStyles.titleMedium(),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.add),
                          onPressed: _incrementQuantity,
                          iconSize: 20.w,
                        ),
                      ],
                    ),
                  ),

                  SizedBox(width: 16.w),

                  Expanded(
                    child: OutlinedButton(
                      onPressed: _addToCart,
                      style: OutlinedButton.styleFrom(
                        minimumSize: Size(double.infinity, 52.h),
                        side: BorderSide(color: theme.primaryColor),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                      ),
                      child: Text(
                        '${widget.primaryActionLabel} • ₹${_totalPrice.toStringAsFixed(0)}',
                        style: AppTextStyles.labelLarge(
                          color: theme.primaryColor,
                        ).copyWith(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),

                  if (widget.showBuyNowButton) ...[
                    SizedBox(width: 12.w),

                    Expanded(
                      child: ElevatedButton(
                        onPressed: _buyNow,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: theme.primaryColor,
                          minimumSize: Size(double.infinity, 52.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                        ),
                        child: Text(
                          'Buy Now • ₹${_totalPrice.toStringAsFixed(0)}',
                          style: AppTextStyles.labelLarge(
                            color: Colors.white,
                          ).copyWith(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSection({
    required String title,
    required bool isRequired,
    required Widget child,
  }) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(title, style: AppTextStyles.labelLarge()),
            if (isRequired) ...[
              SizedBox(width: 4.w),
              Text(
                '*',
                style: AppTextStyles.labelLarge(color: theme.colorScheme.error),
              ),
            ] else ...[
              SizedBox(width: 4.w),
              Text(
                '(Optional)',
                style: AppTextStyles.bodySmall(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              ),
            ],
          ],
        ),
        SizedBox(height: 8.h),
        child,
      ],
    );
  }

  Widget _buildCustomizationGroup(MenuCustomization group) {
    final theme = Theme.of(context);

    return _buildSection(
      title: group.name,
      isRequired: group.isRequired,
      child: RadioGroup<String>(
        groupValue: _selectedOptionByGroup[group.id],
        onChanged: (value) {
          if (value == null) return;
          setState(() => _selectedOptionByGroup[group.id] = value);
        },
        child: Column(
          children: group.options.map((option) {
            final priceText = widget.item.optionPriceLabel(group, option);

            return RadioListTile<String>(
              value: option.id,
              contentPadding: EdgeInsets.zero,
              dense: true,
              title: Text(
                option.name,
                style: AppTextStyles.bodyMedium().copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              subtitle: priceText.isEmpty
                  ? null
                  : Text(
                      priceText,
                      style: AppTextStyles.bodySmall(
                        color: group.isPortionStyle
                            ? theme.colorScheme.primary
                            : theme.colorScheme.onSurface.withValues(
                                alpha: 0.65,
                              ),
                      ).copyWith(fontWeight: FontWeight.w600),
                    ),
            );
          }).toList(),
        ),
      ),
    );
  }
}
