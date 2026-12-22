import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../providers/home_providers.dart';

class OutletSelectionSheet extends ConsumerWidget {
  const OutletSelectionSheet({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final restaurantsAsync = ref.watch(nearbyRestaurantsProvider);
    final selectedId = ref.watch(selectedRestaurantIdProvider);

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 24.h),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Switch Outlet',
                style: AppTextStyles.headlineSmall(),
              ),
              IconButton(
                onPressed: () => context.pop(),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
          SizedBox(height: 8.h),
          Text(
            'Select a different outlet to view their specific menu and offers.',
            style: AppTextStyles.bodyMedium(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          SizedBox(height: 24.h),
          restaurantsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (err, _) => Center(child: Text('Error: $err')),
            data: (restaurants) {
              if (restaurants.isEmpty) {
                return Center(
                  child: Padding(
                    padding: EdgeInsets.all(20.w),
                    child: Text('No other outlets found nearby.'),
                  ),
                );
              }

              return ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: restaurants.length,
                separatorBuilder: (context, index) => SizedBox(height: 12.h),
                itemBuilder: (context, index) {
                  final r = restaurants[index];
                  final isSelected = selectedId == r.id || (selectedId == null && index == 0);

                  return InkWell(
                    onTap: () {
                      ref.read(selectedRestaurantIdProvider.notifier).state = r.id;
                      // Reset category filter when switching outlet
                      ref.read(selectedCategoryIdProvider.notifier).state = null;
                      context.pop();
                    },
                    borderRadius: BorderRadius.circular(16.r),
                    child: Container(
                      padding: EdgeInsets.all(16.w),
                      decoration: BoxDecoration(
                        border: Border.all(
                          color: isSelected
                              ? theme.primaryColor
                              : theme.dividerColor.withValues(alpha: 0.1),
                          width: isSelected ? 2.w : 1.w,
                        ),
                        borderRadius: BorderRadius.circular(16.r),
                        color: isSelected
                            ? theme.primaryColor.withValues(alpha: 0.05)
                            : Colors.transparent,
                      ),
                      child: Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8.r),
                            child: Image.network(
                              r.imageUrl,
                              width: 60.w,
                              height: 60.w,
                              fit: BoxFit.cover,
                            ),
                          ),
                          SizedBox(width: 16.w),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  r.name,
                                  style: AppTextStyles.labelLarge(
                                    fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                                  ),
                                ),
                                SizedBox(height: 4.h),
                                Text(
                                  '${r.distance} • ${r.cuisine}',
                                  style: AppTextStyles.bodySmall(
                                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (isSelected)
                            Icon(
                              Icons.check_circle,
                              color: theme.primaryColor,
                              size: 24.sp,
                            ),
                        ],
                      ),
                    ),
                  );
                },
              );
            },
          ),
          SizedBox(height: 16.h),
        ],
      ),
    );
  }
}
