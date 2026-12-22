import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/restaurant_model.dart';
import '../providers/search_providers.dart';
import '../providers/home_providers.dart';
import '../../../restaurant/data/models/menu_item_model.dart';
import '../../../restaurant/presentation/screens/restaurant_detail_screen.dart';
import '../../../restaurant/presentation/widgets/menu_item_card.dart';

class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen>
    with SingleTickerProviderStateMixin {
  final _searchController = TextEditingController();
  final _focusNode = FocusNode();
  late AnimationController _animController;
  late Animation<double> _fadeAnim;

  @override
  void initState() {
    super.initState();
    _focusNode.requestFocus();

    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 350),
    );
    _fadeAnim = CurvedAnimation(parent: _animController, curve: Curves.easeOut);
    _animController.forward();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final initialQuery = ref.read(searchScreenQueryProvider);
      if (initialQuery.isNotEmpty) {
        _searchController.text = initialQuery;
      }
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _focusNode.dispose();
    _animController.dispose();
    super.dispose();
  }

  void _submitSearch(String query) {
    final normalizedQuery = query.trim();
    if (normalizedQuery.isNotEmpty) {
      ref.read(recentSearchesProvider.notifier).addSearch(normalizedQuery);
      MetaAppEventsService.logSearch(normalizedQuery);
    }
  }

  void _setQuery(String query) {
    _searchController.text = query;
    _searchController.selection = TextSelection.collapsed(offset: query.length);
    ref.read(searchScreenQueryProvider.notifier).state = query;
    _submitSearch(query);
  }

  void _openMenuItemSheet({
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

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final scaffoldBg = isDark
        ? const Color(0xFF121212)
        : const Color(0xFFF7F7F9);

    final query = ref.watch(searchScreenQueryProvider);

    return Scaffold(
      backgroundColor: scaffoldBg,
      body: SafeArea(
        child: FadeTransition(
          opacity: _fadeAnim,
          child: Column(
            children: [
              // ── Search Header ──
              _buildSearchHeader(theme, isDark, query),

              // ── Filter Chips ──
              _buildFilterRow(theme),

              // ── Body ──
              Expanded(
                child: query.isEmpty
                    ? _buildIdleState(theme, isDark)
                    : _buildSearchResults(theme),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  SEARCH HEADER
  // ═══════════════════════════════════════════════════════════════════════════

  Widget _buildSearchHeader(ThemeData theme, bool isDark, String query) {
    return Container(
      padding: EdgeInsets.fromLTRB(8.w, 8.h, 16.w, 12.h),
      decoration: BoxDecoration(
        color: isDark ? theme.colorScheme.surface : Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          IconButton(
            icon: Icon(Icons.arrow_back, size: 22.sp),
            onPressed: () {
              // Reset query on exit so it doesn't persist
              ref.read(searchScreenQueryProvider.notifier).state = '';
              if (context.canPop()) {
                context.pop();
              } else {
                context.goNamed(RouteNames.home);
              }
            },
          ),
          Expanded(
            child: Container(
              height: 40.h,
              decoration: BoxDecoration(
                color: isDark ? Colors.grey.shade900 : const Color(0xFFF2F3F5),
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: TextField(
                controller: _searchController,
                focusNode: _focusNode,
                style: AppTextStyles.bodyMedium(),
                textInputAction: TextInputAction.search,
                onSubmitted: _submitSearch,
                decoration: InputDecoration(
                  hintText: 'Search dishes, categories...',
                  hintStyle: AppTextStyles.bodyMedium(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.35),
                  ),
                  border: InputBorder.none,
                  prefixIcon: Padding(
                    padding: EdgeInsets.only(left: 12.w, right: 8.w),
                    child: Icon(
                      Icons.search_rounded,
                      color: theme.primaryColor,
                      size: 20.sp,
                    ),
                  ),
                  prefixIconConstraints: BoxConstraints(
                    minWidth: 40.w,
                    minHeight: 20.h,
                  ),
                  suffixIcon: query.isNotEmpty
                      ? IconButton(
                          icon: Icon(
                            Icons.close_rounded,
                            size: 18.sp,
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.4,
                            ),
                          ),
                          onPressed: () {
                            _searchController.clear();
                            ref.read(searchScreenQueryProvider.notifier).state =
                                '';
                          },
                        )
                      : null,
                  contentPadding: EdgeInsets.symmetric(vertical: 9.h),
                ),
                onChanged: (value) {
                  ref.read(searchScreenQueryProvider.notifier).state = value;
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  FILTER CHIPS ROW
  // ═══════════════════════════════════════════════════════════════════════════

  Widget _buildFilterRow(ThemeData theme) {
    final vegOn = ref.watch(searchVegFilterProvider);
    final ratingOn = ref.watch(searchRatingFilterProvider);
    final spicyOn = ref.watch(searchSpicyFilterProvider);

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 10.h),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            _chip(
              theme,
              label: 'Veg',
              icon: Icons.eco_rounded,
              isActive: vegOn,
              activeColor: Colors.green,
              onTap: () =>
                  ref.read(searchVegFilterProvider.notifier).state = !vegOn,
            ),
            SizedBox(width: 8.w),
            _chip(
              theme,
              label: 'Rating 4.0+',
              icon: Icons.star_rounded,
              isActive: ratingOn,
              activeColor: Colors.amber.shade700,
              onTap: () => ref.read(searchRatingFilterProvider.notifier).state =
                  !ratingOn,
            ),
            SizedBox(width: 8.w),
            _chip(
              theme,
              label: 'Spicy',
              icon: Icons.local_fire_department_rounded,
              isActive: spicyOn,
              activeColor: Colors.deepOrange,
              onTap: () =>
                  ref.read(searchSpicyFilterProvider.notifier).state = !spicyOn,
            ),
          ],
        ),
      ),
    );
  }

  Widget _chip(
    ThemeData theme, {
    required String label,
    required IconData icon,
    required bool isActive,
    required Color activeColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 7.h),
        decoration: BoxDecoration(
          color: isActive
              ? activeColor.withValues(alpha: 0.12)
              : theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(100.r),
          border: Border.all(
            color: isActive
                ? activeColor
                : theme.dividerColor.withValues(alpha: 0.2),
            width: 1.2,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 15.sp,
              color: isActive
                  ? activeColor
                  : theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ),
            SizedBox(width: 6.w),
            Text(
              label,
              style: AppTextStyles.labelSmall().copyWith(
                fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
                color: isActive
                    ? activeColor
                    : theme.colorScheme.onSurface.withValues(alpha: 0.7),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  IDLE STATE (no query)
  // ═══════════════════════════════════════════════════════════════════════════

  Widget _buildIdleState(ThemeData theme, bool isDark) {
    final recentSearches = ref.watch(recentSearchesProvider);
    final categoriesAsync = ref.watch(categoriesProvider);

    return ListView(
      padding: EdgeInsets.only(bottom: 48.h),
      children: [
        // ── Recent Searches ──
        if (recentSearches.isNotEmpty) ...[
          _sectionHeader(
            theme,
            title: 'Recent Searches',
            trailing: GestureDetector(
              onTap: () => ref.read(recentSearchesProvider.notifier).clearAll(),
              child: Text(
                'Clear All',
                style: AppTextStyles.labelSmall(
                  color: theme.primaryColor,
                ).copyWith(fontWeight: FontWeight.w600),
              ),
            ),
          ),
          ...recentSearches.take(5).map((s) => _recentTile(theme, s)),
          SizedBox(height: 8.h),
          Divider(
            height: 1,
            indent: 16.w,
            endIndent: 16.w,
            color: theme.dividerColor.withValues(alpha: 0.15),
          ),
        ],

        // ── Quick Category Links ──
        categoriesAsync.when(
          data: (categories) {
            if (categories.isEmpty) return const SizedBox();
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _sectionHeader(theme, title: 'Browse by Category'),
                SizedBox(
                  height: 100.h,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: EdgeInsets.symmetric(horizontal: 16.w),
                    itemCount: categories.length,
                    separatorBuilder: (_, __) => SizedBox(width: 12.w),
                    itemBuilder: (context, index) {
                      final cat = categories[index];
                      return GestureDetector(
                        onTap: () {
                          context.pushNamed(
                            RouteNames.categoryItems,
                            pathParameters: {'id': cat.id},
                            queryParameters: {'name': cat.name},
                          );
                        },
                        child: SizedBox(
                          width: 76.w,
                          child: Column(
                            children: [
                              Container(
                                width: 56.w,
                                height: 56.w,
                                decoration: BoxDecoration(
                                  color: Color(
                                    int.parse('0xFF${cat.color}'),
                                  ).withValues(alpha: 0.25),
                                  borderRadius: BorderRadius.circular(16.r),
                                ),
                                child: cat.imageUrl != null
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(
                                          16.r,
                                        ),
                                        child: CachedNetworkImage(
                                          imageUrl: cat.imageUrl!,
                                          fit: BoxFit.cover,
                                          placeholder: (_, __) => Center(
                                            child: Icon(
                                              Icons.restaurant,
                                              size: 22.sp,
                                              color: theme.primaryColor
                                                  .withValues(alpha: 0.5),
                                            ),
                                          ),
                                          errorWidget: (_, __, ___) => Center(
                                            child: Icon(
                                              Icons.restaurant,
                                              size: 22.sp,
                                              color: theme.primaryColor
                                                  .withValues(alpha: 0.5),
                                            ),
                                          ),
                                        ),
                                      )
                                    : Center(
                                        child: Icon(
                                          Icons.restaurant,
                                          size: 22.sp,
                                          color: theme.primaryColor.withValues(
                                            alpha: 0.5,
                                          ),
                                        ),
                                      ),
                              ),
                              SizedBox(height: 6.h),
                              Text(
                                cat.name,
                                maxLines: 2,
                                textAlign: TextAlign.center,
                                overflow: TextOverflow.ellipsis,
                                style: AppTextStyles.labelSmall().copyWith(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 10.5.sp,
                                  height: 1.2,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                SizedBox(height: 8.h),
              ],
            );
          },
          loading: () => Padding(
            padding: EdgeInsets.all(24.w),
            child: Center(
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: theme.primaryColor,
              ),
            ),
          ),
          error: (_, __) => const SizedBox(),
        ),

        // ── Trending / Popular ──
        _sectionHeader(theme, title: 'Popular Right Now'),
        _buildPopularSuggestionPills(theme),
        SizedBox(height: 16.h),

        // ── Popular Items Grid ──
        _sectionHeader(theme, title: 'Trending Items'),
        _buildPopularItemsList(theme),
      ],
    );
  }

  Widget _sectionHeader(
    ThemeData theme, {
    required String title,
    Widget? trailing,
  }) {
    return Padding(
      padding: EdgeInsets.fromLTRB(16.w, 20.h, 16.w, 12.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            title,
            style: AppTextStyles.titleSmall().copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          if (trailing != null) trailing,
        ],
      ),
    );
  }

  Widget _recentTile(ThemeData theme, String search) {
    return InkWell(
      onTap: () => _setQuery(search),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 11.h),
        child: Row(
          children: [
            Icon(
              Icons.history_rounded,
              size: 18.sp,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.35),
            ),
            SizedBox(width: 14.w),
            Expanded(
              child: Text(
                search,
                style: AppTextStyles.bodyMedium().copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
                ),
              ),
            ),
            GestureDetector(
              onTap: () => ref
                  .read(recentSearchesProvider.notifier)
                  .removeSearch(search),
              child: Icon(
                Icons.close_rounded,
                size: 16.sp,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.25),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPopularSuggestionPills(ThemeData theme) {
    const suggestions = [
      'Biryani',
      'Paneer',
      'Pizza',
      'Burger',
      'Thali',
      'Dessert',
      'Starters',
      'Chinese',
    ];

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Wrap(
        spacing: 8.w,
        runSpacing: 8.h,
        children: suggestions.map((s) {
          return GestureDetector(
            onTap: () => _setQuery(s),
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 14.w, vertical: 8.h),
              decoration: BoxDecoration(
                color: theme.primaryColor.withValues(alpha: 0.06),
                borderRadius: BorderRadius.circular(100.r),
                border: Border.all(
                  color: theme.primaryColor.withValues(alpha: 0.15),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.trending_up_rounded,
                    size: 14.sp,
                    color: theme.primaryColor,
                  ),
                  SizedBox(width: 6.w),
                  Text(
                    s,
                    style: AppTextStyles.labelSmall().copyWith(
                      fontWeight: FontWeight.w600,
                      color: theme.primaryColor,
                    ),
                  ),
                ],
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildPopularItemsList(ThemeData theme) {
    final itemsAsync = ref.watch(searchScreenMenuItemsProvider);

    return itemsAsync.when(
      data: (items) {
        if (items.isEmpty) {
          return Padding(
            padding: EdgeInsets.all(32.w),
            child: Center(
              child: Text(
                'No items to display',
                style: AppTextStyles.bodySmall(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                ),
              ),
            ),
          );
        }

        // Show up to 10 popular items
        final display = items.take(10).toList();

        return Consumer(
          builder: (context, ref, _) {
            final nearbyAsync = ref.watch(nearbyRestaurantsProvider);
            return nearbyAsync.when(
              data: (restaurants) {
                return ListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  padding: EdgeInsets.symmetric(horizontal: 16.w),
                  itemCount: display.length,
                  itemBuilder: (context, index) {
                    final item = display[index];
                    final restaurant =
                        _restaurantForItem(item.restaurantId, restaurants) ??
                        (restaurants.isNotEmpty ? restaurants.first : null);
                    final restaurantId = item.restaurantId ?? restaurant?.id;
                    return Padding(
                      padding: EdgeInsets.only(bottom: 16.h),
                      child: MenuItemCard(
                        item: item,
                        onTap: restaurantId != null
                            ? () {
                                _openMenuItemSheet(
                                  item: item,
                                  restaurantId: restaurantId,
                                  restaurantName:
                                      restaurant?.name ?? 'Restaurant',
                                );
                              }
                            : null,
                      ),
                    );
                  },
                );
              },
              loading: () => Padding(
                padding: EdgeInsets.all(24.w),
                child: const Center(child: CircularProgressIndicator()),
              ),
              error: (_, __) => const SizedBox(),
            );
          },
        );
      },
      loading: () => Padding(
        padding: EdgeInsets.all(32.w),
        child: Center(
          child: CircularProgressIndicator(
            strokeWidth: 2,
            color: theme.primaryColor,
          ),
        ),
      ),
      error: (_, __) => const SizedBox(),
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  SEARCH RESULTS
  // ═══════════════════════════════════════════════════════════════════════════

  Widget _buildSearchResults(ThemeData theme) {
    final restaurantsAsync = ref.watch(searchScreenRestaurantsProvider);
    final itemsAsync = ref.watch(searchScreenMenuItemsProvider);
    final nearbyAsync = ref.watch(nearbyRestaurantsProvider);

    return restaurantsAsync.when(
      data: (restaurantResults) => itemsAsync.when(
        data: (itemResults) => nearbyAsync.when(
          data: (nearbyRestaurants) {
            final totalResults = restaurantResults.length + itemResults.length;
            if (totalResults == 0) {
              return _buildEmptyResults(theme);
            }

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 4.h),
                  child: Text(
                    '$totalResults result${totalResults == 1 ? '' : 's'} found',
                    style: AppTextStyles.labelSmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                    ).copyWith(fontWeight: FontWeight.w600),
                  ),
                ),
                Expanded(
                  child: ListView(
                    padding: EdgeInsets.only(
                      top: 8.h,
                      left: 16.w,
                      right: 16.w,
                      bottom: 48.h,
                    ),
                    children: [
                      if (restaurantResults.isNotEmpty) ...[
                        _inlineSectionLabel(theme, 'Restaurants'),
                        SizedBox(height: 8.h),
                        ...restaurantResults.map(
                          (restaurant) => Padding(
                            padding: EdgeInsets.only(bottom: 12.h),
                            child: _RestaurantResultTile(
                              restaurant: restaurant,
                              onTap: () {
                                ref
                                    .read(recentSearchesProvider.notifier)
                                    .addSearch(
                                      ref.read(searchScreenQueryProvider),
                                    );
                                context.pushNamed(
                                  RouteNames.restaurant,
                                  pathParameters: {'id': restaurant.id},
                                );
                              },
                            ),
                          ),
                        ),
                        SizedBox(height: 8.h),
                      ],
                      if (itemResults.isNotEmpty) ...[
                        _inlineSectionLabel(theme, 'Dishes'),
                        SizedBox(height: 8.h),
                        ...itemResults.map((item) {
                          final restaurant = _restaurantForItem(
                            item.restaurantId,
                            nearbyRestaurants,
                          );
                          final restaurantId =
                              item.restaurantId ?? restaurant?.id;

                          return Padding(
                            padding: EdgeInsets.only(bottom: 16.h),
                            child: MenuItemCard(
                              item: item,
                              onTap: restaurantId != null
                                  ? () {
                                      ref
                                          .read(recentSearchesProvider.notifier)
                                          .addSearch(
                                            ref.read(searchScreenQueryProvider),
                                          );
                                      _openMenuItemSheet(
                                        item: item,
                                        restaurantId: restaurantId,
                                        restaurantName:
                                            restaurant?.name ?? 'Restaurant',
                                      );
                                    }
                                  : null,
                            ),
                          );
                        }),
                      ],
                    ],
                  ),
                ),
              ],
            );
          },
          loading: () => Center(
            child: CircularProgressIndicator(
              strokeWidth: 2.5,
              color: theme.primaryColor,
            ),
          ),
          error: (_, __) => _buildEmptyResults(theme),
        ),
        loading: () => Center(
          child: CircularProgressIndicator(
            strokeWidth: 2.5,
            color: theme.primaryColor,
          ),
        ),
        error: (_, __) => _buildSearchError(theme),
      ),
      loading: () => Center(
        child: CircularProgressIndicator(
          strokeWidth: 2.5,
          color: theme.primaryColor,
        ),
      ),
      error: (_, __) => _buildSearchError(theme),
    );
  }

  Restaurant? _restaurantForItem(
    String? restaurantId,
    List<Restaurant> restaurants,
  ) {
    if (restaurantId == null) {
      return restaurants.isNotEmpty ? restaurants.first : null;
    }

    for (final restaurant in restaurants) {
      if (restaurant.id == restaurantId) return restaurant;
    }

    return restaurants.isNotEmpty ? restaurants.first : null;
  }

  Widget _inlineSectionLabel(ThemeData theme, String label) {
    return Text(
      label,
      style: AppTextStyles.labelSmall(
        color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
      ).copyWith(fontWeight: FontWeight.w800, letterSpacing: 0),
    );
  }

  Widget _buildSearchError(ThemeData theme) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.error_outline_rounded,
            size: 48.sp,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
          ),
          SizedBox(height: 12.h),
          Text('Something went wrong', style: AppTextStyles.titleMedium()),
          SizedBox(height: 4.h),
          Text(
            'Please try again later',
            style: AppTextStyles.bodySmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyResults(ThemeData theme) {
    final query = ref.watch(searchScreenQueryProvider);
    return Center(
      child: Padding(
        padding: EdgeInsets.all(48.w),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.search_off_rounded,
              size: 64.sp,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
            ),
            SizedBox(height: 16.h),
            Text(
              'No results for "$query"',
              style: AppTextStyles.titleMedium().copyWith(
                fontWeight: FontWeight.bold,
              ),
              textAlign: TextAlign.center,
            ),
            SizedBox(height: 8.h),
            Text(
              'Try a different keyword or\nadjust your filters',
              textAlign: TextAlign.center,
              style: AppTextStyles.bodySmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
              ).copyWith(height: 1.5),
            ),
            SizedBox(height: 24.h),
            // Suggestion pills
            Wrap(
              spacing: 8.w,
              runSpacing: 8.h,
              alignment: WrapAlignment.center,
              children: ['Biryani', 'Paneer', 'Pizza'].map((s) {
                return GestureDetector(
                  onTap: () => _setQuery(s),
                  child: Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 16.w,
                      vertical: 8.h,
                    ),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(100.r),
                      border: Border.all(
                        color: theme.primaryColor.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Text(
                      s,
                      style: AppTextStyles.labelSmall(
                        color: theme.primaryColor,
                      ).copyWith(fontWeight: FontWeight.w600),
                    ),
                  ),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }
}

class _RestaurantResultTile extends StatelessWidget {
  const _RestaurantResultTile({required this.restaurant, required this.onTap});

  final Restaurant restaurant;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14.r),
      child: Container(
        padding: EdgeInsets.all(10.w),
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(14.r),
          border: Border.all(color: theme.dividerColor.withValues(alpha: 0.16)),
        ),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12.r),
              child: CachedNetworkImage(
                imageUrl: restaurant.imageUrl,
                width: 76.w,
                height: 70.h,
                fit: BoxFit.cover,
                placeholder: (_, __) => Container(
                  width: 76.w,
                  height: 70.h,
                  color: theme.primaryColor.withValues(alpha: 0.08),
                  child: Icon(
                    Icons.restaurant_rounded,
                    color: theme.primaryColor.withValues(alpha: 0.5),
                  ),
                ),
                errorWidget: (_, __, ___) => Container(
                  width: 76.w,
                  height: 70.h,
                  color: theme.primaryColor.withValues(alpha: 0.08),
                  child: Icon(
                    Icons.restaurant_rounded,
                    color: theme.primaryColor.withValues(alpha: 0.5),
                  ),
                ),
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    restaurant.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.titleSmall().copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    restaurant.cuisine,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(
                        alpha: 0.52,
                      ),
                    ),
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Icon(
                        Icons.star_rounded,
                        size: 15.sp,
                        color: Colors.green.shade700,
                      ),
                      SizedBox(width: 3.w),
                      Text(
                        restaurant.rating.toStringAsFixed(1),
                        style: AppTextStyles.labelSmall().copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      SizedBox(width: 10.w),
                      Icon(
                        Icons.timer_rounded,
                        size: 14.sp,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.45,
                        ),
                      ),
                      SizedBox(width: 3.w),
                      Expanded(
                        child: Text(
                          restaurant.deliveryTime,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.labelSmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.58,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            SizedBox(width: 8.w),
            Icon(
              Icons.chevron_right_rounded,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
            ),
          ],
        ),
      ),
    );
  }
}
