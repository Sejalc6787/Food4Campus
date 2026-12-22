import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/utils/logger.dart';
import '../../../../features/auth/presentation/providers/auth_providers.dart';
import '../../../../features/profile/presentation/providers/profile_providers.dart';
import '../../../../features/restaurant/data/models/menu_item_model.dart';
import '../../../cart/presentation/providers/cart_providers.dart';
import '../../../cart/presentation/utils/add_menu_item_directly.dart';
import '../../data/models/category_model.dart';
import '../../data/models/restaurant_model.dart';
import '../providers/home_providers.dart';
import '../widgets/home_filter_sheet.dart';
import 'service_unavailable_screen.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  static const _pageBg = Color(0xFFF8F7F5);
  static const _surface = Colors.white;
  static const _text = Color(0xFF171717);
  static const _muted = Color(0xFF77736E);
  static const _green = Color(0xFF119651);
  static const _red = Color(0xFFE23744);
  static const _orange = Color(0xFFFF8A00);
  static const _softBorder = Color(0xFFE9ECEF);

  int _hintIndex = 0;
  int _bannerIndex = 0;
  final _hints = const [
    'Search "biryani"',
    'Search "burger"',
    'Search "dosa"',
    'Restaurant name or a dish...',
  ];
  Timer? _hintTimer;
  Timer? _bannerTimer;
  final _bannerController = PageController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _initializeLocation());
    _hintTimer = Timer.periodic(const Duration(seconds: 3), (_) {
      if (!mounted) return;
      setState(() => _hintIndex = (_hintIndex + 1) % _hints.length);
    });
    _bannerTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || !_bannerController.hasClients) return;
      final banners = _activeBannerAssets();
      if (banners.length < 2) return;
      final next = (_bannerIndex + 1) % banners.length;
      _bannerController.animateToPage(
        next,
        duration: const Duration(milliseconds: 420),
        curve: Curves.easeOutCubic,
      );
    });
  }

  @override
  void dispose() {
    _hintTimer?.cancel();
    _bannerTimer?.cancel();
    _bannerController.dispose();
    super.dispose();
  }

  Future<void> _initializeLocation() async {
    if (ref.read(selectedLocationProvider) != null) return;

    final locationService = ref.read(locationServiceProvider);
    final hasPermission = await locationService.requestPermissionOnly();
    if (!hasPermission) {
      await _fallbackToDefaultAddress();
      return;
    }

    try {
      final gpsEnabled = await Geolocator.isLocationServiceEnabled();
      if (!gpsEnabled) {
        await Geolocator.openLocationSettings();
        await Future.delayed(const Duration(seconds: 4));
      }
      await _fetchAndSetLocation(locationService);
    } catch (_) {
      await _fallbackToDefaultAddress();
    }
  }

  Future<void> _fetchAndSetLocation(LocationService locationService) async {
    try {
      final location = await locationService.getCurrentLocation();
      if (location != null && mounted) {
        ref.read(selectedLocationProvider.notifier).state = location;
      }
    } catch (e) {
      AppLogger.info('Could not auto-fetch GPS location: $e');
      await _fallbackToDefaultAddress();
    }
  }

  Future<void> _fallbackToDefaultAddress() async {
    try {
      final authState = ref.read(authNotifierProvider);
      if (!authState.isAuthenticated) {
        _requestDeliveryLocation();
        return;
      }

      await ref.read(addressesNotifierProvider.notifier).loadAddresses();
      final defaultAddress = ref.read(defaultAddressProvider);
      if (defaultAddress?.latitude != null &&
          defaultAddress?.longitude != null &&
          mounted) {
        ref.read(selectedLocationProvider.notifier).state = LocationData(
          latitude: defaultAddress!.latitude!,
          longitude: defaultAddress.longitude!,
          address: defaultAddress.address,
          city: defaultAddress.city,
        );
        return;
      }
      _requestDeliveryLocation();
    } catch (e) {
      AppLogger.error('Error fallback to default address', e);
      _requestDeliveryLocation();
    }
  }

  void _requestDeliveryLocation() {
    if (!mounted) return;
    if (ref.read(selectedLocationProvider) == null) {
      context.pushNamed(RouteNames.locationSelection);
    }
  }

  bool _isSameLocation(LocationData? previous, LocationData? next) {
    if (previous == null || next == null) return previous == next;
    return previous.latitude == next.latitude &&
        previous.longitude == next.longitude;
  }

  Future<void> _retryServiceAvailability() async {
    ref.invalidate(nearbyRestaurantsProvider);
    ref.invalidate(allHomeMenuItemsProvider);

    final locationService = ref.read(locationServiceProvider);
    try {
      final location = await locationService.getCurrentLocation();
      if (location != null && mounted) {
        ref.read(selectedLocationProvider.notifier).state = location;
      }
    } catch (e) {
      AppLogger.info('Service retry location refresh failed: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<LocationData?>(selectedLocationProvider, (previous, next) {
      if (_isSameLocation(previous, next)) return;
      ref.read(selectedRestaurantIdProvider.notifier).state = null;
      ref.read(selectedCategoryIdProvider.notifier).state = null;
      ref.invalidate(nearbyRestaurantsProvider);
      ref.invalidate(allHomeMenuItemsProvider);
    });

    final restaurantsAsync = ref.watch(nearbyRestaurantsProvider);
    final isServiceUnavailable =
        restaurantsAsync.hasValue && (restaurantsAsync.value ?? []).isEmpty;

    if (isServiceUnavailable) {
      return Scaffold(
        backgroundColor: Colors.white,
        body: ServiceUnavailableScreen(
          isEmbedded: true,
          onTryAgain: _retryServiceAvailability,
        ),
      );
    }

    return Scaffold(
      backgroundColor: _pageBg,
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          color: _red,
          onRefresh: () async {
            ref.invalidate(nearbyRestaurantsProvider);
            ref.invalidate(promotionsProvider);
            ref.invalidate(homeAppSettingsProvider);
            ref.invalidate(categoriesProvider);
            ref.invalidate(allHomeMenuItemsProvider);
          },
          child: Stack(
            children: [
              CustomScrollView(
                physics: const BouncingScrollPhysics(
                  parent: AlwaysScrollableScrollPhysics(),
                ),
                slivers: [
                  SliverToBoxAdapter(child: _buildHeader(context)),
                  SliverToBoxAdapter(child: _buildPromoBanner()),
                  SliverToBoxAdapter(child: _buildCategoryStrip()),
                  SliverToBoxAdapter(child: _buildFilterChips()),
                  SliverToBoxAdapter(child: _buildDishList()),
                  SliverToBoxAdapter(child: _buildRestaurantList()),
                  SliverToBoxAdapter(child: SizedBox(height: 116.h)),
                ],
              ),
              Positioned(
                left: 16.w,
                right: 16.w,
                bottom: 14.h,
                child: _buildMiniCart(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    final location = ref.watch(selectedLocationProvider);

    return Container(
      padding: EdgeInsets.fromLTRB(18.w, 14.h, 18.w, 18.h),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFE23744), Color(0xFFB91931)],
        ),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(child: _buildLocationBlock(context, location)),
              _buildHeaderAction(Icons.confirmation_num_outlined),
              SizedBox(width: 10.w),
              _buildProfileAvatar(context),
            ],
          ),
          SizedBox(height: 14.h),
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Expanded(child: _buildSearchBar(context)),
              SizedBox(width: 12.w),
              _buildVegToggle(),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildLocationBlock(BuildContext context, LocationData? location) {
    final subtitle = location == null
        ? 'Select your delivery location'
        : location.displayName;

    return GestureDetector(
      onTap: () => context.pushNamed(RouteNames.locationSelection),
      behavior: HitTestBehavior.opaque,
      child: Row(
        children: [
          Icon(Icons.location_on_rounded, color: _orange, size: 25.sp),
          SizedBox(width: 6.w),
          Expanded(
            child: Text(
              subtitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.bodyMedium(
                color: Colors.white,
              ).copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchBar(BuildContext context) {
    return GestureDetector(
      onTap: () => context.pushNamed(RouteNames.search),
      child: Container(
        height: 50.h,
        padding: EdgeInsets.symmetric(horizontal: 14.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14.r),
          border: Border.all(color: Colors.white.withValues(alpha: 0.35)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.12),
              blurRadius: 16,
              offset: const Offset(0, 7),
            ),
          ],
        ),
        child: Row(
          children: [
            Icon(Icons.search_rounded, color: _text, size: 24.sp),
            SizedBox(width: 10.w),
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                child: Text(
                  _hints[_hintIndex],
                  key: ValueKey(_hintIndex),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.titleSmall(
                    color: _muted,
                  ).copyWith(fontWeight: FontWeight.w700),
                ),
              ),
            ),
            Container(width: 1, height: 24.h, color: const Color(0xFFD8DCE2)),
            SizedBox(width: 10.w),
            Icon(Icons.mic_none_rounded, color: _text, size: 22.sp),
          ],
        ),
      ),
    );
  }

  Widget _buildVegToggle() {
    final vegFilter = ref.watch(vegFilterProvider);
    final enabled = vegFilter == 1;

    return GestureDetector(
      onTap: () {
        ref.read(vegFilterProvider.notifier).state = enabled ? 0 : 1;
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            'VEG\nMODE',
            textAlign: TextAlign.center,
            style: AppTextStyles.labelSmall(
              color: Colors.white,
            ).copyWith(fontWeight: FontWeight.w900, height: 0.9),
          ),
          SizedBox(height: 5.h),
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: 48.w,
            height: 26.h,
            padding: EdgeInsets.all(3.w),
            decoration: BoxDecoration(
              color: enabled ? _green : const Color(0xFFE5E7EB),
              borderRadius: BorderRadius.circular(999.r),
            ),
            alignment: enabled ? Alignment.centerRight : Alignment.centerLeft,
            child: Container(
              width: 20.w,
              height: 20.w,
              decoration: const BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPromoBanner() {
    final banners = _activeBannerAssets(listen: true);
    final safeIndex = banners.isEmpty ? 0 : _bannerIndex % banners.length;
    if (_bannerIndex != safeIndex) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        setState(() => _bannerIndex = safeIndex);
        if (_bannerController.hasClients) {
          _bannerController.jumpToPage(safeIndex);
        }
      });
    }

    return Container(
      margin: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 10.h),
      child: Column(
        children: [
          AspectRatio(
            aspectRatio: 16 / 9,
            child: DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22.r),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFFE23744).withValues(alpha: 0.16),
                    blurRadius: 18,
                    offset: const Offset(0, 9),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(22.r),
                child: PageView.builder(
                  controller: _bannerController,
                  physics: const BouncingScrollPhysics(),
                  itemCount: banners.length,
                  onPageChanged: (index) {
                    setState(() => _bannerIndex = index);
                  },
                  itemBuilder: (context, index) {
                    return Image.asset(
                      banners[index],
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _bannerFallback(),
                    );
                  },
                ),
              ),
            ),
          ),
          if (banners.length > 1) ...[
            SizedBox(height: 9.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                banners.length,
                (index) => AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  width: index == safeIndex ? 18.w : 6.w,
                  height: 6.h,
                  margin: EdgeInsets.symmetric(horizontal: 3.w),
                  decoration: BoxDecoration(
                    color: index == safeIndex
                        ? _orange
                        : _orange.withValues(alpha: 0.24),
                    borderRadius: BorderRadius.circular(999.r),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  List<String> _activeBannerAssets({bool listen = false}) {
    final settingsAsync = listen
        ? ref.watch(homeAppSettingsProvider)
        : ref.read(homeAppSettingsProvider);
    final showTemplateBanners =
        settingsAsync.valueOrNull?['showTemplateBanners'] as bool? ?? true;

    return [
      'assets/banners/b1.png',
      if (showTemplateBanners) ...[
        'assets/banners/b2.png',
        'assets/banners/b3.png',
        'assets/banners/b4.png',
        'assets/banners/b5.png',
        'assets/banners/b6.png',
        'assets/banners/b7.png',
        'assets/banners/b8.png',
      ],
    ];
  }

  Widget _bannerFallback() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFE23744), Color(0xFFFF7A00)],
        ),
      ),
      padding: EdgeInsets.all(20.w),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _promoPill('PRICE PROMISE'),
          SizedBox(height: 7.h),
          Text(
            '30-40% lower prices',
            style: AppTextStyles.displaySmall(
              color: Colors.white,
            ).copyWith(fontWeight: FontWeight.w900, height: 0.98),
          ),
          SizedBox(height: 5.h),
          Text(
            'than Swiggy & Zomato',
            style: AppTextStyles.titleLarge(
              color: Colors.white,
            ).copyWith(fontWeight: FontWeight.w900),
          ),
        ],
      ),
    );
  }

  Widget _promoPill(String label) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 5.h),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.22),
        borderRadius: BorderRadius.circular(999.r),
        border: Border.all(color: Colors.white.withValues(alpha: 0.18)),
      ),
      child: Text(
        label,
        style: AppTextStyles.labelSmall(
          color: Colors.white,
        ).copyWith(fontWeight: FontWeight.w900, letterSpacing: 0),
      ),
    );
  }

  Widget _buildCategoryStrip() {
    final categories = ref.watch(categoriesProvider);
    final selectedCategoryId = ref.watch(selectedCategoryIdProvider);

    return Padding(
      padding: EdgeInsets.only(top: 6.h),
      child: categories.when(
        loading: () => SizedBox(
          height: 84.h,
          child: ListView.separated(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            scrollDirection: Axis.horizontal,
            itemBuilder: (_, __) => _categorySkeleton(),
            separatorBuilder: (_, __) => SizedBox(width: 12.w),
            itemCount: 5,
          ),
        ),
        error: (_, __) => const SizedBox.shrink(),
        data: (items) {
          final display = [
            const Category(
              id: 'all',
              name: 'All',
              icon: 'restaurant',
              color: 'FFFFFF',
            ),
            ...items.take(8),
          ];
          return SizedBox(
            height: 88.h,
            child: ListView.separated(
              padding: EdgeInsets.symmetric(horizontal: 16.w),
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              itemCount: display.length,
              separatorBuilder: (_, __) => SizedBox(width: 12.w),
              itemBuilder: (_, index) {
                final category = display[index];
                final categoryKey = _categoryKey(category);
                final selected = category.id == 'all'
                    ? selectedCategoryId == null
                    : selectedCategoryId == categoryKey;
                return _CategoryTab(
                  category: category,
                  selected: selected,
                  onTap: () {
                    ref.read(selectedCategoryIdProvider.notifier).state =
                        category.id == 'all' ? null : categoryKey;
                  },
                );
              },
            ),
          );
        },
      ),
    );
  }

  Widget _buildFilterChips() {
    final under200 = ref.watch(under200FilterProvider);
    final vegFilter = ref.watch(vegFilterProvider);
    final noPackaging = ref.watch(noPackagingChargesFilterProvider);
    final offersOnly = ref.watch(offersOnlyFilterProvider);

    return Padding(
      padding: EdgeInsets.fromLTRB(16.w, 10.h, 0, 8.h),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        child: Row(
          children: [
            _filterChip(
              Icons.tune_rounded,
              'Filters',
              trailing: true,
              onTap: () => _showFilters(context),
            ),
            _filterChip(
              null,
              'Under ₹200',
              selected: under200,
              onTap: () =>
                  ref.read(under200FilterProvider.notifier).state = !under200,
            ),
            _filterChip(
              Icons.eco_outlined,
              'Veg only',
              selected: vegFilter == 1,
              onTap: () => ref.read(vegFilterProvider.notifier).state =
                  vegFilter == 1 ? 0 : 1,
            ),
            _filterChip(
              Icons.inventory_2_outlined,
              'No packaging charges',
              selected: noPackaging,
              onTap: () =>
                  ref.read(noPackagingChargesFilterProvider.notifier).state =
                      !noPackaging,
            ),
            _filterChip(
              Icons.local_offer_outlined,
              'Offers',
              selected: offersOnly,
              onTap: () => ref.read(offersOnlyFilterProvider.notifier).state =
                  !offersOnly,
            ),
          ],
        ),
      ),
    );
  }

  void _showFilters(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const HomeFilterSheet(),
    );
  }

  Widget _buildDishList() {
    final itemsAsync = ref.watch(filteredHomeMenuItemsProvider);
    final restaurants = ref.watch(nearbyRestaurantsProvider).valueOrNull ?? [];

    return itemsAsync.when(
      loading: () => _dishSkeletonList(),
      error: (_, __) => _messageCard('Could not load food items.'),
      data: (items) {
        if (items.isEmpty) {
          return _messageCard('No dishes found. Try another category.');
        }

        final display = items.take(18).toList();
        return Padding(
          padding: EdgeInsets.only(top: 16.h),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _sectionHeader('Recommended dishes near you'),
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w),
                itemCount: display.length,
                separatorBuilder: (_, __) => SizedBox(height: 12.h),
                itemBuilder: (context, index) {
                  final item = display[index];
                  final restaurant = _restaurantForItem(item, restaurants);
                  final restaurantName = restaurant?.name ?? 'Restaurant';
                  final restaurantId =
                      item.restaurantId ?? restaurant?.id ?? '';
                  return _DishCard(
                    item: item,
                    restaurantName: restaurantName,
                    onTap: () => _showItemDetails(
                      context: context,
                      item: item,
                      restaurantId: restaurantId,
                      restaurantName: restaurantName,
                    ),
                    onAdd: () {
                      addMenuItemDirectlyToCart(
                        context: context,
                        ref: ref,
                        item: item,
                        restaurantId: restaurantId,
                        restaurantName: restaurantName,
                      );
                    },
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }

  void _showItemDetails({
    required BuildContext context,
    required MenuItem item,
    required String restaurantId,
    required String restaurantName,
  }) {
    MetaAppEventsService.logViewContent(
      contentId: item.id,
      valueToSum: item.price,
    );
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _FoodItemDetailSheet(
        item: item,
        restaurantId: restaurantId,
        restaurantName: restaurantName,
      ),
    );
  }

  Widget _buildRestaurantList() {
    final restaurantsAsync = ref.watch(nearbyRestaurantsProvider);

    return restaurantsAsync.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (restaurants) {
        if (restaurants.isEmpty) return const SizedBox.shrink();
        return Padding(
          padding: EdgeInsets.only(top: 26.h),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _sectionHeader('All restaurants near you'),
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: EdgeInsets.symmetric(horizontal: 16.w),
                itemCount: restaurants.length,
                separatorBuilder: (_, __) => SizedBox(height: 14.h),
                itemBuilder: (context, index) {
                  final restaurant = restaurants[index];
                  return _RestaurantCard(
                    restaurant: restaurant,
                    onTap: () => context.pushNamed(
                      RouteNames.restaurant,
                      pathParameters: {'id': restaurant.id},
                    ),
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }

  Restaurant? _restaurantForItem(MenuItem item, List<Restaurant> restaurants) {
    final restaurantId = item.restaurantId;
    if (restaurantId == null) {
      return restaurants.isEmpty ? null : restaurants.first;
    }
    for (final restaurant in restaurants) {
      if (restaurant.id == restaurantId) return restaurant;
    }
    return restaurants.isEmpty ? null : restaurants.first;
  }

  Widget _buildMiniCart() {
    final cart = ref.watch(cartProvider);
    if (cart.items.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: EdgeInsets.fromLTRB(12.w, 10.h, 10.w, 10.h),
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(18.r),
        border: Border.all(color: const Color(0xFFE5E7EB)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 22,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 24.r,
            backgroundColor: _green.withValues(alpha: 0.1),
            child: Icon(Icons.shopping_bag_rounded, color: _green, size: 24.sp),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Text(
              cart.restaurantName ?? 'Your cart',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.titleSmall(
                color: _text,
              ).copyWith(fontWeight: FontWeight.w900),
            ),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: _green,
              foregroundColor: Colors.white,
              padding: EdgeInsets.symmetric(horizontal: 18.w, vertical: 10.h),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
            ),
            onPressed: () => context.goNamed(RouteNames.cart),
            child: Text(
              'View Cart\n${cart.items.length} item${cart.items.length == 1 ? '' : 's'}',
              textAlign: TextAlign.center,
              style: AppTextStyles.labelMedium(
                color: Colors.white,
              ).copyWith(fontWeight: FontWeight.w900, height: 1.1),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionHeader(String title) {
    return Padding(
      padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 12.h),
      child: Text(
        title,
        style: AppTextStyles.titleLarge(
          color: _text,
        ).copyWith(fontWeight: FontWeight.w900),
      ),
    );
  }

  Widget _filterChip(
    IconData? icon,
    String label, {
    bool trailing = false,
    bool selected = false,
    VoidCallback? onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: EdgeInsets.only(right: 10.w),
        padding: EdgeInsets.symmetric(horizontal: 13.w, vertical: 10.h),
        decoration: BoxDecoration(
          color: selected ? _orange.withValues(alpha: 0.1) : _surface,
          borderRadius: BorderRadius.circular(12.r),
          border: Border.all(color: selected ? _orange : _softBorder),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, color: selected ? _orange : _text, size: 17.sp),
              SizedBox(width: 7.w),
            ],
            Text(
              label,
              style: AppTextStyles.labelLarge(
                color: selected ? _orange : _text,
              ).copyWith(fontWeight: FontWeight.w900),
            ),
            if (trailing) ...[
              SizedBox(width: 3.w),
              Icon(
                Icons.keyboard_arrow_down_rounded,
                color: selected ? _orange : _text,
                size: 18.sp,
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildHeaderAction(IconData icon) {
    return Container(
      width: 42.w,
      height: 42.w,
      decoration: BoxDecoration(
        color: _surface,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white.withValues(alpha: 0.35)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.1),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Icon(icon, color: _text, size: 21.sp),
    );
  }

  Widget _buildProfileAvatar(BuildContext context) {
    final user = ref.watch(userProfileDisplayProvider);
    final avatarUrl = user?.avatar?.trim();

    return GestureDetector(
      onTap: () => context.goNamed(RouteNames.profile),
      child: Container(
        width: 42.w,
        height: 42.w,
        clipBehavior: Clip.antiAlias,
        decoration: const BoxDecoration(
          color: Color(0xFF2F6CE5),
          shape: BoxShape.circle,
        ),
        child: avatarUrl != null && avatarUrl.isNotEmpty
            ? Image.network(
                avatarUrl,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => _avatarInitial(),
              )
            : _avatarInitial(),
      ),
    );
  }

  Widget _avatarInitial() {
    return Center(
      child: Text(
        'A',
        style: AppTextStyles.titleLarge(
          color: Colors.white,
        ).copyWith(fontWeight: FontWeight.w900),
      ),
    );
  }

  Widget _categorySkeleton() {
    return Container(
      width: 74.w,
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(14.r),
      ),
    );
  }

  Widget _dishSkeletonList() {
    return Padding(
      padding: EdgeInsets.fromLTRB(16.w, 18.h, 16.w, 0),
      child: Column(
        children: List.generate(
          4,
          (_) => Container(
            height: 132.h,
            margin: EdgeInsets.only(bottom: 12.h),
            decoration: BoxDecoration(
              color: _surface,
              borderRadius: BorderRadius.circular(18.r),
            ),
          ),
        ),
      ),
    );
  }

  Widget _messageCard(String message) {
    return Container(
      margin: EdgeInsets.fromLTRB(16.w, 18.h, 16.w, 0),
      padding: EdgeInsets.all(18.w),
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(18.r),
      ),
      child: Text(message, style: AppTextStyles.bodyMedium(color: _muted)),
    );
  }

  String _categoryKey(Category category) {
    return category.name.trim().toLowerCase().replaceAll(
      RegExp(r'[^a-z0-9]+'),
      '-',
    );
  }
}

class _CategoryTab extends StatelessWidget {
  const _CategoryTab({
    required this.category,
    required this.selected,
    required this.onTap,
  });

  final Category category;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: SizedBox(
        width: 78.w,
        child: Column(
          children: [
            Container(
              width: 62.w,
              height: 48.h,
              padding: EdgeInsets.all(6.w),
              decoration: BoxDecoration(
                color: selected ? const Color(0xFFFFF3E5) : Colors.white,
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(
                  color: selected
                      ? _HomeScreenState._orange.withValues(alpha: 0.35)
                      : const Color(0xFFE5E7EB),
                ),
              ),
              child: category.imageUrl != null && category.imageUrl!.isNotEmpty
                  ? Image.network(
                      category.imageUrl!,
                      fit: BoxFit.contain,
                      errorBuilder: (_, __, ___) => _fallbackIcon(),
                    )
                  : _fallbackIcon(),
            ),
            SizedBox(height: 7.h),
            Text(
              category.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: AppTextStyles.labelMedium(
                color: selected
                    ? _HomeScreenState._text
                    : _HomeScreenState._muted,
              ).copyWith(fontWeight: FontWeight.w900),
            ),
          ],
        ),
      ),
    );
  }

  Widget _fallbackIcon() {
    return Icon(
      Icons.restaurant_menu_rounded,
      color: _HomeScreenState._orange,
      size: 27.sp,
    );
  }
}

class _DishCard extends StatelessWidget {
  const _DishCard({
    required this.item,
    required this.restaurantName,
    required this.onTap,
    required this.onAdd,
  });

  final MenuItem item;
  final String restaurantName;
  final VoidCallback onTap;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    final originalPrice = (item.price * 2).round();
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.all(12.w),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE9ECEF)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(right: 12.w),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          item.isVeg
                              ? Icons.crop_square_rounded
                              : Icons.change_history,
                          color: item.isVeg ? Colors.green : Colors.redAccent,
                          size: 16.sp,
                        ),
                        SizedBox(width: 5.w),
                        Expanded(
                          child: Text(
                            restaurantName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppTextStyles.labelSmall(
                              color: _HomeScreenState._muted,
                            ).copyWith(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 7.h),
                    Text(
                      item.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.titleMedium(
                        color: _HomeScreenState._text,
                      ).copyWith(fontWeight: FontWeight.w900, height: 1.08),
                    ),
                    SizedBox(height: 7.h),
                    Wrap(
                      spacing: 7.w,
                      runSpacing: 3.h,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(
                          '₹${item.price.toStringAsFixed(item.price % 1 == 0 ? 0 : 2)}',
                          style: AppTextStyles.titleSmall(
                            color: _HomeScreenState._text,
                          ).copyWith(fontWeight: FontWeight.w900),
                        ),
                        Text(
                          '₹$originalPrice',
                          style: AppTextStyles.labelMedium(
                            color: _HomeScreenState._muted,
                          ).copyWith(decoration: TextDecoration.lineThrough),
                        ),
                        Text(
                          '50% OFF',
                          style: AppTextStyles.labelMedium(
                            color: Colors.blue.shade700,
                          ).copyWith(fontWeight: FontWeight.w900),
                        ),
                      ],
                    ),
                    if ((item.description ?? '').trim().isNotEmpty) ...[
                      SizedBox(height: 8.h),
                      Text(
                        item.description!.trim(),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.bodySmall(
                          color: _HomeScreenState._muted,
                        ),
                      ),
                    ],
                    SizedBox(height: 8.h),
                    Text(
                      'Tap to view details',
                      style: AppTextStyles.labelSmall(
                        color: _HomeScreenState._orange,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(
              width: 112.w,
              child: Column(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(14.r),
                    child: _itemImage(),
                  ),
                  Transform.translate(
                    offset: Offset(0, -17.h),
                    child: InkWell(
                      onTap: item.isAvailable ? onAdd : null,
                      borderRadius: BorderRadius.circular(10.r),
                      child: Container(
                        width: 92.w,
                        height: 38.h,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(10.r),
                          border: Border.all(color: _HomeScreenState._green),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.1),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Text(
                          item.isAvailable ? 'ADD +' : 'SOLD',
                          style: AppTextStyles.labelLarge(
                            color: _HomeScreenState._green,
                          ).copyWith(fontWeight: FontWeight.w900),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _itemImage() {
    final imageUrl = item.imageUrl?.trim();
    if (imageUrl == null || imageUrl.isEmpty) return _imageFallback();
    return Image.network(
      imageUrl,
      width: 112.w,
      height: 96.h,
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => _imageFallback(),
    );
  }

  Widget _imageFallback() {
    return Container(
      width: 112.w,
      height: 96.h,
      color: const Color(0xFFF3F4F6),
      child: Icon(Icons.fastfood_rounded, color: Colors.grey, size: 30.sp),
    );
  }
}

class _FoodItemDetailSheet extends ConsumerStatefulWidget {
  const _FoodItemDetailSheet({
    required this.item,
    required this.restaurantId,
    required this.restaurantName,
  });

  final MenuItem item;
  final String restaurantId;
  final String restaurantName;

  @override
  ConsumerState<_FoodItemDetailSheet> createState() =>
      _FoodItemDetailSheetState();
}

class _FoodItemDetailSheetState extends ConsumerState<_FoodItemDetailSheet> {
  final _requestController = TextEditingController();
  int _quantity = 1;

  @override
  void dispose() {
    _requestController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final originalPrice = (item.price * 2).round();
    final total = item.price * _quantity;

    return FractionallySizedBox(
      heightFactor: 0.9,
      child: Container(
        decoration: BoxDecoration(
          color: const Color(0xFFF8F7F5),
          borderRadius: BorderRadius.vertical(top: Radius.circular(28.r)),
        ),
        child: Stack(
          children: [
            Column(
              children: [
                Expanded(
                  child: ListView(
                    padding: EdgeInsets.fromLTRB(16.w, 14.h, 16.w, 118.h),
                    physics: const BouncingScrollPhysics(),
                    children: [
                      _heroCard(item, originalPrice),
                      SizedBox(height: 16.h),
                      _requestCard(),
                      SizedBox(height: 16.h),
                      _infoCard(),
                    ],
                  ),
                ),
              ],
            ),
            Positioned(
              top: 14.h,
              right: 18.w,
              child: _roundIconButton(
                icon: Icons.close_rounded,
                onTap: () => Navigator.pop(context),
              ),
            ),
            Positioned(left: 0, right: 0, bottom: 0, child: _bottomBar(total)),
          ],
        ),
      ),
    );
  }

  Widget _heroCard(MenuItem item, int originalPrice) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFE9ECEF)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            children: [
              _largeItemImage(item),
              Positioned(
                left: 14.w,
                top: 14.h,
                child: Container(
                  padding: EdgeInsets.symmetric(
                    horizontal: 10.w,
                    vertical: 6.h,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.62),
                    borderRadius: BorderRadius.circular(999.r),
                  ),
                  child: Text(
                    '30-40% lower than Swiggy & Zomato',
                    style: AppTextStyles.labelSmall(
                      color: Colors.white,
                    ).copyWith(fontWeight: FontWeight.w900),
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(16.w, 15.h, 16.w, 18.h),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    _vegMarker(item.isVeg),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Text(
                        widget.restaurantName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.labelMedium(
                          color: _HomeScreenState._muted,
                        ).copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12.h),
                Text(
                  item.name,
                  style: AppTextStyles.titleLarge(
                    color: _HomeScreenState._text,
                  ).copyWith(fontWeight: FontWeight.w900, height: 1.08),
                ),
                SizedBox(height: 8.h),
                Wrap(
                  spacing: 8.w,
                  runSpacing: 4.h,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      '₹${item.price.toStringAsFixed(item.price % 1 == 0 ? 0 : 2)}',
                      style: AppTextStyles.titleMedium(
                        color: _HomeScreenState._text,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                    Text(
                      '₹$originalPrice',
                      style: AppTextStyles.labelLarge(
                        color: _HomeScreenState._muted,
                      ).copyWith(decoration: TextDecoration.lineThrough),
                    ),
                    Text(
                      '50% OFF',
                      style: AppTextStyles.labelLarge(
                        color: Colors.blue.shade700,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                  ],
                ),
                if ((item.description ?? '').trim().isNotEmpty) ...[
                  SizedBox(height: 12.h),
                  Text(
                    item.description!.trim(),
                    style: AppTextStyles.bodyMedium(
                      color: _HomeScreenState._muted,
                    ).copyWith(height: 1.35),
                  ),
                ],
                SizedBox(height: 14.h),
                Row(
                  children: [
                    Container(
                      width: 52.w,
                      height: 5.h,
                      decoration: BoxDecoration(
                        color: _HomeScreenState._green,
                        borderRadius: BorderRadius.circular(999.r),
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text(
                      item.isBestseller ? 'Bestseller' : 'Highly reordered',
                      style: AppTextStyles.labelLarge(
                        color: _HomeScreenState._muted,
                      ).copyWith(fontWeight: FontWeight.w800),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _requestCard() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE9ECEF)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Add a cooking request (optional)',
                  style: AppTextStyles.titleMedium(
                    color: _HomeScreenState._text,
                  ).copyWith(fontWeight: FontWeight.w900),
                ),
              ),
              Icon(
                Icons.info_outline_rounded,
                color: _HomeScreenState._muted,
                size: 20.sp,
              ),
            ],
          ),
          SizedBox(height: 12.h),
          TextField(
            controller: _requestController,
            maxLength: 100,
            maxLines: 3,
            decoration: InputDecoration(
              hintText: "e.g. Don't make it too spicy",
              counterStyle: AppTextStyles.labelSmall(
                color: _HomeScreenState._muted,
              ),
              filled: true,
              fillColor: const Color(0xFFF8F7F5),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16.r),
                borderSide: BorderSide.none,
              ),
              contentPadding: EdgeInsets.all(14.w),
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoCard() {
    return Container(
      padding: EdgeInsets.all(16.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22.r),
        border: Border.all(color: const Color(0xFFE9ECEF)),
      ),
      child: Row(
        children: [
          Icon(
            Icons.verified_rounded,
            color: _HomeScreenState._green,
            size: 22.sp,
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: Text(
              'Direct restaurant pricing with live backend availability.',
              style: AppTextStyles.bodyMedium(
                color: _HomeScreenState._muted,
              ).copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar(double total) {
    return SafeArea(
      top: false,
      child: Container(
        padding: EdgeInsets.fromLTRB(16.w, 12.h, 16.w, 14.h),
        decoration: BoxDecoration(
          color: Colors.white,
          border: const Border(top: BorderSide(color: Color(0xFFE9ECEF))),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.08),
              blurRadius: 16,
              offset: const Offset(0, -5),
            ),
          ],
        ),
        child: Row(
          children: [
            Container(
              height: 50.h,
              decoration: BoxDecoration(
                color: _HomeScreenState._green.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(14.r),
                border: Border.all(color: _HomeScreenState._green),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    onPressed: _quantity == 1
                        ? null
                        : () => setState(() => _quantity--),
                    icon: const Icon(Icons.remove_rounded),
                    color: _HomeScreenState._green,
                  ),
                  SizedBox(
                    width: 26.w,
                    child: Text(
                      '$_quantity',
                      textAlign: TextAlign.center,
                      style: AppTextStyles.titleMedium(
                        color: _HomeScreenState._text,
                      ).copyWith(fontWeight: FontWeight.w900),
                    ),
                  ),
                  IconButton(
                    onPressed: () => setState(() => _quantity++),
                    icon: const Icon(Icons.add_rounded),
                    color: _HomeScreenState._green,
                  ),
                ],
              ),
            ),
            SizedBox(width: 12.w),
            Expanded(
              child: FilledButton(
                onPressed:
                    widget.item.isAvailable && widget.restaurantId.isNotEmpty
                    ? _addToCart
                    : null,
                style: FilledButton.styleFrom(
                  backgroundColor: _HomeScreenState._green,
                  foregroundColor: Colors.white,
                  disabledBackgroundColor: Colors.grey.shade300,
                  minimumSize: Size.fromHeight(50.h),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14.r),
                  ),
                ),
                child: Text(
                  widget.item.isAvailable
                      ? 'Add item ₹${total.toStringAsFixed(total % 1 == 0 ? 0 : 2)}'
                      : 'Sold out',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.titleMedium(
                    color: Colors.white,
                  ).copyWith(fontWeight: FontWeight.w900),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _addToCart() {
    ref
        .read(cartProvider.notifier)
        .addItem(
          item: widget.item,
          quantity: _quantity,
          restaurantId: widget.restaurantId,
          restaurantName: widget.restaurantName,
          specialInstructions: _requestController.text,
        );
    Navigator.pop(context);
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text('${widget.item.name} added to cart'),
          duration: const Duration(seconds: 2),
        ),
      );
  }

  Widget _largeItemImage(MenuItem item) {
    final imageUrl = item.imageUrl?.trim();
    if (imageUrl == null || imageUrl.isEmpty) {
      return Container(
        height: 260.h,
        color: const Color(0xFFF3F4F6),
        alignment: Alignment.center,
        child: Icon(
          Icons.fastfood_rounded,
          color: Colors.grey.shade500,
          size: 46.sp,
        ),
      );
    }
    return Image.network(
      imageUrl,
      width: double.infinity,
      height: 260.h,
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => Container(
        height: 260.h,
        color: const Color(0xFFF3F4F6),
        alignment: Alignment.center,
        child: Icon(
          Icons.fastfood_rounded,
          color: Colors.grey.shade500,
          size: 46.sp,
        ),
      ),
    );
  }

  Widget _vegMarker(bool isVeg) {
    final color = isVeg ? _HomeScreenState._green : Colors.redAccent;
    return Container(
      width: 18.w,
      height: 18.w,
      decoration: BoxDecoration(
        border: Border.all(color: color, width: 1.8),
        borderRadius: BorderRadius.circular(4.r),
      ),
      alignment: Alignment.center,
      child: Container(
        width: 8.w,
        height: 8.w,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      ),
    );
  }

  Widget _roundIconButton({required IconData icon, VoidCallback? onTap}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999.r),
      child: Container(
        width: 40.w,
        height: 40.w,
        decoration: BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
          border: Border.all(color: const Color(0xFFE9ECEF)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.07),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Icon(icon, color: _HomeScreenState._text, size: 20.sp),
      ),
    );
  }
}

class _RestaurantCard extends StatelessWidget {
  const _RestaurantCard({required this.restaurant, required this.onTap});

  final Restaurant restaurant;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18.r),
          border: Border.all(color: const Color(0xFFE9ECEF)),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Image.network(
              restaurant.imageUrl,
              width: double.infinity,
              height: 164.h,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(
                height: 164.h,
                color: const Color(0xFFF3F4F6),
                child: Icon(Icons.restaurant_rounded, size: 40.sp),
              ),
            ),
            Padding(
              padding: EdgeInsets.all(12.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          restaurant.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.titleMedium(
                            color: _HomeScreenState._text,
                          ).copyWith(fontWeight: FontWeight.w900),
                        ),
                      ),
                      Container(
                        padding: EdgeInsets.symmetric(
                          horizontal: 7.w,
                          vertical: 4.h,
                        ),
                        decoration: BoxDecoration(
                          color: _HomeScreenState._green,
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.star_rounded,
                              color: Colors.white,
                              size: 13.sp,
                            ),
                            SizedBox(width: 2.w),
                            Text(
                              restaurant.rating.toStringAsFixed(1),
                              style: AppTextStyles.labelSmall(
                                color: Colors.white,
                              ).copyWith(fontWeight: FontWeight.w900),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 5.h),
                  Text(
                    restaurant.cuisine,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.bodySmall(
                      color: _HomeScreenState._muted,
                    ).copyWith(fontWeight: FontWeight.w700),
                  ),
                  SizedBox(height: 8.h),
                  Row(
                    children: [
                      Icon(
                        Icons.timer_outlined,
                        size: 16.sp,
                        color: _HomeScreenState._muted,
                      ),
                      SizedBox(width: 5.w),
                      Text(
                        '${restaurant.deliveryTime} • ${_displayDistance(restaurant)}',
                        style: AppTextStyles.labelMedium(
                          color: _HomeScreenState._muted,
                        ).copyWith(fontWeight: FontWeight.w800),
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

  String _displayDistance(Restaurant restaurant) {
    if (restaurant.distanceKm != null) {
      return '${restaurant.distanceKm!.toStringAsFixed(1)} km';
    }
    if (restaurant.distance.trim().isNotEmpty) return restaurant.distance;
    return 'Nearby';
  }
}
