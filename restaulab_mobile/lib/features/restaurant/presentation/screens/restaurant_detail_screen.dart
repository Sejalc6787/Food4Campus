import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../cart/presentation/utils/add_menu_item_directly.dart';
import '../providers/restaurant_providers.dart';
import '../../../../features/home/presentation/widgets/customer_reviews_sheet.dart';

/// Restaurant Detail Screen
class RestaurantDetailScreen extends ConsumerWidget {
  final String restaurantId;
  static const _pageBg = Color(0xFFF8F7F5);
  static const _chipBg = Colors.white;
  static const _green = Color(0xFF119651);
  static const _text = Color(0xFF171717);
  static const _muted = Color(0xFF77736E);

  const RestaurantDetailScreen({super.key, required this.restaurantId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final restaurantAsync = ref.watch(restaurantDetailProvider(restaurantId));

    return Scaffold(
      backgroundColor: _pageBg,
      body: restaurantAsync.when(
        data: (restaurant) {
          if (restaurant == null) {
            return const Center(child: Text('Restaurant not found'));
          }

          return Column(
            children: [
              // Custom App Bar
              Container(
                color: _pageBg,
                padding: EdgeInsets.only(
                  top: MediaQuery.of(context).padding.top,
                  bottom: 10.h,
                ),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_rounded, color: _text),
                      onPressed: () => context.pop(),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Text(
                            restaurant.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTextStyles.titleMedium(
                              color: _text,
                            ).copyWith(fontWeight: FontWeight.w900),
                          ),
                          SizedBox(height: 2.h),
                          GestureDetector(
                            onTap: () {
                              CustomerReviewsSheet.show(
                                context,
                                restaurantId: restaurant.id,
                                restaurantName: restaurant.name,
                                averageRating: restaurant.rating,
                                reviewCount: restaurant.reviewCount,
                              );
                            },
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  '${restaurant.cuisine} • ',
                                  style: AppTextStyles.bodySmall(color: _muted),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                Container(
                                  padding: EdgeInsets.symmetric(
                                    horizontal: 6.w,
                                    vertical: 2.h,
                                  ),
                                  decoration: BoxDecoration(
                                    color: _green.withValues(alpha: 0.18),
                                    borderRadius: BorderRadius.circular(4.r),
                                  ),
                                  child: Row(
                                    children: [
                                      Text(
                                        restaurant.rating.toStringAsFixed(1),
                                        style: AppTextStyles.labelSmall(
                                          color: Colors.green.shade300,
                                        ).copyWith(fontWeight: FontWeight.bold),
                                      ),
                                      SizedBox(width: 2.w),
                                      Icon(
                                        Icons.star,
                                        color: Colors.green.shade300,
                                        size: 10.sp,
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.search_rounded, color: _text),
                      onPressed: () => context.pushNamed(
                        RouteNames.restaurantSearch,
                        pathParameters: {'id': restaurantId},
                      ),
                    ),
                  ],
                ),
              ),

              if (!restaurant.isOpen)
                Container(
                  width: double.infinity,
                  color: const Color(0xFFFDECEC),
                  padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
                  child: Row(
                    children: [
                      Icon(
                        Icons.access_time_filled_rounded,
                        size: 16.sp,
                        color: const Color(0xFFB42318),
                      ),
                      SizedBox(width: 8.w),
                      Expanded(
                        child: Text(
                          restaurant.openingTime != null
                              ? 'Closed now · Opens at ${restaurant.openingTime}'
                              : 'Closed now',
                          style: AppTextStyles.bodySmall(
                            color: const Color(0xFFB42318),
                          ).copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ),

              // Filters Row
              Container(
                color: _pageBg,
                padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 14.h),
                child: Consumer(
                  builder: (context, ref, _) {
                    final vegOn = ref.watch(menuVegFilterProvider(restaurantId));
                    final nonVegOn = ref.watch(
                      menuNonVegFilterProvider(restaurantId),
                    );
                    final bestsellerOn = ref.watch(
                      menuBestsellerFilterProvider(restaurantId),
                    );

                    return SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          _buildToggleFilterChip(
                            context,
                            ref,
                            'Filters',
                            false,
                            () {},
                            icon: Icons.tune_rounded,
                          ),
                          SizedBox(width: 8.w),
                          _buildToggleFilterChip(
                            context,
                            ref,
                            'Highly reordered',
                            bestsellerOn,
                            () {
                              ref
                                      .read(
                                        menuBestsellerFilterProvider(
                                          restaurantId,
                                        ).notifier,
                                      )
                                      .state =
                                  !bestsellerOn;
                            },
                            icon: Icons.replay_circle_filled_rounded,
                          ),
                          SizedBox(width: 8.w),
                          _buildToggleFilterChip(
                            context,
                            ref,
                            'Veg',
                            vegOn,
                            () {
                              final newVal = !vegOn;
                              ref
                                      .read(
                                        menuVegFilterProvider(
                                          restaurantId,
                                        ).notifier,
                                      )
                                      .state =
                                  newVal;
                              if (newVal) {
                                ref
                                        .read(
                                          menuNonVegFilterProvider(
                                            restaurantId,
                                          ).notifier,
                                        )
                                        .state =
                                    false;
                              }
                            },
                          ),
                          SizedBox(width: 8.w),
                          _buildToggleFilterChip(
                            context,
                            ref,
                            'Non-Veg',
                            nonVegOn,
                            () {
                              final newVal = !nonVegOn;
                              ref
                                      .read(
                                        menuNonVegFilterProvider(
                                          restaurantId,
                                        ).notifier,
                                      )
                                      .state =
                                  newVal;
                              if (newVal) {
                                ref
                                        .read(
                                          menuVegFilterProvider(
                                            restaurantId,
                                          ).notifier,
                                        )
                                        .state =
                                    false;
                              }
                            },
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
              Divider(height: 1, color: const Color(0xFFE5E7EB)),

              // Menu area
              Expanded(
                child: Consumer(
                  builder: (context, ref, _) {
                    final filteredAsync = ref.watch(
                      filteredMenuItemsProvider(restaurantId),
                    );
                    return filteredAsync.when(
                      data: (items) {
                        if (items.isEmpty) {
                          return Center(
                            child: Padding(
                              padding: EdgeInsets.all(32.w),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    Icons.no_food_rounded,
                                    size: 48.sp,
                                    color: _muted,
                                  ),
                                  SizedBox(height: 12.h),
                                  Text(
                                    'No items found',
                                    style: AppTextStyles.titleMedium(
                                      color: _text,
                                    ),
                                  ),
                                  SizedBox(height: 4.h),
                                  Text(
                                    'Try changing your filters',
                                    style: AppTextStyles.bodySmall(
                                      color: _muted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }
                        return ListView.separated(
                          physics: const BouncingScrollPhysics(),
                          padding: EdgeInsets.fromLTRB(16.w, 22.h, 16.w, 110.h),
                          itemCount: items.length + 1,
                          separatorBuilder: (_, index) => index == 0
                              ? SizedBox(height: 18.h)
                              : Divider(
                                  height: 34.h,
                                  color: const Color(0xFFE5E7EB),
                                ),
                          itemBuilder: (context, index) {
                            if (index == 0) {
                              return Text(
                                'Recommended for you',
                                style: AppTextStyles.titleLarge(
                                  color: _text,
                                ).copyWith(fontWeight: FontWeight.w900),
                              );
                            }
                            final item = items[index - 1];
                            return _ZomatoMenuItemTile(
                              item: item,
                              onAdd: () {
                                if (!restaurant.isOpen) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        restaurant.openingTime != null
                                            ? '${restaurant.name} is closed now. Opens at ${restaurant.openingTime}.'
                                            : '${restaurant.name} is closed now.',
                                      ),
                                    ),
                                  );
                                  return;
                                }
                                addMenuItemDirectlyToCart(
                                  context: context,
                                  ref: ref,
                                  item: item,
                                  restaurantId: restaurant.id,
                                  restaurantName: restaurant.name,
                                );
                              },
                            );
                          },
                        );
                      },
                      loading: () => const Center(
                        child: CircularProgressIndicator(color: _green),
                      ),
                      error: (_, __) => const Center(
                        child: Text(
                          'Failed to load menu',
                          style: TextStyle(color: _text),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          );
        },
        loading: () =>
            Center(child: CircularProgressIndicator(color: theme.primaryColor)),
        error: (_, __) =>
            const Center(child: Text('Failed to load restaurant')),
      ),
      // Floating Cart Button
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: Consumer(
        builder: (context, ref, _) {
          final cartItems = ref.watch(cartItemCountProvider);
          if (cartItems == 0) return const SizedBox();

          final cartState = ref.watch(cartProvider);

          return Container(
            margin: EdgeInsets.symmetric(horizontal: 16.w),
            child: ElevatedButton(
              onPressed: () => context.goNamed(RouteNames.cart),
              style: ElevatedButton.styleFrom(
                backgroundColor: _green,
                foregroundColor: Colors.white,
                minimumSize: Size(double.infinity, 56.h),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(100.r), // pill shaped
                ),
                elevation: 6,
                shadowColor: _green.withValues(alpha: 0.5),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '$cartItems ITEM${cartItems > 1 ? 'S' : ''} ADDED',
                        style:
                            AppTextStyles.labelSmall(
                              color: Colors.white.withValues(alpha: 0.9),
                            ).copyWith(
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.5,
                            ),
                      ),
                      Row(
                        children: [
                          Text(
                            '₹${cartState.total.toInt()}',
                            style: AppTextStyles.titleMedium().copyWith(
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                          SizedBox(width: 6.w),
                          Text(
                            '₹${(cartState.total * 1.2).toInt()}',
                            style: AppTextStyles.labelMedium(
                              color: Colors.white.withValues(alpha: 0.6),
                            ).copyWith(decoration: TextDecoration.lineThrough),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      Text(
                        'VIEW CART',
                        style: AppTextStyles.titleMedium().copyWith(
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 8.w),
                      Icon(
                        Icons.shopping_cart,
                        size: 20.sp,
                        color: Colors.white,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildToggleFilterChip(
    BuildContext context,
    WidgetRef ref,
    String label,
    bool isActive,
    VoidCallback onTap, {
    IconData? icon,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: EdgeInsets.symmetric(horizontal: 13.w, vertical: 10.h),
        decoration: BoxDecoration(
          color: isActive ? _green : _chipBg,
          borderRadius: BorderRadius.circular(10.r),
          border: Border.all(
            color: isActive ? _green : const Color(0xFFE5E7EB),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, color: isActive ? Colors.white : _text, size: 17.sp),
              SizedBox(width: 6.w),
            ],
            Text(
              label,
              style: AppTextStyles.labelMedium(
                color: isActive ? Colors.white : _text,
              ).copyWith(fontWeight: FontWeight.w900),
            ),
          ],
        ),
      ),
    );
  }
}

class _ZomatoMenuItemTile extends StatelessWidget {
  const _ZomatoMenuItemTile({required this.item, required this.onAdd});

  final MenuItem item;
  final VoidCallback onAdd;

  static const _green = Color(0xFF119651);
  static const _text = Color(0xFF171717);
  static const _muted = Color(0xFF77736E);

  @override
  Widget build(BuildContext context) {
    final originalPrice = (item.price * 2).round();
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Padding(
            padding: EdgeInsets.only(right: 14.w),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  item.isVeg ? Icons.crop_square_rounded : Icons.change_history,
                  color: item.isVeg ? Colors.green.shade300 : Colors.redAccent,
                  size: 18.sp,
                ),
                SizedBox(height: 8.h),
                Text(
                  item.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.titleMedium(
                    color: _text,
                  ).copyWith(fontWeight: FontWeight.w900, height: 1.12),
                ),
                SizedBox(height: 6.h),
                Row(
                  children: [
                    Container(
                      width: 48.w,
                      height: 6.h,
                      decoration: BoxDecoration(
                        color: _green,
                        borderRadius: BorderRadius.circular(999.r),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text(
                      'Highly reordered',
                      style: AppTextStyles.labelMedium(
                        color: _muted,
                      ).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
                SizedBox(height: 14.h),
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 7.w,
                  runSpacing: 3.h,
                  children: [
                    Text(
                      '₹${item.price.toStringAsFixed(item.price % 1 == 0 ? 0 : 2)}',
                      style: AppTextStyles.titleSmall(
                        color: _text,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                    Text(
                      '₹$originalPrice',
                      style: AppTextStyles.labelLarge(color: _muted).copyWith(
                        decoration: TextDecoration.lineThrough,
                        decorationColor: _muted,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      '50% OFF',
                      style: AppTextStyles.labelMedium(
                        color: Colors.blue.shade700,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                  ],
                ),
                if ((item.description ?? '').trim().isNotEmpty) ...[
                  SizedBox(height: 12.h),
                  Text(
                    item.description!.trim(),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.bodySmall(
                      color: _muted,
                    ).copyWith(height: 1.35),
                  ),
                ],
              ],
            ),
          ),
        ),
        SizedBox(
          width: 142.w,
          child: Column(
            children: [
              Stack(
                clipBehavior: Clip.none,
                alignment: Alignment.bottomCenter,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16.r),
                    child: _image(),
                  ),
                  Positioned(
                    bottom: -18.h,
                    child: InkWell(
                      onTap: item.isAvailable ? onAdd : null,
                      borderRadius: BorderRadius.circular(11.r),
                      child: Container(
                        width: 118.w,
                        height: 46.h,
                        decoration: BoxDecoration(
                          color: const Color(0xFF0B2E1C),
                          borderRadius: BorderRadius.circular(11.r),
                          border: Border.all(color: _green, width: 1),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              item.isAvailable ? 'ADD' : 'SOLD',
                              style: AppTextStyles.titleMedium(
                                color: _green,
                              ).copyWith(fontWeight: FontWeight.w900),
                            ),
                            if (item.isAvailable) ...[
                              SizedBox(width: 8.w),
                              Icon(Icons.add, color: _green, size: 18.sp),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 22.h),
            ],
          ),
        ),
      ],
    );
  }

  Widget _image() {
    final imageUrl = item.imageUrl?.trim();
    if (imageUrl == null || imageUrl.isEmpty) return _fallbackImage();
    return CachedNetworkImage(
      imageUrl: imageUrl,
      width: 142.w,
      height: 128.h,
      fit: BoxFit.cover,
      placeholder: (_, __) => _fallbackImage(),
      errorWidget: (_, __, ___) => _fallbackImage(),
    );
  }

  Widget _fallbackImage() {
    return Container(
      width: 142.w,
      height: 128.h,
      color: const Color(0xFFF3F4F6),
      child: Icon(Icons.fastfood_rounded, color: Colors.grey, size: 34.sp),
    );
  }
}

/// Menu Item Bottom Sheet for customization
class MenuItemBottomSheet extends ConsumerStatefulWidget {
  final MenuItem item;
  final String restaurantId;
  final String restaurantName;

  const MenuItemBottomSheet({
    super.key,
    required this.item,
    required this.restaurantId,
    required this.restaurantName,
  });

  @override
  ConsumerState<MenuItemBottomSheet> createState() =>
      _MenuItemBottomSheetState();
}

class _MenuItemBottomSheetState extends ConsumerState<MenuItemBottomSheet> {
  static const bool _showConsumerCustomizations = false;

  int _quantity = 1;
  final Set<String> _selectedAddons = {};
  late Map<String, String> _selectedOptions;
  String? _specialInstructions;

  @override
  void initState() {
    super.initState();
    _selectedOptions = widget.item.defaultSelectedOptions();
    _ensureSingleLegacyPortionSelection();
    MetaAppEventsService.logViewContent(
      contentId: widget.item.id,
      valueToSum: widget.item.price,
    );
  }

  double get _unitPrice {
    if (_showConsumerCustomizations &&
        widget.item.appVisibleCustomizations.isNotEmpty) {
      return widget.item.resolveUnitPrice(_selectedOptions);
    }
    return _legacyUnitPrice;
  }

  double get _totalPrice => _unitPrice * _quantity;

  int? get _maxAvailableQuantity {
    final stockLimit = widget.item.remainingStock;
    if (stockLimit == null) return null;
    final quantityAlreadyInCart = ref
        .read(cartProvider)
        .items
        .where((cartItem) => cartItem.item.id == widget.item.id)
        .fold<int>(0, (sum, cartItem) => sum + cartItem.quantity);
    final maxQuantity = stockLimit - quantityAlreadyInCart;
    return maxQuantity < 0 ? 0 : maxQuantity;
  }

  List<Addon> get _cartAddons {
    if (!_showConsumerCustomizations) return [];

    if (widget.item.appVisibleCustomizations.isNotEmpty) {
      return widget.item.selectedAddonsFrom(_selectedOptions);
    }
    return widget.item.addons
        .where(
          (a) => _selectedAddons.contains(a.id) && !_isLegacyPortionAddon(a),
        )
        .toList();
  }

  MenuItem get _cartMenuItem => widget.item;

  bool _isLegacyPortionAddon(Addon addon) {
    final groupName = addon.groupName?.toLowerCase() ?? '';
    final name = addon.name.toLowerCase();
    return groupName.contains('portion') ||
        groupName.contains('size') ||
        name.startsWith('portion size:');
  }

  double get _legacyUnitPrice {
    if (!_showConsumerCustomizations) return widget.item.price;

    final selectedAddons = widget.item.addons
        .where(
          (addon) =>
              _selectedAddons.contains(addon.id) &&
              !_isLegacyPortionAddon(addon),
        )
        .toList();
    final addonTotal = selectedAddons.fold(
      0.0,
      (sum, addon) => sum + addon.price,
    );
    return widget.item.price + addonTotal;
  }

  void _ensureSingleLegacyPortionSelection() {
    _selectedAddons.removeWhere(
      (id) => widget.item.addons.any(
        (addon) => addon.id == id && _isLegacyPortionAddon(addon),
      ),
    );
  }

  void _addToCart() {
    final maxQuantity = _maxAvailableQuantity;
    if (maxQuantity != null && _quantity > maxQuantity) {
      _showStockLimitMessage(maxQuantity);
      return;
    }

    if (_showConsumerCustomizations) {
      final missingRequired = widget.item.customizations.where((group) {
        if (!group.isRequired) return false;
        return !_selectedOptions.containsKey(group.id);
      });
      if (missingRequired.isNotEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Please select ${missingRequired.first.name}'),
          ),
        );
        return;
      }
    }

    ref
        .read(cartProvider.notifier)
        .addItem(
          item: _cartMenuItem,
          quantity: _quantity,
          addons: _cartAddons,
          specialInstructions: _specialInstructions,
          restaurantId: widget.restaurantId,
          restaurantName: widget.restaurantName,
        );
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

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final item = widget.item;

    final isDark = theme.brightness == Brightness.dark;
    final bg = isDark ? theme.colorScheme.surface : Colors.white;

    return Container(
      height: MediaQuery.of(context).size.height * 0.70,
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          // Content
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Image Top Section
              if (item.imageUrl != null)
                SizedBox(
                  height: 192.h,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      CachedNetworkImage(
                        imageUrl: item.imageUrl!,
                        fit: BoxFit.cover,
                      ),
                      // Gradient overlay
                      Positioned.fill(
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.bottomCenter,
                              end: Alignment.topCenter,
                              colors: [
                                Colors.black.withValues(alpha: 0.6),
                                Colors.transparent,
                              ],
                            ),
                          ),
                        ),
                      ),
                      // Best Seller
                      if (item.isBestseller)
                        Positioned(
                          top: 16.h,
                          left: 16.w,
                          child: Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: 8.w,
                              vertical: 4.h,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.yellow.shade700,
                              borderRadius: BorderRadius.circular(4.r),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.2),
                                  blurRadius: 4,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Text(
                              'BEST SELLER',
                              style:
                                  AppTextStyles.labelSmall(
                                    color: Colors.white,
                                  ).copyWith(
                                    fontWeight: FontWeight.w900,
                                    fontSize: 10.sp,
                                    letterSpacing: 1.0,
                                  ),
                            ),
                          ),
                        ),
                      // Close button
                      Positioned(
                        top: 16.h,
                        right: 16.w,
                        child: GestureDetector(
                          onTap: () => Navigator.of(context).pop(),
                          child: Container(
                            width: 32.w,
                            height: 32.w,
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.3),
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: Colors.white.withValues(alpha: 0.2),
                              ),
                            ),
                            child: Icon(
                              Icons.close,
                              color: Colors.white,
                              size: 18.sp,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

              Expanded(
                child: SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(20.w, 20.h, 20.w, 100.h),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header: Name/Price Row
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      width: 16.w,
                                      height: 16.w,
                                      decoration: BoxDecoration(
                                        border: Border.all(
                                          color: item.isVeg
                                              ? Colors.green
                                              : Colors.red,
                                          width: 2,
                                        ),
                                        borderRadius: BorderRadius.circular(
                                          4.r,
                                        ),
                                      ),
                                      child: Center(
                                        child: Container(
                                          width: 8.w,
                                          height: 8.w,
                                          decoration: BoxDecoration(
                                            color: item.isVeg
                                                ? Colors.green
                                                : Colors.red,
                                            shape: BoxShape.circle,
                                          ),
                                        ),
                                      ),
                                    ),
                                    SizedBox(width: 8.w),
                                    Text(
                                      item.isVeg ? 'VEG' : 'NON-VEG',
                                      style: AppTextStyles.labelSmall()
                                          .copyWith(
                                            fontWeight: FontWeight.bold,
                                            color: item.isVeg
                                                ? Colors.green
                                                : Colors.red,
                                            letterSpacing: 0.5,
                                          ),
                                    ),
                                  ],
                                ),
                                SizedBox(height: 4.h),
                                Text(
                                  item.name,
                                  style: AppTextStyles.titleLarge().copyWith(
                                    fontWeight: FontWeight.bold,
                                    height: 1.2,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          SizedBox(width: 16.w),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                '₹${_unitPrice.toInt()}',
                                style: AppTextStyles.titleLarge().copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              if (item.appVisibleCustomizations.isNotEmpty ||
                                  item.addons.any(
                                    (addon) => !_isLegacyPortionAddon(addon),
                                  )) ...[
                                SizedBox(height: 4.h),
                                Container(
                                  padding: EdgeInsets.symmetric(
                                    horizontal: 6.w,
                                    vertical: 2.h,
                                  ),
                                  decoration: BoxDecoration(
                                    color: theme.primaryColor.withValues(
                                      alpha: 0.1,
                                    ),
                                    borderRadius: BorderRadius.circular(4.r),
                                  ),
                                  child: Text(
                                    'CUSTOMIZABLE',
                                    style:
                                        AppTextStyles.labelSmall(
                                          color: theme.primaryColor,
                                        ).copyWith(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 10.sp,
                                          letterSpacing: 0.5,
                                        ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),

                      if (item.description != null) ...[
                        SizedBox(height: 8.h),
                        Text(
                          item.description!,
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.6,
                            ),
                          ).copyWith(height: 1.5),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],

                      Divider(color: theme.dividerColor.withValues(alpha: 0.2)),
                      SizedBox(height: 8.h),

                      // Reviews Nav - real stats computed from backend
                      Consumer(
                        builder: (context, ref, _) {
                          final reviewsAsync = ref.watch(
                            restaurantReviewsProvider(widget.restaurantId),
                          );
                          return reviewsAsync.when(
                            data: (allReviews) {
                              final itemReviews = allReviews
                                  .where((r) => r.menuItemId == item.id)
                                  .toList();
                              final count = itemReviews.length;
                              final avgRating = count > 0
                                  ? itemReviews
                                            .map((r) => r.rating)
                                            .reduce((a, b) => a + b) /
                                        count
                                  : 0.0;

                              return InkWell(
                                onTap: () {
                                  Navigator.of(context).pop();
                                  CustomerReviewsSheet.show(
                                    context,
                                    restaurantId: widget.restaurantId,
                                    restaurantName: widget.item.name,
                                    averageRating: avgRating,
                                    reviewCount: count,
                                    menuItemId: widget.item.id,
                                  );
                                },
                                borderRadius: BorderRadius.circular(12.r),
                                child: Padding(
                                  padding: EdgeInsets.symmetric(vertical: 8.h),
                                  child: Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.spaceBetween,
                                    children: [
                                      Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'User Reviews',
                                            style: AppTextStyles.bodyMedium()
                                                .copyWith(
                                                  fontWeight: FontWeight.bold,
                                                ),
                                          ),
                                          SizedBox(height: 4.h),
                                          Row(
                                            children: [
                                              Container(
                                                padding: EdgeInsets.symmetric(
                                                  horizontal: 6.w,
                                                  vertical: 2.h,
                                                ),
                                                decoration: BoxDecoration(
                                                  color: count > 0
                                                      ? Colors.green.shade50
                                                      : Colors.grey.shade100,
                                                  borderRadius:
                                                      BorderRadius.circular(
                                                        4.r,
                                                      ),
                                                ),
                                                child: count > 0
                                                    ? Row(
                                                        children: [
                                                          Text(
                                                            avgRating
                                                                .toStringAsFixed(
                                                                  1,
                                                                ),
                                                            style:
                                                                AppTextStyles.labelSmall(
                                                                  color: Colors
                                                                      .green
                                                                      .shade700,
                                                                ).copyWith(
                                                                  fontWeight:
                                                                      FontWeight
                                                                          .bold,
                                                                ),
                                                          ),
                                                          SizedBox(width: 2.w),
                                                          Icon(
                                                            Icons.star,
                                                            size: 10.sp,
                                                            color: Colors
                                                                .green
                                                                .shade700,
                                                          ),
                                                        ],
                                                      )
                                                    : Text(
                                                        'No rating',
                                                        style:
                                                            AppTextStyles.labelSmall(
                                                              color: Colors
                                                                  .grey
                                                                  .shade500,
                                                            ),
                                                      ),
                                              ),
                                              SizedBox(width: 8.w),
                                              Text(
                                                count > 0
                                                    ? '$count ${count == 1 ? 'rating' : 'ratings'}'
                                                    : 'Be the first to rate',
                                                style:
                                                    AppTextStyles.labelSmall(
                                                      color: theme
                                                          .colorScheme
                                                          .onSurface
                                                          .withValues(
                                                            alpha: 0.5,
                                                          ),
                                                    ).copyWith(
                                                      decoration: count > 0
                                                          ? TextDecoration
                                                                .underline
                                                          : null,
                                                    ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                      Row(
                                        children: [
                                          Text(
                                            'Read All',
                                            style:
                                                AppTextStyles.labelSmall(
                                                  color: theme.primaryColor,
                                                ).copyWith(
                                                  fontWeight: FontWeight.bold,
                                                ),
                                          ),
                                          Icon(
                                            Icons.chevron_right,
                                            size: 20.sp,
                                            color: theme.primaryColor,
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                            loading: () => InkWell(
                              onTap: () {
                                Navigator.of(context).pop();
                                CustomerReviewsSheet.show(
                                  context,
                                  restaurantId: widget.restaurantId,
                                  restaurantName: widget.item.name,
                                  averageRating: 0,
                                  reviewCount: 0,
                                  menuItemId: widget.item.id,
                                );
                              },
                              borderRadius: BorderRadius.circular(12.r),
                              child: Padding(
                                padding: EdgeInsets.symmetric(vertical: 8.h),
                                child: Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'User Reviews',
                                          style: AppTextStyles.bodyMedium()
                                              .copyWith(
                                                fontWeight: FontWeight.bold,
                                              ),
                                        ),
                                        SizedBox(height: 4.h),
                                        SizedBox(
                                          height: 14.h,
                                          width: 80.w,
                                          child: LinearProgressIndicator(
                                            borderRadius: BorderRadius.circular(
                                              4.r,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    Row(
                                      children: [
                                        Text(
                                          'Read All',
                                          style:
                                              AppTextStyles.labelSmall(
                                                color: theme.primaryColor,
                                              ).copyWith(
                                                fontWeight: FontWeight.bold,
                                              ),
                                        ),
                                        Icon(
                                          Icons.chevron_right,
                                          size: 20.sp,
                                          color: theme.primaryColor,
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            error: (_, __) => const SizedBox(),
                          );
                        },
                      ),

                      SizedBox(height: 8.h),
                      Divider(color: theme.dividerColor.withValues(alpha: 0.2)),

                      // Item customizations are disabled for Dharfar consumer builds.
                      if (_showConsumerCustomizations &&
                          item.appVisibleCustomizations.isNotEmpty) ...[
                        SizedBox(height: 24.h),
                        Text(
                          'Item options',
                          style: AppTextStyles.titleMedium().copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        SizedBox(height: 12.h),
                        ...item.appVisibleCustomizations.map((group) {
                          final selectedId = _selectedOptions[group.id];
                          return Container(
                            margin: EdgeInsets.only(bottom: 12.h),
                            padding: EdgeInsets.all(12.w),
                            decoration: BoxDecoration(
                              border: Border.all(
                                color: theme.dividerColor.withValues(
                                  alpha: 0.2,
                                ),
                              ),
                              borderRadius: BorderRadius.circular(12.r),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text(
                                      group.name,
                                      style: AppTextStyles.titleSmall()
                                          .copyWith(
                                            fontWeight: FontWeight.bold,
                                          ),
                                    ),
                                    if (group.isRequired) ...[
                                      SizedBox(width: 6.w),
                                      Text(
                                        'Required',
                                        style: AppTextStyles.labelSmall(
                                          color: Colors.red.shade600,
                                        ).copyWith(fontWeight: FontWeight.bold),
                                      ),
                                    ],
                                  ],
                                ),
                                SizedBox(height: 8.h),
                                if (group.isPortionStyle)
                                  RadioGroup<String>(
                                    groupValue: selectedId,
                                    onChanged: (value) {
                                      if (value == null) return;
                                      setState(() {
                                        _selectedOptions[group.id] = value;
                                      });
                                    },
                                    child: Column(
                                      children: group.options.map((option) {
                                        final priceLabel = widget.item
                                            .optionPriceLabel(group, option);
                                        return ListTile(
                                          dense: true,
                                          contentPadding: EdgeInsets.zero,
                                          title: Text(option.name),
                                          trailing: priceLabel.isEmpty
                                              ? null
                                              : Text(
                                                  priceLabel,
                                                  style:
                                                      AppTextStyles.labelMedium(
                                                        color:
                                                            theme.primaryColor,
                                                      ).copyWith(
                                                        fontWeight:
                                                            FontWeight.bold,
                                                      ),
                                                ),
                                          leading: Radio<String>(
                                            value: option.id,
                                            activeColor: theme.primaryColor,
                                          ),
                                          onTap: () {
                                            setState(() {
                                              _selectedOptions[group.id] =
                                                  option.id;
                                            });
                                          },
                                        );
                                      }).toList(),
                                    ),
                                  )
                                else
                                  ...group.options.map((option) {
                                    final isSelected = selectedId == option.id;
                                    final priceLabel = widget.item
                                        .optionPriceLabel(group, option);
                                    return ListTile(
                                      dense: true,
                                      contentPadding: EdgeInsets.zero,
                                      title: Text(option.name),
                                      trailing: priceLabel.isEmpty
                                          ? null
                                          : Text(
                                              priceLabel,
                                              style:
                                                  AppTextStyles.labelMedium(
                                                    color: theme.primaryColor,
                                                  ).copyWith(
                                                    fontWeight: FontWeight.bold,
                                                  ),
                                            ),
                                      leading: Checkbox(
                                        value: isSelected,
                                        activeColor: theme.primaryColor,
                                        onChanged: (checked) {
                                          setState(() {
                                            if (checked == true) {
                                              _selectedOptions[group.id] =
                                                  option.id;
                                            } else {
                                              _selectedOptions.remove(group.id);
                                            }
                                          });
                                        },
                                      ),
                                      onTap: () {
                                        setState(() {
                                          _selectedOptions[group.id] =
                                              option.id;
                                        });
                                      },
                                    );
                                  }),
                              ],
                            ),
                          );
                        }),
                      ] else if (_showConsumerCustomizations &&
                          item.addons.any(
                            (addon) => !_isLegacyPortionAddon(addon),
                          )) ...[
                        SizedBox(height: 24.h),
                        Text(
                          'Item options',
                          style: AppTextStyles.titleMedium().copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        SizedBox(height: 12.h),
                        Container(
                          decoration: BoxDecoration(
                            border: Border.all(
                              color: theme.dividerColor.withValues(alpha: 0.2),
                            ),
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                          child: Column(
                            children: item.addons
                                .where((addon) => !_isLegacyPortionAddon(addon))
                                .map((addon) {
                                  final visibleAddons = item.addons
                                      .where((a) => !_isLegacyPortionAddon(a))
                                      .toList();
                                  final isLast = visibleAddons.last == addon;
                                  final priceLabel = '+₹${addon.price.toInt()}';
                                  return Column(
                                    children: [
                                      CheckboxListTile(
                                        activeColor: theme.primaryColor,
                                        contentPadding: EdgeInsets.symmetric(
                                          horizontal: 16.w,
                                          vertical: 4.h,
                                        ),
                                        title: Text(
                                          addon.name,
                                          style: AppTextStyles.titleSmall(),
                                        ),
                                        subtitle: Text(
                                          priceLabel,
                                          style: AppTextStyles.bodySmall(
                                            color: theme.primaryColor,
                                          ),
                                        ),
                                        value: _selectedAddons.contains(
                                          addon.id,
                                        ),
                                        onChanged: (selected) {
                                          setState(() {
                                            if (selected == true) {
                                              _selectedAddons.add(addon.id);
                                            } else {
                                              _selectedAddons.remove(addon.id);
                                            }
                                          });
                                        },
                                      ),
                                      if (!isLast)
                                        Divider(
                                          height: 1,
                                          indent: 16.w,
                                          endIndent: 16.w,
                                          color: theme.dividerColor.withValues(
                                            alpha: 0.2,
                                          ),
                                        ),
                                    ],
                                  );
                                })
                                .toList(),
                          ),
                        ),
                      ],

                      // Special Instructions
                      SizedBox(height: 24.h),
                      Text(
                        'Special Instructions',
                        style: AppTextStyles.titleMedium().copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      SizedBox(height: 12.h),
                      TextField(
                        decoration: InputDecoration(
                          hintText: 'E.g., less spicy, avoid onions...',
                          hintStyle: TextStyle(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.4,
                            ),
                          ),
                          filled: true,
                          fillColor: isDark
                              ? Colors.grey.shade900
                              : Colors.grey.shade50,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12.r),
                            borderSide: BorderSide(
                              color: theme.dividerColor.withValues(alpha: 0.5),
                            ),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12.r),
                            borderSide: BorderSide(
                              color: theme.dividerColor.withValues(alpha: 0.5),
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12.r),
                            borderSide: BorderSide(color: theme.primaryColor),
                          ),
                        ),
                        maxLines: 3,
                        onChanged: (value) => _specialInstructions = value,
                      ),
                      SizedBox(height: 32.h),
                    ],
                  ),
                ),
              ),
            ],
          ),

          // Bottom Bar Overlay
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: EdgeInsets.fromLTRB(
                16.w,
                12.h,
                16.w,
                MediaQuery.of(context).padding.bottom + 12.h,
              ),
              decoration: BoxDecoration(
                color: bg,
                border: Border(
                  top: BorderSide(
                    color: theme.dividerColor.withValues(alpha: 0.1),
                  ),
                ),
              ),
              child: Row(
                children: [
                  // Qty
                  Container(
                    height: 48.h,
                    decoration: BoxDecoration(
                      color: isDark
                          ? Colors.grey.shade800
                          : Colors.grey.shade100,
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    child: Row(
                      children: [
                        IconButton(
                          padding: EdgeInsets.zero,
                          constraints: BoxConstraints.tightFor(
                            width: 36.w,
                            height: 48.h,
                          ),
                          icon: Icon(
                            Icons.remove,
                            size: 20.sp,
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.6,
                            ),
                          ),
                          onPressed: _quantity > 1
                              ? () => setState(() => _quantity--)
                              : null,
                        ),
                        SizedBox(
                          width: 24.w,
                          child: Text(
                            '$_quantity',
                            textAlign: TextAlign.center,
                            style: AppTextStyles.titleMedium().copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        IconButton(
                          padding: EdgeInsets.zero,
                          constraints: BoxConstraints.tightFor(
                            width: 36.w,
                            height: 48.h,
                          ),
                          icon: Icon(
                            Icons.add,
                            size: 20.sp,
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.6,
                            ),
                          ),
                          onPressed: _incrementQuantity,
                        ),
                      ],
                    ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () {
                        _addToCart();
                        Navigator.of(context).pop();
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('${item.name} added to cart'),
                            backgroundColor: Colors.green.shade700,
                            behavior: SnackBarBehavior.floating,
                          ),
                        );
                      },
                      style: OutlinedButton.styleFrom(
                        foregroundColor: theme.primaryColor,
                        side: BorderSide(color: theme.primaryColor, width: 2),
                        minimumSize: Size(double.infinity, 48.h),
                        padding: EdgeInsets.zero,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                      ),
                      child: Text(
                        'Add • ₹${_totalPrice.toStringAsFixed(0)}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style:
                            AppTextStyles.titleSmall(
                              color: theme.primaryColor,
                            ).copyWith(
                              fontWeight: FontWeight.bold,
                              fontSize: 13.sp,
                            ),
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        _addToCart();
                        Navigator.of(context).pop();
                        context.goNamed(RouteNames.cart);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: theme.primaryColor,
                        foregroundColor: Colors.white,
                        elevation: 4,
                        shadowColor: theme.primaryColor.withValues(alpha: 0.4),
                        minimumSize: Size(double.infinity, 48.h),
                        padding: EdgeInsets.zero,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                      ),
                      child: Text(
                        'Buy • ₹${_totalPrice.toStringAsFixed(0)}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.titleSmall(color: Colors.white)
                            .copyWith(
                              fontWeight: FontWeight.bold,
                              fontSize: 13.sp,
                            ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
