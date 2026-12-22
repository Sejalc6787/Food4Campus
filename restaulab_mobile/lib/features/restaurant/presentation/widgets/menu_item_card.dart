import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/theme/widgets/add_to_cart_button.dart';
import '../../../favorites/presentation/providers/favorites_providers.dart';
import '../../data/models/menu_item_model.dart';

/// Menu Item Card Widget
class MenuItemCard extends ConsumerStatefulWidget {
  final MenuItem item;
  final VoidCallback? onTap;

  const MenuItemCard({super.key, required this.item, this.onTap});

  @override
  ConsumerState<MenuItemCard> createState() => _MenuItemCardState();
}

class _MenuItemCardState extends ConsumerState<MenuItemCard> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      final state = ref.read(favoritesNotifierProvider);
      if (!state.hasLoaded && !state.isLoading) {
        ref.read(favoritesNotifierProvider.notifier).loadFavorites();
      }
    });
  }

  Future<void> _toggleFavorite() async {
    final wasFavorite = ref.read(isItemFavoritedProvider(widget.item.id));
    await ref
        .read(favoritesNotifierProvider.notifier)
        .toggleItemFavorite(
          widget.item.id,
          item: widget.item,
          restaurantId: widget.item.restaurantId,
        );
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            wasFavorite
                ? '${widget.item.name} removed from favourites'
                : '${widget.item.name} added to favourites',
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final isFavorite = ref.watch(isItemFavoritedProvider(widget.item.id));

    final shortDescription = _shortDescription;

    return GestureDetector(
      onTap: widget.item.isAvailable ? widget.onTap : null,
      child: Container(
        padding: EdgeInsets.all(10.w),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF2A221B) : Colors.white,
          borderRadius: BorderRadius.circular(14.r),
          border: Border.all(
            color: isDark ? Colors.grey.shade800 : Colors.grey.shade100,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            SizedBox(
              width: 92.w,
              height: 92.w,
              child: Stack(
                clipBehavior: Clip.none,
                alignment: Alignment.center,
                children: [
                  // Image
                  Container(
                    width: double.infinity,
                    height: double.infinity,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(10.r),
                      color: isDark
                          ? Colors.grey.shade800
                          : Colors.grey.shade200,
                    ),
                    clipBehavior: Clip.hardEdge,
                    child: widget.item.imageUrl != null
                        ? CachedNetworkImage(
                            imageUrl: widget.item.imageUrl!,
                            fit: BoxFit.cover,
                            placeholder: (context, url) => Container(
                              color: isDark
                                  ? Colors.grey.shade800
                                  : Colors.grey.shade200,
                            ),
                            errorWidget: (context, url, error) => const Icon(
                              Icons.restaurant,
                              color: Colors.grey,
                            ),
                          )
                        : const Icon(
                            Icons.restaurant,
                            color: Colors.grey,
                            size: 40,
                          ),
                  ),

                  // Add Button overlapping the bottom edge
                  Positioned(
                    bottom: 5.h,
                    child: AddToCartButton(
                      quantity: 0,
                      onAdd: widget.item.isAvailable && widget.onTap != null
                          ? widget.onTap!
                          : () {},
                      onIncrement: () {},
                      onDecrement: () {},
                      isCustomizable: false,
                      width: 78.w,
                      height: 30.h,
                      fontSize: 12.sp,
                    ),
                  ),
                  Positioned(
                    top: 5.h,
                    right: 5.w,
                    child: Material(
                      color: Colors.white.withValues(alpha: 0.92),
                      shape: const CircleBorder(),
                      child: InkWell(
                        onTap: _toggleFavorite,
                        customBorder: const CircleBorder(),
                        child: Padding(
                          padding: EdgeInsets.all(6.w),
                          child: Icon(
                            isFavorite ? Icons.favorite : Icons.favorite_border,
                            color: isFavorite
                                ? Colors.pink.shade500
                                : Colors.grey.shade700,
                            size: 18.w,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(width: 10.w),

            // Info Column
            Expanded(
              child: Padding(
                padding: EdgeInsets.symmetric(vertical: 2.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    // Veg/Non-veg & Bestseller
                    Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 6.w,
                      runSpacing: 4.h,
                      children: [
                        Container(
                          width: 16.w,
                          height: 16.w,
                          decoration: BoxDecoration(
                            border: Border.all(
                              color: widget.item.isVeg
                                  ? Colors.green.shade600
                                  : Colors.red.shade500,
                              width: 2,
                            ),
                            borderRadius: BorderRadius.circular(4.r),
                          ),
                          child: Center(
                            child: Container(
                              width: 8.w,
                              height: 8.w,
                              decoration: BoxDecoration(
                                color: widget.item.isVeg
                                    ? Colors.green.shade600
                                    : Colors.red.shade500,
                                shape: BoxShape.circle,
                              ),
                            ),
                          ),
                        ),
                        if (widget.item.isBestseller ||
                            widget.item.name.contains('Thali'))
                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: 6.w,
                              vertical: 2.h,
                            ),
                            decoration: BoxDecoration(
                              color: widget.item.name.contains('Thali')
                                  ? theme.primaryColor.withValues(alpha: 0.1)
                                  : Colors.yellow.shade100,
                              borderRadius: BorderRadius.circular(4.r),
                            ),
                            child: Text(
                              widget.item.name.contains('Thali')
                                  ? 'Must Try'
                                  : 'Bestseller',
                              style:
                                  AppTextStyles.labelSmall(
                                    color: widget.item.name.contains('Thali')
                                        ? theme.primaryColor
                                        : Colors.yellow.shade800,
                                  ).copyWith(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 10.sp,
                                  ),
                            ),
                          ),
                        Container(
                          padding: EdgeInsets.symmetric(
                            horizontal: 6.w,
                            vertical: 2.h,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF7ED),
                            borderRadius: BorderRadius.circular(4.r),
                            border: Border.all(
                              color: const Color(
                                0xFFFB923C,
                              ).withValues(alpha: 0.45),
                            ),
                          ),
                          child: Text(
                            '30-40% lower than Swiggy & Zomato',
                            style:
                                AppTextStyles.labelSmall(
                                  color: const Color(0xFFC2410C),
                                ).copyWith(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 9.sp,
                                ),
                          ),
                        ),
                      ],
                    ),

                    SizedBox(height: 3.h),

                    // Name
                    Text(
                      widget.item.name,
                      style: AppTextStyles.titleSmall().copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),

                    if (shortDescription != null) ...[
                      SizedBox(height: 3.h),
                      Text(
                        shortDescription,
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.6,
                          ),
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],

                    SizedBox(height: 5.h),

                    Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Text(
                          '₹${widget.item.price.toInt()}',
                          style: AppTextStyles.titleSmall().copyWith(
                            fontWeight: FontWeight.bold,
                            color: isDark ? Colors.white : Colors.grey.shade900,
                          ),
                        ),
                        if (!widget.item.isAvailable) ...[
                          SizedBox(width: 10.w),
                          Expanded(
                            child: Text(
                              'Out of Stock',
                              style: AppTextStyles.bodySmall(
                                color: Colors.red.shade600,
                              ).copyWith(fontWeight: FontWeight.bold),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String? get _shortDescription {
    final description = widget.item.description?.trim();
    if (description != null && description.isNotEmpty) {
      return description;
    }

    return null;
  }
}
