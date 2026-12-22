import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/theme/widgets/add_to_cart_button.dart';
import '../../../favorites/presentation/providers/favorites_providers.dart';
import '../../data/models/menu_item_model.dart';

/// Compact vertical card for use in horizontal lists or grid layouts.
/// Uses a fixed image height to avoid overflow errors inside constrained parents.
class MenuItemGridCard extends ConsumerStatefulWidget {
  final MenuItem item;
  final VoidCallback? onTap;

  const MenuItemGridCard({super.key, required this.item, this.onTap});

  @override
  ConsumerState<MenuItemGridCard> createState() => _MenuItemGridCardState();
}

class _MenuItemGridCardState extends ConsumerState<MenuItemGridCard> {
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
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF2A221B) : Colors.white,
          borderRadius: BorderRadius.circular(14.r),
          border: Border.all(
            color: isDark ? Colors.grey.shade800 : Colors.grey.shade100,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            // ── Image (fixed height to prevent overflow) ────────────────
            Stack(
              clipBehavior: Clip.hardEdge,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.vertical(
                    top: Radius.circular(14.r),
                  ),
                  child: SizedBox(
                    height: 96.h,
                    width: double.infinity,
                    child: widget.item.imageUrl != null
                        ? CachedNetworkImage(
                            imageUrl: widget.item.imageUrl!,
                            fit: BoxFit.cover,
                            placeholder: (_, __) => Container(
                              color: isDark
                                  ? Colors.grey.shade800
                                  : Colors.grey.shade200,
                            ),
                            errorWidget: (_, __, ___) => Container(
                              color: isDark
                                  ? Colors.grey.shade800
                                  : Colors.grey.shade200,
                              child: Icon(
                                Icons.restaurant,
                                color: Colors.grey.shade400,
                                size: 32.sp,
                              ),
                            ),
                          )
                        : Container(
                            color: isDark
                                ? Colors.grey.shade800
                                : Colors.grey.shade200,
                            child: Icon(
                              Icons.restaurant,
                              color: Colors.grey.shade400,
                              size: 32.sp,
                            ),
                          ),
                  ),
                ),

                // Veg / Non-veg indicator — top-left
                Positioned(
                  top: 6.h,
                  left: 6.w,
                  child: Container(
                    width: 14.w,
                    height: 14.w,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(3.r),
                      border: Border.all(
                        color: widget.item.isVeg
                            ? Colors.green.shade600
                            : Colors.red.shade500,
                        width: 1.5,
                      ),
                    ),
                    child: Center(
                      child: Container(
                        width: 7.w,
                        height: 7.w,
                        decoration: BoxDecoration(
                          color: widget.item.isVeg
                              ? Colors.green.shade600
                              : Colors.red.shade500,
                          shape: BoxShape.circle,
                        ),
                      ),
                    ),
                  ),
                ),

                // Bestseller badge — top-right
                if (widget.item.isBestseller)
                  Positioned(
                    top: 6.h,
                    right: 42.w,
                    child: Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: 5.w,
                        vertical: 2.h,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.amber.shade100,
                        borderRadius: BorderRadius.circular(4.r),
                      ),
                      child: Text('⭐', style: TextStyle(fontSize: 9.sp)),
                    ),
                  ),

                // Out of stock overlay
                if (!widget.item.isAvailable)
                  Positioned.fill(
                    child: ClipRRect(
                      borderRadius: BorderRadius.vertical(
                        top: Radius.circular(14.r),
                      ),
                      child: Container(
                        color: Colors.black.withValues(alpha: 0.45),
                        alignment: Alignment.center,
                        child: Text(
                          'Out of Stock',
                          style: AppTextStyles.labelSmall(
                            color: Colors.white,
                          ).copyWith(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ),
                Positioned(
                  top: 6.h,
                  right: 6.w,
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
                          size: 17.w,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),

            // ── Info (Fills remaining height) ──────────────
            Padding(
              padding: EdgeInsets.fromLTRB(8.w, 8.h, 8.w, 8.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Item Name (max 1 line, ellipsis)
                  Text(
                    widget.item.name,
                    style: AppTextStyles.labelMedium().copyWith(
                      fontWeight: FontWeight.bold,
                      height: 1.2,
                      fontSize: 12.sp,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  if (shortDescription != null) ...[
                    SizedBox(height: 2.h),
                    Text(
                      shortDescription,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.6,
                        ),
                      ).copyWith(fontSize: 10.sp, height: 1.2),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                  SizedBox(height: 6.h),
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 6.w,
                      vertical: 3.h,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF7ED),
                      borderRadius: BorderRadius.circular(6.r),
                      border: Border.all(
                        color: const Color(0xFFFB923C).withValues(alpha: 0.45),
                      ),
                    ),
                    child: Text(
                      '30-40% lower than Swiggy & Zomato',
                      style: AppTextStyles.labelSmall(
                        color: const Color(0xFFC2410C),
                      ).copyWith(fontWeight: FontWeight.w800, fontSize: 8.sp),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),

                  SizedBox(height: 8.h),

                  // Price + Add button row
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Expanded(
                        child: Text(
                          '₹${widget.item.price.toInt()}',
                          style: AppTextStyles.labelMedium().copyWith(
                            fontWeight: FontWeight.bold,
                            fontSize: 13.sp,
                            color: isDark ? Colors.white : Colors.grey.shade900,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      SizedBox(width: 4.w),
                      AddToCartButton(
                        quantity: 0,
                        onAdd: widget.item.isAvailable && widget.onTap != null
                            ? widget.onTap!
                            : () {},
                        onIncrement: () {},
                        onDecrement: () {},
                        isCustomizable: false,
                        width: 68.w,
                        height: 28.h,
                        fontSize: 11.sp,
                      ),
                    ],
                  ),
                ],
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
