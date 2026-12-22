import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../providers/home_providers.dart';

class AllCategoriesScreen extends ConsumerWidget {
  const AllCategoriesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    // We can use the existing search query state or a local one.
    // Using a local state for the search bar in this screen is safer
    // to not filter the Home Screen behind it.
    final searchQuery = ref.watch(_localCategorySearchProvider);

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        backgroundColor: theme.scaffoldBackgroundColor.withValues(alpha: 0.95),
        elevation: 0,
        scrolledUnderElevation: 0,
        bottom: PreferredSize(
          preferredSize: Size.fromHeight(1.h),
          child: Container(
            color: theme.dividerColor.withValues(alpha: 0.1),
            height: 1.h,
          ),
        ),
        leading: IconButton(
          icon: Container(
            width: 40.w,
            height: 40.w,
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              shape: BoxShape.circle,
              border: Border.all(
                color: theme.dividerColor.withValues(alpha: 0.1),
              ),
            ),
            child: Icon(Icons.arrow_back, color: theme.colorScheme.onSurface),
          ),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          'All Categories',
          style: AppTextStyles.titleLarge().copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        actions: [
          Padding(
            padding: EdgeInsets.only(right: 16.w),
            child: Container(
              width: 40.w,
              height: 40.w,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                shape: BoxShape.circle,
                border: Border.all(
                  color: theme.dividerColor.withValues(alpha: 0.1),
                ),
              ),
              child: IconButton(
                icon: Icon(Icons.search, color: theme.colorScheme.onSurface),
                onPressed: () {},
              ),
            ),
          ),
        ],
      ),
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 24.h),
              child: _buildSearchBar(context, ref, isDark),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 100.h),
            sliver: Consumer(
              builder: (context, ref, _) {
                final categoriesResult = ref.watch(categoriesProvider);

                return categoriesResult.when(
                  data: (categories) {
                    final filteredCategories = categories.where((cat) {
                      return cat.name.toLowerCase().contains(
                        searchQuery.toLowerCase(),
                      );
                    }).toList();

                    if (filteredCategories.isEmpty) {
                      return SliverToBoxAdapter(
                        child: Center(
                          child: Padding(
                            padding: EdgeInsets.all(32.w),
                            child: Text(
                              'No categories found',
                              style: AppTextStyles.bodyLarge(
                                color: theme.colorScheme.onSurface.withValues(
                                  alpha: 0.5,
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }

                    return SliverGrid(
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        mainAxisSpacing: 16.h,
                        crossAxisSpacing: 16.w,
                        childAspectRatio: 0.85,
                      ),
                      delegate: SliverChildBuilderDelegate((context, index) {
                        final category = filteredCategories[index];
                        final isSelected =
                            ref.watch(selectedCategoryIdProvider) ==
                            category.id;

                        return GestureDetector(
                          onTap: () {
                            context.pushNamed(
                              RouteNames.categoryItems,
                              pathParameters: {'id': category.id},
                              queryParameters: {'name': category.name},
                            );
                          },
                          child: Container(
                            padding: EdgeInsets.all(16.w),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.surface,
                              borderRadius: BorderRadius.circular(24.r),
                              border: Border.all(
                                color: isSelected
                                    ? theme.primaryColor
                                    : theme.dividerColor.withValues(alpha: 0.1),
                                width: isSelected ? 2 : 1,
                              ),
                              boxShadow: theme.brightness == Brightness.light
                                  ? [
                                      BoxShadow(
                                        color: Colors.black.withValues(
                                          alpha: 0.05,
                                        ),
                                        blurRadius: 4,
                                        offset: const Offset(0, 1),
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Container(
                                  width: 96.w,
                                  height: 96.w,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: isDark
                                        ? Colors.grey.shade800
                                        : Colors.orange.shade50,
                                    border: Border.all(
                                      color: isDark
                                          ? Colors.grey.shade800
                                          : Colors.orange.shade50,
                                      width: 4.w,
                                    ),
                                    image:
                                        category.imageUrl != null &&
                                            category.imageUrl!.isNotEmpty
                                        ? DecorationImage(
                                            image: NetworkImage(
                                              category.imageUrl!,
                                            ),
                                            fit: BoxFit.cover,
                                          )
                                        : null,
                                  ),
                                  child:
                                      category.imageUrl == null ||
                                          category.imageUrl!.isEmpty
                                      ? Center(
                                          child: Text(
                                            category.icon,
                                            style: TextStyle(fontSize: 48.sp),
                                          ),
                                        )
                                      : null,
                                ),
                                SizedBox(height: 12.h),
                                Text(
                                  category.name,
                                  style: AppTextStyles.titleMedium().copyWith(
                                    fontWeight: FontWeight.bold,
                                  ),
                                  textAlign: TextAlign.center,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                SizedBox(height: 4.h),
                                // Mock item count for now since the backend model doesn't supply it
                                Container(
                                  padding: EdgeInsets.symmetric(
                                    horizontal: 8.w,
                                    vertical: 2.h,
                                  ),
                                  decoration: BoxDecoration(
                                    color: theme.primaryColor.withValues(
                                      alpha: 0.1,
                                    ),
                                    borderRadius: BorderRadius.circular(12.r),
                                  ),
                                  child: Text(
                                    'View Items',
                                    style: AppTextStyles.labelSmall(
                                      color: theme.primaryColor,
                                    ).copyWith(fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      }, childCount: filteredCategories.length),
                    );
                  },
                  loading: () => const SliverToBoxAdapter(
                    child: Center(child: CircularProgressIndicator()),
                  ),
                  error: (err, stack) => SliverToBoxAdapter(
                    child: Center(child: Text('Error loading categories')),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchBar(BuildContext context, WidgetRef ref, bool isDark) {
    final theme = Theme.of(context);

    return Container(
      height: 40.h,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(color: theme.dividerColor.withValues(alpha: 0.1)),
        boxShadow: !isDark
            ? [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 4,
                  offset: const Offset(0, 1),
                ),
              ]
            : null,
      ),
      child: TextField(
        onChanged: (value) =>
            ref.read(_localCategorySearchProvider.notifier).state = value,
        decoration: InputDecoration(
          hintText: 'Find a category...',
          hintStyle: AppTextStyles.bodyMedium(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
          ).copyWith(fontWeight: FontWeight.w500),
          prefixIcon: Icon(
            Icons.search,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
            size: 20.sp,
          ),
          border: InputBorder.none,
          contentPadding: EdgeInsets.symmetric(vertical: 8.h),
        ),
      ),
    );
  }
}

final _localCategorySearchProvider = StateProvider.autoDispose<String>(
  (ref) => '',
);
