import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../../core/widgets/shimmer_widgets.dart';
import '../providers/home_providers.dart';
import '../../../cart/presentation/utils/add_menu_item_directly.dart';
import '../../../restaurant/presentation/widgets/menu_item_card.dart';
import '../../../../features/profile/presentation/providers/profile_providers.dart';

import '../../../../core/services/location_service.dart';

class HomeRestaurantDiscoveryV1Screen extends ConsumerStatefulWidget {
  const HomeRestaurantDiscoveryV1Screen({super.key});

  @override
  ConsumerState<HomeRestaurantDiscoveryV1Screen> createState() =>
      _HomeRestaurantDiscoveryV1ScreenState();
}

class _HomeRestaurantDiscoveryV1ScreenState
    extends ConsumerState<HomeRestaurantDiscoveryV1Screen> {
  bool _isVegOnly = false;
  bool _isNonVegOnly = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F7F6), // background-light
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildHeader(),
              _buildPromoBanners(),
              SizedBox(height: 16.h),
              _buildNearestToYou(),
              SizedBox(height: 24.h),
              _buildCategories(),
              SizedBox(height: 16.h),
              _buildFilterPills(),
              SizedBox(height: 12.h),
              _buildMenuHighlights(),
              SizedBox(height: 100.h), // padding for bottom nav
            ],
          ),
        ),
      ),
      bottomNavigationBar: _buildBottomNav(),
      extendBody:
          true, // Allow content to scroll behind transparent bottom nav if needed
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 16.h),
      decoration: const BoxDecoration(
        color: Color(0xFFF8F7F6),
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Location
              Row(
                children: [
                  Icon(
                    Icons.location_on,
                    color: const Color(0xFFEE8C2B),
                    size: 28.sp,
                  ),
                  SizedBox(width: 4.w),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Your Location',
                        style: TextStyle(
                          fontSize: 12.sp,
                          color: const Color(0xFF6B7280),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      Consumer(
                        builder: (context, ref, child) {
                          final loc = ref.watch(selectedLocationProvider);
                          final text =
                              loc?.city ?? loc?.address ?? 'Select Location';
                          return Row(
                            children: [
                              Text(
                                text,
                                style: TextStyle(
                                  fontSize: 14.sp,
                                  fontWeight: FontWeight.bold,
                                  color: const Color(0xFF111827),
                                ),
                              ),
                              Icon(
                                Icons.expand_more,
                                size: 20.sp,
                                color: const Color(0xFF111827),
                              ),
                            ],
                          );
                        },
                      ),
                    ],
                  ),
                ],
              ),
              // Actions
              Row(
                children: [
                  Consumer(
                    builder: (context, ref, _) {
                      final unreadCount = ref.watch(
                        unreadNotificationCountProvider,
                      );
                      return GestureDetector(
                        onTap: () {
                          context.pushNamed(RouteNames.notifications);
                          ref.invalidate(notificationsProvider);
                        },
                        child: Stack(
                          children: [
                            Container(
                              width: 40.w,
                              height: 40.w,
                              decoration: BoxDecoration(
                                color: Colors.white,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: const Color(0xFFF3F4F6),
                                ),
                              ),
                              child: Icon(
                                Icons.notifications_outlined,
                                size: 22.sp,
                                color: const Color(0xFF111827),
                              ),
                            ),
                            if (unreadCount > 0)
                              Positioned(
                                top: 8.h,
                                right: 8.w,
                                child: Container(
                                  width: 10.w,
                                  height: 10.w,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEF4444),
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 1.5,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                  SizedBox(width: 12.w),
                  Container(
                    width: 40.w,
                    height: 40.w,
                    decoration: const BoxDecoration(
                      color: Colors.black,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.person_outline,
                      size: 22.sp,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
            ],
          ),
          SizedBox(height: 16.h),
          // Search Bar
          Container(
            height: 48.h,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16.r),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.02),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Row(
              children: [
                SizedBox(width: 16.w),
                Icon(Icons.search, color: const Color(0xFF9CA3AF), size: 22.sp),
                SizedBox(width: 8.w),
                Expanded(
                  child: Text(
                    'Search biryani, paneer...',
                    style: TextStyle(
                      fontSize: 14.sp,
                      color: const Color(0xFF9CA3AF),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                Container(
                  padding: EdgeInsets.all(8.w),
                  margin: EdgeInsets.only(right: 8.w),
                  child: Icon(
                    Icons.tune,
                    color: const Color(0xFF9CA3AF),
                    size: 22.sp,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNearestToYou() {
    final restaurantsAsync = ref.watch(nearbyRestaurantsProvider);

    return restaurantsAsync.when(
      data: (restaurants) {
        if (restaurants.isEmpty) return _buildServiceUnavailableCard();
        final restaurant = restaurants.first; // Dharfar or nearest

        return Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.w),
          child: Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: Colors.white,
              border: Border.all(color: const Color(0xFFF3F4F6)),
              borderRadius: BorderRadius.circular(24.r),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.02),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: EdgeInsets.all(8.w),
                          decoration: BoxDecoration(
                            color: const Color(
                              0xFFEE8C2B,
                            ).withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          child: Icon(
                            Icons.storefront,
                            color: const Color(0xFFEE8C2B),
                            size: 20.sp,
                          ),
                        ),
                        SizedBox(width: 12.w),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              restaurant.name,
                              style: TextStyle(
                                fontSize: 16.sp,
                                fontWeight: FontWeight.bold,
                                color: const Color(0xFF111827),
                              ),
                            ),
                            Text(
                              'Nearest to you • 15 mins',
                              style: TextStyle(
                                fontSize: 12.sp,
                                color: const Color(0xFF6B7280),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: 8.w,
                        vertical: 4.h,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(4.r),
                      ),
                      child: Row(
                        children: [
                          Text(
                            restaurant.rating.toString(),
                            style: TextStyle(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.bold,
                              color: const Color(0xFF15803D),
                            ),
                          ),
                          SizedBox(width: 2.w),
                          Icon(
                            Icons.star,
                            color: const Color(0xFF15803D),
                            size: 12.sp,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12.h),
                const Divider(color: Color(0xFFF3F4F6), height: 1),
                SizedBox(height: 12.h),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.schedule,
                          color: const Color(0xFF6B7280),
                          size: 16.sp,
                        ),
                        SizedBox(width: 4.w),
                        Text(
                          'Open until 11 PM',
                          style: TextStyle(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF6B7280),
                          ),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        Icon(
                          Icons.delivery_dining,
                          color: const Color(0xFF6B7280),
                          size: 16.sp,
                        ),
                        SizedBox(width: 4.w),
                        Text(
                          'Free delivery',
                          style: TextStyle(
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w500,
                            color: const Color(0xFF6B7280),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
      loading: () => Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w),
        child: const RestaurantCardSkeleton(),
      ),
      error: (err, stack) => const SizedBox.shrink(),
    );
  }

  Widget _buildPromoBanners() {
    final promotionsAsync = ref.watch(promotionsProvider);

    return promotionsAsync.when(
      data: (promotions) {
        final itemCount = promotions.length + 1;

        return SizedBox(
          height: 140.h,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            itemCount: itemCount,
            itemBuilder: (context, index) {
              if (index == 0) {
                return Padding(
                  padding: EdgeInsets.only(
                    right: promotions.isEmpty ? 0 : 16.w,
                  ),
                  child: _buildPricePromiseCard(),
                );
              }

              final promoIndex = index - 1;
              final promo = promotions[promoIndex];
              return Padding(
                padding: EdgeInsets.only(
                  right: promoIndex == promotions.length - 1 ? 0 : 16.w,
                ),
                child: _buildPromoCard(
                  label: 'OFFER',
                  labelColor: Color(
                    int.parse(promo.color.replaceAll('#', '0xFF')),
                  ),
                  title: promo.title,
                  subtitle: promo.subtitle,
                  imageUrl: promo.imageUrl,
                ),
              );
            },
          ),
        );
      },
      loading: () => const SizedBox.shrink(),
      error: (err, stack) => const SizedBox.shrink(),
    );
  }

  Widget _buildServiceUnavailableCard() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.all(18.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20.r),
          border: Border.all(color: const Color(0xFFFED7AA)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '😕 Not serving this area yet',
              style: TextStyle(
                fontSize: 16.sp,
                fontWeight: FontWeight.bold,
                color: const Color(0xFF111827),
              ),
            ),
            SizedBox(height: 6.h),
            Text(
              'We deliver within 12 km right now. Try another location nearby.',
              style: TextStyle(
                fontSize: 13.sp,
                color: const Color(0xFF6B7280),
                height: 1.35,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPricePromiseCard() {
    return Container(
      width: 280.w,
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24.r),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF111827), Color(0xFFEA580C)],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Container(
            padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.16),
              borderRadius: BorderRadius.circular(6.r),
              border: Border.all(color: Colors.white.withValues(alpha: 0.18)),
            ),
            child: Text(
              'PRICE PROMISE',
              style: TextStyle(
                color: Colors.white,
                fontSize: 10.sp,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            '30-40% lower prices than Swiggy & Zomato',
            style: TextStyle(
              color: Colors.white,
              fontSize: 18.sp,
              fontWeight: FontWeight.bold,
              height: 1.2,
            ),
          ),
          SizedBox(height: 4.h),
          Text(
            'Direct restaurant pricing on your daily meals',
            style: TextStyle(
              color: const Color(0xFFFDE68A),
              fontSize: 13.sp,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPromoCard({
    required String label,
    required Color labelColor,
    required String title,
    required String subtitle,
    required String imageUrl,
  }) {
    return Container(
      width: 280.w,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24.r),
        image: DecorationImage(
          image: NetworkImage(imageUrl),
          fit: BoxFit.cover,
        ),
      ),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24.r),
          gradient: LinearGradient(
            begin: Alignment.bottomCenter,
            end: Alignment.topCenter,
            colors: [
              Colors.black.withValues(alpha: 0.8),
              Colors.black.withValues(alpha: 0.2),
              Colors.transparent,
            ],
          ),
        ),
        padding: EdgeInsets.all(16.w),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Container(
              padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
              decoration: BoxDecoration(
                color: labelColor,
                borderRadius: BorderRadius.circular(6.r),
              ),
              child: Text(
                label.toUpperCase(),
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 10.sp,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 0.5,
                ),
              ),
            ),
            SizedBox(height: 8.h),
            Text(
              title,
              style: TextStyle(
                color: Colors.white,
                fontSize: 18.sp,
                fontWeight: FontWeight.bold,
                height: 1.2,
              ),
            ),
            SizedBox(height: 4.h),
            Text(
              subtitle,
              style: TextStyle(
                color: const Color(0xFFE5E7EB),
                fontSize: 14.sp,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCategories() {
    final categoriesAsync = ref.watch(categoriesProvider);
    final selectedCategoryId = ref.watch(selectedCategoryIdProvider);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.w),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Categories',
                style: TextStyle(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFF111827),
                ),
              ),
              GestureDetector(
                onTap: () {
                  // Navigate to all categories
                },
                child: Text(
                  'See All',
                  style: TextStyle(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFFEE8C2B),
                  ),
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: 16.h),
        categoriesAsync.when(
          data: (categories) => SizedBox(
            height: 100.h,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.symmetric(horizontal: 16.w),
              itemCount: categories.length,
              itemBuilder: (context, index) {
                final category = categories[index];
                final isSelected = selectedCategoryId == category.id;
                return _buildCategoryItem(
                  category.imageUrl,
                  category.icon,
                  category.name,
                  category.id,
                  isSelected: isSelected,
                );
              },
            ),
          ),
          loading: () => const CategoryGridSkeleton(),
          error: (err, stack) =>
              const Center(child: Text('Error loading categories')),
        ),
      ],
    );
  }

  Widget _buildCategoryItem(
    String? imageUrl,
    String icon,
    String label,
    String id, {
    bool isSelected = false,
  }) {
    return GestureDetector(
      onTap: () {
        ref.read(selectedCategoryIdProvider.notifier).state = isSelected
            ? null
            : id;
      },
      child: Container(
        margin: EdgeInsets.only(right: 12.w),
        width: 72.w,
        child: Column(
          children: [
            Container(
              width: 64.w,
              height: 64.w,
              decoration: BoxDecoration(
                color: isSelected
                    ? const Color(0xFFFFF7ED)
                    : const Color(0xFFF9FAFB),
                borderRadius: BorderRadius.circular(16.r),
                border: Border.all(
                  color: isSelected
                      ? const Color(0xFFEE8C2B)
                      : const Color(0xFFF3F4F6),
                ),
                image: imageUrl != null && imageUrl.isNotEmpty
                    ? DecorationImage(
                        image: NetworkImage(imageUrl),
                        fit: BoxFit.cover,
                      )
                    : null,
              ),
              child: imageUrl == null || imageUrl.isEmpty
                  ? Center(
                      child: Text(icon, style: TextStyle(fontSize: 24.sp)),
                    )
                  : null,
            ),
            SizedBox(height: 8.h),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11.sp,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                color: const Color(0xFF374151),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterPills() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Container(
        padding: EdgeInsets.all(4.w),
        decoration: BoxDecoration(
          color: const Color(0xFFF3F4F6),
          borderRadius: BorderRadius.circular(999.r),
        ),
        child: Row(
          children: [
            Expanded(
              child: GestureDetector(
                onTap: () {
                  setState(() {
                    _isVegOnly = false;
                    _isNonVegOnly = false;
                  });
                },
                child: Container(
                  padding: EdgeInsets.symmetric(vertical: 8.h),
                  decoration: BoxDecoration(
                    color: (!_isVegOnly && !_isNonVegOnly)
                        ? Colors.white
                        : Colors.transparent,
                    borderRadius: BorderRadius.circular(999.r),
                    boxShadow: (!_isVegOnly && !_isNonVegOnly)
                        ? [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.05),
                              blurRadius: 2,
                              offset: const Offset(0, 1),
                            ),
                          ]
                        : [],
                  ),
                  child: Text(
                    'All',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.bold,
                      color: const Color(0xFF111827),
                    ),
                  ),
                ),
              ),
            ),
            Expanded(
              child: GestureDetector(
                onTap: () {
                  setState(() {
                    _isVegOnly = true;
                    _isNonVegOnly = false;
                  });
                },
                child: Container(
                  padding: EdgeInsets.symmetric(vertical: 8.h),
                  decoration: BoxDecoration(
                    color: _isVegOnly ? Colors.white : Colors.transparent,
                    borderRadius: BorderRadius.circular(999.r),
                    boxShadow: _isVegOnly
                        ? [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.05),
                              blurRadius: 2,
                              offset: const Offset(0, 1),
                            ),
                          ]
                        : [],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 12.w,
                        height: 12.w,
                        decoration: BoxDecoration(
                          border: Border.all(color: const Color(0xFF15803D)),
                          borderRadius: BorderRadius.circular(2.r),
                        ),
                        child: Center(
                          child: Container(
                            width: 6.w,
                            height: 6.w,
                            decoration: const BoxDecoration(
                              color: Color(0xFF15803D),
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Text(
                        'Veg Only',
                        style: TextStyle(
                          fontSize: 14.sp,
                          fontWeight: FontWeight.bold,
                          color: const Color(0xFF15803D),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            Expanded(
              child: GestureDetector(
                onTap: () {
                  setState(() {
                    _isVegOnly = false;
                    _isNonVegOnly = true;
                  });
                },
                child: Container(
                  padding: EdgeInsets.symmetric(vertical: 8.h),
                  decoration: BoxDecoration(
                    color: _isNonVegOnly ? Colors.white : Colors.transparent,
                    borderRadius: BorderRadius.circular(999.r),
                    boxShadow: _isNonVegOnly
                        ? [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.05),
                              blurRadius: 2,
                              offset: const Offset(0, 1),
                            ),
                          ]
                        : [],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 12.w,
                        height: 12.w,
                        decoration: BoxDecoration(
                          border: Border.all(color: const Color(0xFFDC2626)),
                          borderRadius: BorderRadius.circular(2.r),
                        ),
                        child: Center(
                          child: Container(
                            width: 6.w,
                            height: 6.w,
                            decoration: const BoxDecoration(
                              color: Color(0xFFDC2626),
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                      ),
                      SizedBox(width: 6.w),
                      Text(
                        'Non-Veg',
                        style: TextStyle(
                          fontSize: 14.sp,
                          fontWeight: FontWeight.bold,
                          color: const Color(0xFFDC2626),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMenuHighlights() {
    final menuItemsAsync = ref.watch(filteredHomeMenuItemsProvider);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: EdgeInsets.symmetric(horizontal: 16.w),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Menu Highlights',
                style: TextStyle(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFF111827),
                ),
              ),
              Text(
                'Full Menu',
                style: TextStyle(
                  fontSize: 14.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFFEE8C2B),
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: 16.h),
        menuItemsAsync.when(
          data: (items) {
            if (items.isEmpty) {
              return Center(
                child: Padding(
                  padding: EdgeInsets.all(32.w),
                  child: Text(
                    'No items found',
                    style: AppTextStyles.bodyMedium(),
                  ),
                ),
              );
            }

            // Get the restaurant data to pass to the bottom sheet
            final restaurantsAsync = ref.watch(nearbyRestaurantsProvider);
            final restaurant = restaurantsAsync.when(
              data: (list) => list.isNotEmpty ? list.first : null,
              loading: () => null,
              error: (_, __) => null,
            );

            return Padding(
              padding: EdgeInsets.symmetric(horizontal: 16.w),
              child: Column(
                children: items.map((item) {
                  return Padding(
                    padding: EdgeInsets.only(bottom: 16.h),
                    child: MenuItemCard(
                      item: item,
                      onTap: restaurant != null
                          ? () {
                              addMenuItemDirectlyToCart(
                                context: context,
                                ref: ref,
                                item: item,
                                restaurantId: restaurant.id,
                                restaurantName: restaurant.name,
                              );
                            }
                          : null,
                    ),
                  );
                }).toList(),
              ),
            );
          },
          loading: () => Column(
            children: List.generate(
              3,
              (index) => Padding(
                padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 16.h),
                child: ShimmerLoading(
                  isLoading: true,
                  child: Row(
                    children: [
                      ShimmerPlaceholder(
                        width: 80.w,
                        height: 80.w,
                        borderRadius: 12.r,
                      ),
                      SizedBox(width: 16.w),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            ShimmerPlaceholder(
                              width: double.infinity,
                              height: 16.h,
                            ),
                            SizedBox(height: 8.h),
                            ShimmerPlaceholder(width: 150.w, height: 14.h),
                            SizedBox(height: 8.h),
                            ShimmerPlaceholder(width: 60.w, height: 18.h),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          error: (err, stack) =>
              Center(child: Text('Error loading menu: $err')),
        ),
      ],
    );
  }

  Widget _buildBottomNav() {
    return Container(
      height: 64.h,
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: const Color(0xFFF3F4F6))),
      ),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildNavItem(Icons.home, 'Home', true),
              _buildNavItem(Icons.search, 'Search', false),
              SizedBox(width: 50.w), // space for center button
              _buildNavItem(Icons.receipt_long, 'Orders', false),
              _buildNavItem(Icons.settings, 'Account', false),
            ],
          ),
          Positioned(
            top: -24.h,
            left: 0,
            right: 0,
            child: Center(
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    width: 56.w,
                    height: 56.w,
                    decoration: BoxDecoration(
                      color: Colors.black,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.2),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Icon(
                      Icons.shopping_cart,
                      color: Colors.white,
                      size: 26.sp,
                    ),
                  ),
                  Positioned(
                    top: -4.h,
                    right: -4.w,
                    child: Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: 6.w,
                        vertical: 2.h,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEE8C2B),
                        borderRadius: BorderRadius.circular(10.r),
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                      child: Text(
                        '2',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 10.sp,
                          fontWeight: FontWeight.bold,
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

  Widget _buildNavItem(IconData icon, String label, bool isActive) {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(
          icon,
          color: isActive ? const Color(0xFFEE8C2B) : const Color(0xFF9CA3AF),
          size: 24.sp,
        ),
        SizedBox(height: 2.h),
        Text(
          label,
          style: TextStyle(
            fontSize: 10.sp,
            fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
            color: isActive ? const Color(0xFFEE8C2B) : const Color(0xFF9CA3AF),
          ),
        ),
      ],
    );
  }
}
