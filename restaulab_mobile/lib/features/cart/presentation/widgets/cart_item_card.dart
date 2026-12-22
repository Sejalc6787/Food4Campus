import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../providers/cart_providers.dart';

/// Redesigned Cart Item Card Widget — premium, compact layout
class CartItemCard extends StatelessWidget {
  final CartItem cartItem;
  final Function(int) onQuantityChanged;
  final VoidCallback onRemove;

  const CartItemCard({
    super.key,
    required this.cartItem,
    required this.onQuantityChanged,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final item = cartItem.item;
    final isDark = theme.brightness == Brightness.dark;
    final visibleAddons = cartItem.addons.where(_isVisibleAddon).toList();

    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1E1E1E) : Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(
          color: isDark
              ? Colors.white.withValues(alpha: 0.06)
              : Colors.grey.shade200,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.15 : 0.04),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ─── Item Image Placeholder ─────────────────────────────────
          Stack(
            children: [
              Container(
                width: 72.w,
                height: 72.w,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12.r),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: isDark
                        ? [const Color(0xFF2A2A2A), const Color(0xFF333333)]
                        : [Colors.grey.shade100, Colors.grey.shade200],
                  ),
                ),
                child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(12.r),
                        child: Image.network(
                          item.imageUrl!,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) =>
                              _imagePlaceholder(theme),
                        ),
                      )
                    : _imagePlaceholder(theme),
              ),
              // Veg/Non-veg badge
              Positioned(
                top: 4.w,
                left: 4.w,
                child: Container(
                  width: 18.w,
                  height: 18.w,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1A1A1A) : Colors.white,
                    borderRadius: BorderRadius.circular(4.r),
                    border: Border.all(
                      color: item.isVeg
                          ? const Color(0xFF22C55E)
                          : const Color(0xFFEF4444),
                      width: 1.5,
                    ),
                  ),
                  child: Center(
                    child: Container(
                      width: 8.w,
                      height: 8.w,
                      decoration: BoxDecoration(
                        color: item.isVeg
                            ? const Color(0xFF22C55E)
                            : const Color(0xFFEF4444),
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),

          SizedBox(width: 14.w),

          // ─── Item Details ───────────────────────────────────────────
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name,
                  style: AppTextStyles.titleSmall().copyWith(
                    fontWeight: FontWeight.w700,
                    height: 1.3,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),

                // Addons
                if (visibleAddons.isNotEmpty) ...[
                  SizedBox(height: 3.h),
                  Text(
                    visibleAddons.map((a) => a.name).join(', '),
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],

                // Special Instructions
                if (cartItem.specialInstructions?.isNotEmpty == true) ...[
                  SizedBox(height: 3.h),
                  Row(
                    children: [
                      Icon(
                        Icons.edit_note,
                        size: 14.w,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.4,
                        ),
                      ),
                      SizedBox(width: 4.w),
                      Expanded(
                        child: Text(
                          cartItem.specialInstructions!,
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.45,
                            ),
                          ).copyWith(fontStyle: FontStyle.italic),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],

                SizedBox(height: 10.h),

                // ─── Price + Quantity Row ────────────────────────────────
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '₹${cartItem.totalPrice.toInt()}',
                      style: AppTextStyles.titleSmall().copyWith(
                        fontWeight: FontWeight.w800,
                        color: theme.primaryColor,
                      ),
                    ),
                    // Pill-shaped quantity stepper
                    _QuantityStepper(
                      quantity: cartItem.quantity,
                      onChanged: onQuantityChanged,
                      primaryColor: theme.primaryColor,
                      isDark: isDark,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  bool _isVisibleAddon(dynamic addon) {
    final groupName = addon.groupName?.toString().toLowerCase() ?? '';
    final name = addon.name.toString().toLowerCase();
    return !groupName.contains('portion') &&
        !groupName.contains('size') &&
        !name.startsWith('portion size:');
  }

  Widget _imagePlaceholder(ThemeData theme) {
    return Center(
      child: Icon(
        Icons.restaurant,
        size: 28.w,
        color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
      ),
    );
  }
}

/// Pill-shaped quantity stepper widget
class _QuantityStepper extends StatelessWidget {
  final int quantity;
  final Function(int) onChanged;
  final Color primaryColor;
  final bool isDark;

  const _QuantityStepper({
    required this.quantity,
    required this.onChanged,
    required this.primaryColor,
    required this.isDark,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: primaryColor,
        borderRadius: BorderRadius.circular(24.r),
        boxShadow: [
          BoxShadow(
            color: primaryColor.withValues(alpha: 0.3),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _stepButton(
            icon: quantity == 1 ? Icons.delete_outline : Icons.remove,
            onTap: () => onChanged(quantity - 1),
          ),
          Container(
            constraints: BoxConstraints(minWidth: 28.w),
            alignment: Alignment.center,
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              transitionBuilder: (child, anim) =>
                  ScaleTransition(scale: anim, child: child),
              child: Text(
                '$quantity',
                key: ValueKey(quantity),
                style: TextStyle(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
            ),
          ),
          _stepButton(icon: Icons.add, onTap: () => onChanged(quantity + 1)),
        ],
      ),
    );
  }

  Widget _stepButton({required IconData icon, required VoidCallback onTap}) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24.r),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 7.h),
          child: Icon(icon, color: Colors.white, size: 18.w),
        ),
      ),
    );
  }
}
