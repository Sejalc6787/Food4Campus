import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../providers/restaurant_providers.dart';
import '../widgets/menu_item_card.dart';
import 'restaurant_detail_screen.dart';

class RestaurantSearchScreen extends ConsumerStatefulWidget {
  final String restaurantId;

  const RestaurantSearchScreen({super.key, required this.restaurantId});

  @override
  ConsumerState<RestaurantSearchScreen> createState() =>
      _RestaurantSearchScreenState();
}

class _RestaurantSearchScreenState
    extends ConsumerState<RestaurantSearchScreen> {
  final TextEditingController _searchController = TextEditingController();

  final List<String> _recentSearches = [
    'Chicken Biryani',
    'Butter Naan',
    'Paneer Tikka',
  ];

  final List<String> _popularTags = [
    'Paneer Tikka',
    'Butter Chicken',
    'Dal Makhani',
    'Mutton Rogan Josh',
    'Lassi',
    'Tandoori Roti',
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    final bgColor = theme.scaffoldBackgroundColor;
    final cardColor = isDark ? theme.colorScheme.surface : Colors.white;

    final restaurantAsync = ref.watch(
      restaurantDetailProvider(widget.restaurantId),
    );
    final query = ref.watch(restaurantSearchQueryProvider);
    final searchResultsAsync = ref.watch(
      restaurantSearchResultsProvider(widget.restaurantId),
    );

    String placeholderName = 'Restaurant';
    if (restaurantAsync.value != null) {
      placeholderName = restaurantAsync.value!.name;
    }

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        child: Column(
          children: [
            // Header Search Bar
            Container(
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
              decoration: BoxDecoration(
                color: cardColor,
                border: Border(
                  bottom: BorderSide(
                    color: theme.dividerColor.withValues(alpha: 0.5),
                  ),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 40.w,
                    height: 40.w,
                    decoration: BoxDecoration(
                      color: isDark
                          ? Colors.grey.shade800
                          : Colors.grey.shade100,
                      shape: BoxShape.circle,
                    ),
                    child: IconButton(
                      icon: const Icon(Icons.arrow_back),
                      color: theme.colorScheme.onSurface,
                      onPressed: () => context.pop(),
                      padding: EdgeInsets.zero,
                    ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Container(
                      height: 48.h,
                      decoration: BoxDecoration(
                        color: isDark
                            ? Colors.grey.shade900
                            : Colors.grey.shade50,
                        borderRadius: BorderRadius.circular(100.r),
                        border: Border.all(
                          color: theme.dividerColor.withValues(alpha: 0.5),
                        ),
                      ),
                      child: Row(
                        children: [
                          SizedBox(width: 16.w),
                          Icon(
                            Icons.search,
                            color: theme.primaryColor,
                            size: 20.sp,
                          ),
                          SizedBox(width: 12.w),
                          Expanded(
                            child: TextField(
                              controller: _searchController,
                              style: AppTextStyles.bodyMedium().copyWith(
                                fontWeight: FontWeight.w500,
                              ),
                              decoration: InputDecoration(
                                hintText: 'Search in $placeholderName',
                                hintStyle: AppTextStyles.bodyMedium(
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.4,
                                  ),
                                ),
                                border: InputBorder.none,
                                isDense: true,
                              ),
                              onChanged: (val) {
                                ref
                                        .read(
                                          restaurantSearchQueryProvider
                                              .notifier,
                                        )
                                        .state =
                                    val;
                              },
                              onSubmitted: (val) {
                                // Add logic for submitting search result
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),

            Expanded(
              child: query.isEmpty
                  ? SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Recent Searches
                          Padding(
                            padding: EdgeInsets.fromLTRB(
                              24.w,
                              24.h,
                              24.w,
                              16.h,
                            ),
                            child: Text(
                              'RECENT SEARCHES',
                              style:
                                  AppTextStyles.labelSmall(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.5),
                                  ).copyWith(
                                    fontWeight: FontWeight.bold,
                                    letterSpacing: 1.2,
                                  ),
                            ),
                          ),

                          ..._recentSearches.map(
                            (item) => InkWell(
                              onTap: () {
                                _searchController.text = item;
                                ref
                                        .read(
                                          restaurantSearchQueryProvider
                                              .notifier,
                                        )
                                        .state =
                                    item;
                              },
                              child: Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 24.w,
                                  vertical: 12.h,
                                ),
                                child: Row(
                                  children: [
                                    Icon(
                                      Icons.history,
                                      color: theme.colorScheme.onSurface
                                          .withValues(alpha: 0.4),
                                      size: 20.sp,
                                    ),
                                    SizedBox(width: 16.w),
                                    Expanded(
                                      child: Text(
                                        item,
                                        style: AppTextStyles.bodyMedium()
                                            .copyWith(
                                              fontWeight: FontWeight.w500,
                                            ),
                                      ),
                                    ),
                                    Icon(
                                      Icons.arrow_forward_ios,
                                      color: theme.colorScheme.onSurface
                                          .withValues(alpha: 0.2),
                                      size: 12.sp,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),

                          SizedBox(height: 16.h),

                          // Popular Tags
                          Padding(
                            padding: EdgeInsets.fromLTRB(
                              24.w,
                              24.h,
                              24.w,
                              16.h,
                            ),
                            child: Text(
                              'POPULAR ON ${placeholderName.toUpperCase()}',
                              style:
                                  AppTextStyles.labelSmall(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.5),
                                  ).copyWith(
                                    fontWeight: FontWeight.bold,
                                    letterSpacing: 1.2,
                                  ),
                            ),
                          ),

                          Padding(
                            padding: EdgeInsets.symmetric(horizontal: 24.w),
                            child: Wrap(
                              spacing: 8.w,
                              runSpacing: 12.h,
                              children: _popularTags
                                  .map(
                                    (tag) => InkWell(
                                      onTap: () {
                                        _searchController.text = tag;
                                        ref
                                                .read(
                                                  restaurantSearchQueryProvider
                                                      .notifier,
                                                )
                                                .state =
                                            tag;
                                      },
                                      borderRadius: BorderRadius.circular(12.r),
                                      child: Container(
                                        padding: EdgeInsets.symmetric(
                                          horizontal: 16.w,
                                          vertical: 8.h,
                                        ),
                                        decoration: BoxDecoration(
                                          color: cardColor,
                                          borderRadius: BorderRadius.circular(
                                            12.r,
                                          ),
                                          border: Border.all(
                                            color: theme.dividerColor
                                                .withValues(alpha: 0.5),
                                          ),
                                        ),
                                        child: Text(
                                          tag,
                                          style: AppTextStyles.labelMedium()
                                              .copyWith(
                                                fontWeight: FontWeight.w600,
                                              ),
                                        ),
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                          ),
                        ],
                      ),
                    )
                  : searchResultsAsync.when(
                      data: (results) {
                        if (results.isEmpty) {
                          return Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.search_off,
                                  size: 64.w,
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.3,
                                  ),
                                ),
                                SizedBox(height: 16.h),
                                Text(
                                  'No items found',
                                  style: AppTextStyles.titleMedium(),
                                ),
                              ],
                            ),
                          );
                        }
                        return ListView.builder(
                          padding: EdgeInsets.only(
                            top: 12.h,
                            left: 12.w,
                            right: 12.w,
                            bottom: 40.h,
                          ),
                          itemCount: results.length,
                          itemBuilder: (context, index) {
                            final item = results[index];
                            return Padding(
                              padding: EdgeInsets.only(bottom: 12.h),
                              child: MenuItemCard(
                                item: item,
                                onTap: () {
                                  showModalBottomSheet(
                                    context: context,
                                    isScrollControlled: true,
                                    backgroundColor: Colors.transparent,
                                    builder: (_) => MenuItemBottomSheet(
                                      item: item,
                                      restaurantId: widget.restaurantId,
                                      restaurantName: placeholderName,
                                    ),
                                  );
                                },
                              ),
                            );
                          },
                        );
                      },
                      loading: () =>
                          const Center(child: CircularProgressIndicator()),
                      error: (_, __) =>
                          const Center(child: Text('Search failed')),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
