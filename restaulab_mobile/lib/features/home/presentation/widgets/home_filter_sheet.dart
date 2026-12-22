import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../providers/home_providers.dart';

class HomeFilterSheet extends ConsumerWidget {
  const HomeFilterSheet({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);

    final vegFilter = ref.watch(vegFilterProvider);
    final selectedCategoryId = ref.watch(selectedCategoryIdProvider);
    final categoriesAsync = ref.watch(categoriesProvider);

    return Container(
      padding: EdgeInsets.fromLTRB(20.w, 20.h, 20.w, 40.h),
      decoration: BoxDecoration(
        color: theme.scaffoldBackgroundColor,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Filters',
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              TextButton(
                onPressed: () {
                  ref.read(vegFilterProvider.notifier).state = 0;
                  ref.read(selectedCategoryIdProvider.notifier).state = null;
                  ref.read(under200FilterProvider.notifier).state = false;
                  ref.read(noPackagingChargesFilterProvider.notifier).state =
                      false;
                  ref.read(offersOnlyFilterProvider.notifier).state = false;
                  ref.read(homeSearchQueryProvider.notifier).state = '';
                },
                child: Text(
                  'Reset All',
                  style: AppTextStyles.labelLarge(
                    color: theme.primaryColor,
                  ).copyWith(fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          SizedBox(height: 24.h),

          // Veg/Non-Veg Section
          Text(
            'DIETARY PREFERENCE',
            style: AppTextStyles.labelSmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ).copyWith(fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          SizedBox(height: 12.h),
          Row(
            children: [
              _FilterToggleChip(
                label: 'All',
                isSelected: vegFilter == 0,
                onTap: () => ref.read(vegFilterProvider.notifier).state = 0,
              ),
              SizedBox(width: 12.w),
              _FilterToggleChip(
                label: 'Veg',
                isSelected: vegFilter == 1,
                isVeg: true,
                onTap: () => ref.read(vegFilterProvider.notifier).state = 1,
              ),
              SizedBox(width: 12.w),
              _FilterToggleChip(
                label: 'Non-Veg',
                isSelected: vegFilter == 2,
                isNonVeg: true,
                onTap: () => ref.read(vegFilterProvider.notifier).state = 2,
              ),
            ],
          ),
          SizedBox(height: 32.h),

          Text(
            'QUICK FILTERS',
            style: AppTextStyles.labelSmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ).copyWith(fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          SizedBox(height: 12.h),
          Wrap(
            spacing: 12.w,
            runSpacing: 12.h,
            children: [
              _FilterToggleChip(
                label: 'Under ₹200',
                isSelected: ref.watch(under200FilterProvider),
                onTap: () {
                  final current = ref.read(under200FilterProvider);
                  ref.read(under200FilterProvider.notifier).state = !current;
                },
              ),
              _FilterToggleChip(
                label: 'No packaging charges',
                isSelected: ref.watch(noPackagingChargesFilterProvider),
                onTap: () {
                  final current = ref.read(noPackagingChargesFilterProvider);
                  ref.read(noPackagingChargesFilterProvider.notifier).state =
                      !current;
                },
              ),
              _FilterToggleChip(
                label: 'Offers',
                isSelected: ref.watch(offersOnlyFilterProvider),
                onTap: () {
                  final current = ref.read(offersOnlyFilterProvider);
                  ref.read(offersOnlyFilterProvider.notifier).state = !current;
                },
              ),
            ],
          ),

          SizedBox(height: 32.h),

          // Categories Section
          Text(
            'CATEGORIES',
            style: AppTextStyles.labelSmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ).copyWith(fontWeight: FontWeight.bold, letterSpacing: 1.2),
          ),
          SizedBox(height: 12.h),
          categoriesAsync.when(
            data: (categories) => Wrap(
              spacing: 12.w,
              runSpacing: 12.h,
              children: [
                _FilterToggleChip(
                  label: 'All Categories',
                  isSelected: selectedCategoryId == null,
                  onTap: () =>
                      ref.read(selectedCategoryIdProvider.notifier).state =
                          null,
                ),
                ...categories.map((cat) {
                  final categoryKey = cat.name.trim().toLowerCase().replaceAll(
                    RegExp(r'[^a-z0-9]+'),
                    '-',
                  );
                  return _FilterToggleChip(
                    label: cat.name,
                    isSelected: selectedCategoryId == categoryKey,
                    onTap: () =>
                        ref.read(selectedCategoryIdProvider.notifier).state =
                            categoryKey,
                  );
                }),
              ],
            ),
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (_, __) => const Text('Failed to load categories'),
          ),

          SizedBox(height: 32.h),

          // Apply Button
          SizedBox(
            width: double.infinity,
            height: 54.h,
            child: ElevatedButton(
              onPressed: () => Navigator.pop(context),
              style: ElevatedButton.styleFrom(
                backgroundColor: theme.primaryColor,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12.r),
                ),
                elevation: 0,
              ),
              child: Text(
                'Apply Filters',
                style: AppTextStyles.titleMedium(
                  color: Colors.white,
                ).copyWith(fontWeight: FontWeight.bold),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterToggleChip extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;
  final bool isVeg;
  final bool isNonVeg;

  const _FilterToggleChip({
    required this.label,
    required this.isSelected,
    required this.onTap,
    this.isVeg = false,
    this.isNonVeg = false,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    Color activeColor = theme.primaryColor;
    if (isVeg) activeColor = Colors.green.shade600;
    if (isNonVeg) activeColor = Colors.red.shade600;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
        decoration: BoxDecoration(
          color: isSelected
              ? activeColor.withValues(alpha: 0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(100.r),
          border: Border.all(
            color: isSelected
                ? activeColor
                : theme.dividerColor.withValues(alpha: 0.5),
            width: isSelected ? 1.5 : 1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (isVeg || isNonVeg) ...[
              Container(
                width: 10.w,
                height: 10.w,
                decoration: BoxDecoration(
                  border: Border.all(color: activeColor),
                  borderRadius: BorderRadius.circular(2.r),
                ),
                child: Center(
                  child: Container(
                    width: 5.w,
                    height: 5.w,
                    decoration: BoxDecoration(
                      color: activeColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
              ),
              SizedBox(width: 8.w),
            ],
            Text(
              label,
              style: AppTextStyles.bodyMedium().copyWith(
                color: isSelected ? activeColor : theme.colorScheme.onSurface,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
