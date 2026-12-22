import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/restaurant_model.dart';
import '../../../restaurant/data/models/menu_item_model.dart';
import '../../../restaurant/presentation/screens/restaurant_detail_screen.dart';
import '../../../restaurant/presentation/widgets/menu_item_card.dart';
import '../providers/home_providers.dart';

class CategoryItemsScreen extends ConsumerWidget {
  final String categoryId;
  final String categoryName;

  const CategoryItemsScreen({
    super.key,
    required this.categoryId,
    required this.categoryName,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final itemsAsync = ref.watch(
      categoryMenuItemsProvider((
        categoryId: categoryId,
        categoryName: categoryName,
      )),
    );
    final restaurant = ref.watch(homeRestaurantProvider).valueOrNull;
    final restaurants = ref.watch(nearbyRestaurantsProvider).valueOrNull ?? [];
    final scaffoldBg = isDark ? const Color(0xFF1A1A1A) : Colors.grey.shade50;

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        backgroundColor: theme.colorScheme.surface,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              categoryName,
              style: AppTextStyles.titleLarge().copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(
              restaurant?.name ?? 'Available items',
              style: AppTextStyles.labelSmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
              ),
            ),
          ],
        ),
      ),
      body: itemsAsync.when(
        data: (items) {
          if (items.isEmpty) {
            return Center(
              child: Padding(
                padding: EdgeInsets.all(32.w),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.no_food_outlined,
                      size: 56.sp,
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
                    ),
                    SizedBox(height: 12.h),
                    Text(
                      'No items in $categoryName',
                      style: AppTextStyles.titleMedium().copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 6.h),
                    Text(
                      'Try another category or search for a dish.',
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.55,
                        ),
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            );
          }

          return ListView.builder(
            padding: EdgeInsets.fromLTRB(12.w, 12.h, 12.w, 100.h),
            itemCount: items.length,
            itemBuilder: (context, index) {
              final item = items[index];
              final itemRestaurant =
                  _restaurantForItem(item, restaurants) ?? restaurant;
              final restaurantId = item.restaurantId ?? itemRestaurant?.id;
              return Padding(
                padding: EdgeInsets.only(bottom: 12.h),
                child: MenuItemCard(
                  item: item,
                  onTap: restaurantId == null
                      ? null
                      : () {
                          _openMenuItemSheet(
                            context: context,
                            item: item,
                            restaurantId: restaurantId,
                            restaurantName:
                                itemRestaurant?.name ?? 'Restaurant',
                          );
                        },
                ),
              );
            },
          );
        },
        loading: () =>
            Center(child: CircularProgressIndicator(color: theme.primaryColor)),
        error: (_, __) => Center(
          child: Padding(
            padding: EdgeInsets.all(32.w),
            child: Text(
              'Failed to load $categoryName items',
              style: AppTextStyles.bodyMedium(),
              textAlign: TextAlign.center,
            ),
          ),
        ),
      ),
    );
  }

  Restaurant? _restaurantForItem(MenuItem item, List<Restaurant> restaurants) {
    final restaurantId = item.restaurantId;
    if (restaurantId == null) return null;
    for (final restaurant in restaurants) {
      if (restaurant.id == restaurantId) return restaurant;
    }
    return null;
  }

  void _openMenuItemSheet({
    required BuildContext context,
    required MenuItem item,
    required String restaurantId,
    required String restaurantName,
  }) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => MenuItemBottomSheet(
        item: item,
        restaurantId: restaurantId,
        restaurantName: restaurantName,
      ),
    );
  }
}
