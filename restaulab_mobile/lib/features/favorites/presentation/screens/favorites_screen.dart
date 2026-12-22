import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/favorites_providers.dart';

/// Favorites Screen - User's favorite menu items
class FavoritesScreen extends ConsumerStatefulWidget {
  const FavoritesScreen({super.key});

  @override
  ConsumerState<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends ConsumerState<FavoritesScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(favoritesNotifierProvider.notifier).loadFavorites();
    });
  }

  @override
  Widget build(BuildContext context) {
    final favState = ref.watch(favoritesNotifierProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Favourite Items')),
      body: favState.isLoading
          ? const Center(child: CircularProgressIndicator())
          : favState.items.isEmpty
          ? const AppEmptyState(
              icon: Icons.favorite_border,
              title: 'No favorite items',
              subtitle: 'Tap the heart icon on menu items to add them here',
            )
          : RefreshIndicator(
              onRefresh: () =>
                  ref.read(favoritesNotifierProvider.notifier).loadFavorites(),
              child: ListView.builder(
                padding: EdgeInsets.all(16.w),
                itemCount: favState.items.length,
                itemBuilder: (context, index) {
                  final item = favState.items[index];
                  final restaurantId = item['restaurantId']?.toString();
                  return _FavoriteItemCard(
                    item: item,
                    onRemove: () {
                      final itemId = item['id'] as String;
                      ref
                          .read(favoritesNotifierProvider.notifier)
                          .toggleItemFavorite(itemId);
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            '${item['name']} removed from favorites',
                          ),
                        ),
                      );
                    },
                    onTap: restaurantId == null || restaurantId.isEmpty
                        ? () {}
                        : () => context.push('/restaurant/$restaurantId'),
                  );
                },
              ),
            ),
    );
  }
}

class _FavoriteItemCard extends StatelessWidget {
  final Map<String, dynamic> item;
  final VoidCallback onRemove;
  final VoidCallback onTap;

  const _FavoriteItemCard({
    required this.item,
    required this.onRemove,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isVeg = item['isVeg'] as bool? ?? true;
    final imageUrl = item['imageUrl'] as String?;
    final name = item['name']?.toString() ?? 'Menu item';
    final restaurantName =
        item['restaurant']?.toString() ?? item['restaurantName']?.toString();
    final price = (item['price'] as num?)?.toDouble() ?? 0;

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          padding: EdgeInsets.all(12.w),
          decoration: BoxDecoration(
            border: Border.all(color: theme.dividerColor),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Row(
            children: [
              // Image
              ClipRRect(
                borderRadius: BorderRadius.circular(8.r),
                child: Container(
                  width: 70.w,
                  height: 70.w,
                  color: Colors.grey.shade200,
                  child: imageUrl != null && imageUrl.isNotEmpty
                      ? Image.network(
                          imageUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) =>
                              const Icon(Icons.fastfood, color: Colors.grey),
                        )
                      : const Icon(Icons.fastfood, color: Colors.grey),
                ),
              ),
              SizedBox(width: 12.w),
              // Details
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: EdgeInsets.all(2.w),
                          decoration: BoxDecoration(
                            border: Border.all(
                              color: isVeg ? Colors.green : Colors.red,
                              width: 2,
                            ),
                          ),
                          child: Icon(
                            Icons.circle,
                            size: 8.w,
                            color: isVeg ? Colors.green : Colors.red,
                          ),
                        ),
                        SizedBox(width: 8.w),
                        Expanded(
                          child: Text(
                            name,
                            style: AppTextStyles.titleMedium(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 4.h),
                    if (restaurantName != null &&
                        restaurantName.isNotEmpty) ...[
                      Text(
                        restaurantName,
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.6,
                          ),
                        ),
                      ),
                      SizedBox(height: 4.h),
                    ],
                    SizedBox(height: 4.h),
                    Text(
                      '₹${price.toStringAsFixed(0)}',
                      style: AppTextStyles.labelLarge(
                        color: theme.colorScheme.primary,
                      ),
                    ),
                  ],
                ),
              ),
              // Remove Button
              IconButton(
                onPressed: onRemove,
                icon: Icon(Icons.favorite, color: Colors.red, size: 24.w),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
