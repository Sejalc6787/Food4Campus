import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/router/app_router.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../../../profile/presentation/providers/gold_membership_provider.dart';
import '../../data/repositories/cart_repository.dart';
import '../providers/cart_providers.dart';
import '../widgets/cart_item_card.dart';

/// Cart Screen — focused on item review & management
class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends ConsumerState<CartScreen> {
  bool _isSyncingCart = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _syncCartFromBackend();
    });
  }

  Future<void> _syncCartFromBackend() async {
    if (!mounted || !ref.read(authNotifierProvider).isAuthenticated) return;
    final cart = ref.read(cartProvider);
    if (cart.items.isEmpty) return;
    setState(() => _isSyncingCart = true);
    try {
      final gold = ref.read(goldMembershipProvider);
      final calculation = await ref
          .read(cartRepositoryProvider)
          .calculateCheckout(
            items: cart.items,
            couponCode: cart.couponCode,
            isGoldMember: gold.isActive,
            goldDiscountPercent: gold.benefits.extraDiscountPercent,
            goldMaxDiscount: gold.benefits.maxExtraDiscount,
            goldFreeDelivery: gold.benefits.freeDelivery,
          );
      ref.read(cartProvider.notifier).applyCheckoutCalculation(calculation);
    } catch (_) {
      // Keep cached cart visible if quote sync fails.
    }
    if (mounted) {
      setState(() => _isSyncingCart = false);
    }
  }

  String _formatRupees(num amount) {
    final value = amount.toDouble();
    if (value == value.roundToDouble()) {
      return '₹${value.toStringAsFixed(0)}';
    }
    return '₹${value.toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final cart = ref.watch(cartProvider);
    final goldMembership = ref.watch(goldMembershipProvider);
    final isDark = theme.brightness == Brightness.dark;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(cartProvider.notifier).syncGoldMembership(goldMembership);
    });

    final scaffoldBg = isDark
        ? const Color(0xFF0F0F0F)
        : const Color(0xFFF5F5F7);
    final cardBg = isDark ? const Color(0xFF1A1A1A) : Colors.white;
    final accentGreen = const Color(0xFF22C55E);

    // ── Empty cart ──────────────────────────────────────────────────────────
    if (cart.isEmpty) {
      return Scaffold(
        backgroundColor: scaffoldBg,
        appBar: AppBar(
          title: Text(
            'My Cart',
            style: AppTextStyles.titleLarge().copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          backgroundColor: cardBg,
          elevation: 0,
          surfaceTintColor: Colors.transparent,
        ),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 120.w,
                height: 120.w,
                decoration: BoxDecoration(
                  color: isDark
                      ? Colors.white.withValues(alpha: 0.04)
                      : Colors.grey.shade100,
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.shopping_cart_outlined,
                  size: 56.w,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
                ),
              ),
              SizedBox(height: 24.h),
              Text(
                'Your cart is empty',
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                'Add items from a restaurant to get started',
                style: AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
              SizedBox(height: 32.h),
              AppButton(
                text: 'Browse Restaurants',
                onPressed: () => context.goNamed(RouteNames.home),
                width: 220.w,
              ),
            ],
          ),
        ),
      );
    }

    // ── Cart with items ────────────────────────────────────────────────────
    final totalItems = cart.items.fold<int>(0, (s, i) => s + i.quantity);

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        title: Text(
          'My Cart',
          style: AppTextStyles.titleLarge().copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        backgroundColor: cardBg,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        actions: [
          TextButton.icon(
            onPressed: () => _showClearCartDialog(context),
            icon: Icon(
              Icons.delete_outline,
              size: 18.w,
              color: Colors.red.shade400,
            ),
            label: Text(
              'Clear',
              style: AppTextStyles.labelMedium(color: Colors.red.shade400),
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: cardBg,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.08),
              blurRadius: 20,
              offset: const Offset(0, -6),
            ),
          ],
        ),
        child: SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 14.h),
            child: Row(
              children: [
                // Item count + total
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '$totalItems ${totalItems == 1 ? 'item' : 'items'}',
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
                      SizedBox(height: 2.h),
                      Text(
                        _isSyncingCart ? 'Updating' : _formatRupees(cart.total),
                        style: AppTextStyles.titleLarge().copyWith(
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ],
                  ),
                ),

                // Checkout button
                ElevatedButton(
                  onPressed: () {
                    final authState = ref.read(authNotifierProvider);
                    if (!authState.isAuthenticated) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('You need to login to the app first'),
                        ),
                      );
                      context.goNamed(RouteNames.login);
                      return;
                    }
                    context.pushNamed(RouteNames.checkout);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: accentGreen,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    minimumSize: Size(0, 52.h),
                    padding: EdgeInsets.symmetric(horizontal: 28.w),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16.r),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Checkout',
                        style: AppTextStyles.titleMedium().copyWith(
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Icon(
                        Icons.arrow_forward_rounded,
                        size: 20.w,
                        color: Colors.white,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 8.h),
            sliver: SliverToBoxAdapter(
              child: _restaurantHeader(cart, theme, cardBg, isDark),
            ),
          ),

          // ── Cart items ──────────────────────────────────────────
          SliverPadding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            sliver: SliverList(
              delegate: SliverChildBuilderDelegate((context, index) {
                final item = cart.items[index];
                return Padding(
                  padding: EdgeInsets.only(bottom: 12.h),
                  child: Dismissible(
                    key: ValueKey(item.id),
                    direction: DismissDirection.endToStart,
                    background: Container(
                      alignment: Alignment.centerRight,
                      padding: EdgeInsets.only(right: 24.w),
                      decoration: BoxDecoration(
                        color: Colors.red.shade500,
                        borderRadius: BorderRadius.circular(16.r),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.delete_rounded,
                            color: Colors.white,
                            size: 28.w,
                          ),
                          SizedBox(height: 4.h),
                          Text(
                            'Remove',
                            style: AppTextStyles.labelSmall().copyWith(
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    confirmDismiss: (_) async {
                      return await _confirmRemoveItem(context, item.item.name);
                    },
                    onDismissed: (_) {
                      ref.read(cartProvider.notifier).removeItem(item.id);
                      _syncCartFromBackend();
                    },
                    child: CartItemCard(
                      cartItem: item,
                      onQuantityChanged: (qty) {
                        if (qty <= 0) {
                          ref.read(cartProvider.notifier).removeItem(item.id);
                          _syncCartFromBackend();
                        } else if (!_canSetQuantity(cart, item, qty)) {
                          _showStockLimitMessage(context, item);
                        } else {
                          ref
                              .read(cartProvider.notifier)
                              .updateQuantity(item.id, qty);
                          _syncCartFromBackend();
                        }
                      },
                      onRemove: () {
                        ref.read(cartProvider.notifier).removeItem(item.id);
                        _syncCartFromBackend();
                      },
                    ),
                  ),
                );
              }, childCount: cart.items.length),
            ),
          ),

          // ── Add more items CTA ──────────────────────────────────
          SliverPadding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            sliver: SliverToBoxAdapter(
              child: Container(
                margin: EdgeInsets.only(bottom: 16.h),
                child: Material(
                  color: isDark
                      ? theme.primaryColor.withValues(alpha: 0.08)
                      : theme.primaryColor.withValues(alpha: 0.05),
                  borderRadius: BorderRadius.circular(14.r),
                  child: InkWell(
                    onTap: () {
                      if (cart.restaurantId != null) {
                        context.pushNamed(
                          RouteNames.restaurant,
                          pathParameters: {'id': cart.restaurantId!},
                        );
                      }
                    },
                    borderRadius: BorderRadius.circular(14.r),
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        vertical: 14.h,
                        horizontal: 20.w,
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.add_circle_outline,
                            color: theme.primaryColor,
                            size: 20.w,
                          ),
                          SizedBox(width: 10.w),
                          Text(
                            'Add more items',
                            style: AppTextStyles.labelLarge(
                              color: theme.primaryColor,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),

          // ── Quick bill summary ──────────────────────────────────
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 24.h),
            sliver: SliverToBoxAdapter(
              child: Container(
                padding: EdgeInsets.all(16.w),
                decoration: BoxDecoration(
                  color: cardBg,
                  borderRadius: BorderRadius.circular(16.r),
                  border: Border.all(
                    color: isDark
                        ? Colors.white.withValues(alpha: 0.06)
                        : Colors.grey.shade200,
                  ),
                ),
                child: Column(
                  children: [
                    _summaryRow(
                      'Subtotal',
                      _formatRupees(cart.subtotal),
                      theme,
                    ),
                    if (cart.deliveryFee > 0)
                      _summaryRow(
                        'Delivery Fee',
                        _formatRupees(cart.deliveryFee),
                        theme,
                      ),
                    if (cart.packagingFee > 0)
                      _summaryRow(
                        'Packaging Fee',
                        _formatRupees(cart.packagingFee),
                        theme,
                      ),
                    if (cart.tax > 0)
                      _summaryRow(
                        'Taxes & Charges',
                        _formatRupees(cart.tax),
                        theme,
                      ),
                    if (cart.discount > 0)
                      _summaryRow(
                        'Coupon Discount',
                        '-${_formatRupees(cart.discount)}',
                        theme,
                        valueColor: accentGreen,
                      ),
                    if (cart.goldDiscount > 0)
                      _summaryRow(
                        'Food4Campus Gold Extra Discount',
                        '-${_formatRupees(cart.goldDiscount)}',
                        theme,
                        valueColor: accentGreen,
                      ),
                    if (cart.goldDeliveryFeeWaiver > 0)
                      _summaryRow(
                        'Food4Campus Gold Free Delivery',
                        '-${_formatRupees(cart.goldDeliveryFeeWaiver)}',
                        theme,
                        valueColor: accentGreen,
                      ),
                    SizedBox(height: 8.h),
                    Divider(
                      color: theme.dividerColor.withValues(alpha: 0.3),
                      height: 1,
                    ),
                    SizedBox(height: 8.h),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Estimated Total',
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.5,
                            ),
                          ),
                        ),
                        Text(
                          _isSyncingCart
                              ? 'Updating'
                              : _formatRupees(cart.total),
                          style: AppTextStyles.titleSmall().copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),

          // ── Swipe hint ──────────────────────────────────────────
          SliverPadding(
            padding: EdgeInsets.only(bottom: 16.h),
            sliver: SliverToBoxAdapter(
              child: Center(
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.swipe_left_rounded,
                      size: 16.w,
                      color: theme.colorScheme.onSurface.withValues(
                        alpha: 0.25,
                      ),
                    ),
                    SizedBox(width: 6.w),
                    Text(
                      'Swipe left on an item to remove',
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.25,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ─── Restaurant header ──────────────────────────────────────────────────────

  Widget _restaurantHeader(
    CartState cart,
    ThemeData theme,
    Color cardBg,
    bool isDark,
  ) {
    if (cart.restaurantName == null) return const SizedBox.shrink();

    return Container(
      margin: EdgeInsets.only(bottom: 16.h),
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: cardBg,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(
          color: isDark
              ? Colors.white.withValues(alpha: 0.06)
              : Colors.grey.shade200,
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(10.w),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  theme.primaryColor.withValues(alpha: 0.15),
                  theme.primaryColor.withValues(alpha: 0.05),
                ],
              ),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Icon(
              Icons.storefront_rounded,
              size: 22.w,
              color: theme.primaryColor,
            ),
          ),
          SizedBox(width: 14.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  cart.restaurantName!,
                  style: AppTextStyles.titleMedium().copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  '${cart.items.length} ${cart.items.length == 1 ? 'item' : 'items'} in cart',
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.45),
                  ),
                ),
              ],
            ),
          ),
          Icon(
            Icons.chevron_right_rounded,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
          ),
        ],
      ),
    );
  }

  // ─── Summary row ────────────────────────────────────────────────────────────

  Widget _summaryRow(
    String label,
    String value,
    ThemeData theme, {
    Color? valueColor,
  }) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 4.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: AppTextStyles.bodyMedium(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          Text(
            value,
            style: AppTextStyles.bodyMedium(
              color: valueColor ?? theme.colorScheme.onSurface,
            ).copyWith(fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  // ─── Dialogs ────────────────────────────────────────────────────────────────

  void _showClearCartDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Clear Cart?'),
        content: const Text('This will remove all items from your cart.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              ref.read(cartProvider.notifier).clearCart();
              Navigator.pop(ctx);
            },
            child: Text('Clear', style: TextStyle(color: Colors.red.shade600)),
          ),
        ],
      ),
    );
  }

  Future<bool> _confirmRemoveItem(BuildContext context, String itemName) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove Item?'),
        content: Text('Remove "$itemName" from your cart?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text('Remove', style: TextStyle(color: Colors.red.shade600)),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  bool _canSetQuantity(CartState cart, CartItem item, int requestedQuantity) {
    final stockLimit = item.item.remainingStock;
    if (stockLimit == null) return true;
    final otherQuantity = cart.items
        .where(
          (cartItem) =>
              cartItem.item.id == item.item.id && cartItem.id != item.id,
        )
        .fold<int>(0, (sum, cartItem) => sum + cartItem.quantity);
    return requestedQuantity <= stockLimit - otherQuantity;
  }

  void _showStockLimitMessage(BuildContext context, CartItem item) {
    final stockLimit = item.item.remainingStock ?? 0;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          backgroundColor: Colors.orange.shade700,
          content: Text(
            stockLimit <= 0
                ? '${item.item.name} is out of stock right now.'
                : 'Only $stockLimit plate${stockLimit == 1 ? '' : 's'} available for ${item.item.name}. You have reached the limit.',
          ),
        ),
      );
  }
}
