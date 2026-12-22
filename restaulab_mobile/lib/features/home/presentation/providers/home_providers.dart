import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import '../../../../core/services/location_service.dart';

import '../../data/models/restaurant_model.dart';
import '../../data/models/category_model.dart';
import '../../data/models/promotion_model.dart';
import '../../data/repositories/home_repository.dart';

import '../../../restaurant/data/models/menu_item_model.dart';
import '../../../restaurant/data/repositories/restaurant_repository.dart';

/// Nearby Restaurants Provider
final nearbyRestaurantsProvider = FutureProvider<List<Restaurant>>((ref) async {
  final repository = ref.read(homeRepositoryProvider);
  final selectedLocation = ref.watch(selectedLocationProvider);

  final restaurants = await repository.getNearbyRestaurants(
    latitude: selectedLocation?.latitude,
    longitude: selectedLocation?.longitude,
  );

  return _sortRestaurantsForLocation(restaurants, selectedLocation);
});

/// Categories Provider
final categoriesProvider = FutureProvider<List<Category>>((ref) async {
  final repository = ref.read(homeRepositoryProvider);
  final restaurant = await ref.watch(homeRestaurantProvider.future);
  if (restaurant == null) return [];
  return await repository.getCategories(restaurant.id);
});

/// Promotions Provider
final promotionsProvider = FutureProvider<List<Promotion>>((ref) async {
  final repository = ref.read(homeRepositoryProvider);
  return await repository.getPromotions();
});

/// Home app settings Provider
final homeAppSettingsProvider = FutureProvider<Map<String, dynamic>>((
  ref,
) async {
  final repository = ref.read(homeRepositoryProvider);
  return await repository.getAppSettings('home');
});

/// Home Search Query Provider (Used on Home Screen)
final homeSearchQueryProvider = StateProvider<String>((ref) => '');

/// Manual Restaurant Selection Provider
final selectedRestaurantIdProvider = StateProvider<String?>((ref) => null);

/// Selected Category Filter
final selectedCategoryIdProvider = StateProvider<String?>((ref) => null);

/// Veg/Non-Veg Filter (0 = All, 1 = Veg, 2 = Non-Veg)
final vegFilterProvider = StateProvider<int>((ref) => 0);

/// Quick price filter for home feed
final under200FilterProvider = StateProvider<bool>((ref) => false);

/// Quick packaging-fee filter for home feed
final noPackagingChargesFilterProvider = StateProvider<bool>((ref) => false);

/// Quick offers filter for home feed
final offersOnlyFilterProvider = StateProvider<bool>((ref) => false);

/// The first nearby restaurant (used to anchor home menu items)
final homeRestaurantProvider = FutureProvider<Restaurant?>((ref) async {
  final restaurants = await ref.watch(nearbyRestaurantsProvider.future);
  if (restaurants.isEmpty) return null;

  return restaurants.first;
});

List<Restaurant> _sortRestaurantsForLocation(
  List<Restaurant> restaurants,
  LocationData? location,
) {
  final sorted = [...restaurants];
  sorted.sort((a, b) {
    final aDistance = _distanceFromLocation(a, location);
    final bDistance = _distanceFromLocation(b, location);

    if (aDistance == null && bDistance == null) return 0;
    if (aDistance == null) return 1;
    if (bDistance == null) return -1;
    return aDistance.compareTo(bDistance);
  });
  return sorted;
}

double? _distanceFromLocation(Restaurant restaurant, LocationData? location) {
  if (location != null &&
      restaurant.latitude != null &&
      restaurant.longitude != null) {
    if (restaurant.distanceKm != null) return restaurant.distanceKm;

    return Geolocator.distanceBetween(
          location.latitude,
          location.longitude,
          restaurant.latitude!,
          restaurant.longitude!,
        ) /
        1000;
  }

  return _parseDistanceKm(restaurant.distance);
}

double? _parseDistanceKm(String distance) {
  final normalized = distance.trim().toLowerCase();
  final match = RegExp(r'([0-9]+(?:\.[0-9]+)?)').firstMatch(normalized);
  if (match == null) return null;

  final value = double.tryParse(match.group(1)!);
  if (value == null) return null;

  if (normalized.contains('meter') ||
      (!normalized.contains('km') && normalized.endsWith('m'))) {
    return value / 1000;
  }
  return value;
}

/// All Home Menu Items Provider (Fetches from multiple nearby restaurants)
final allHomeMenuItemsProvider = FutureProvider<List<MenuItem>>((ref) async {
  final restaurants = await ref
      .watch(nearbyRestaurantsProvider.future)
      .catchError((_) => <Restaurant>[]);
  if (restaurants.isEmpty) return [];

  final repository = ref.read(restaurantRepositoryProvider);
  final nearbyRestaurants = restaurants.take(8).toList();
  final menuGroups = await Future.wait(
    nearbyRestaurants.map((restaurant) async {
      try {
        final items = await repository.getMenuItems(restaurant.id);
        return items.map((item) {
          if (item.restaurantId != null) return item;
          return MenuItem(
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price,
            imageUrl: item.imageUrl,
            isVeg: item.isVeg,
            isBestseller: item.isBestseller,
            category: item.category,
            addons: item.addons,
            customizations: item.customizations,
            isAvailable: item.isAvailable,
            remainingStock: item.remainingStock,
            restaurantId: restaurant.id,
          );
        }).toList();
      } catch (_) {
        return <MenuItem>[];
      }
    }),
  );

  final remoteItems = menuGroups.expand((items) => items).toList();
  return remoteItems;
});

/// Filtered Home Menu Items Provider
final filteredHomeMenuItemsProvider = FutureProvider<List<MenuItem>>((
  ref,
) async {
  // Wait for all menu items to load
  final allItems = await ref.watch(allHomeMenuItemsProvider.future);

  // Watch the filter states
  final selectedCategoryKey = ref.watch(selectedCategoryIdProvider);
  final vegFilter = ref.watch(vegFilterProvider);
  final under200Only = ref.watch(under200FilterProvider);
  final noPackagingOnly = ref.watch(noPackagingChargesFilterProvider);
  final offersOnly = ref.watch(offersOnlyFilterProvider);
  final searchQuery = ref.watch(homeSearchQueryProvider).toLowerCase();
  final noPackagingRestaurantIds = noPackagingOnly
      ? await _noPackagingRestaurantIds(ref)
      : <String>{};

  return allItems.where((item) {
    // 1. Category Filter.
    // Backend menu items may carry either the category name or a slug-like key.
    if (selectedCategoryKey != null &&
        _categoryKey(item.category) != _categoryKey(selectedCategoryKey)) {
      return false;
    }

    // 2. Veg/Non-Veg Filter
    if (vegFilter == 1 && !item.isVeg) {
      return false;
    }
    if (vegFilter == 2 && item.isVeg) {
      return false;
    }

    // 3. Quick Price Filter
    if (under200Only && item.price > 200) {
      return false;
    }

    // 4. No packaging charges filter. If the API has no packaging signal yet,
    // keep seeded menus visible instead of making the home feed look broken.
    if (noPackagingOnly &&
        noPackagingRestaurantIds.isNotEmpty &&
        !noPackagingRestaurantIds.contains(item.restaurantId)) {
      return false;
    }

    // 5. Offers filter. The consumer feed applies a price-promise discount
    // badge to each available dish, so available dishes qualify here.
    if (offersOnly && !item.isAvailable) {
      return false;
    }

    // 6. Search Query Filter
    if (searchQuery.isNotEmpty) {
      final nameMatches = item.name.toLowerCase().contains(searchQuery);
      final descMatches =
          item.description?.toLowerCase().contains(searchQuery) ?? false;
      if (!nameMatches && !descMatches) {
        return false;
      }
    }

    return true;
  }).toList();
});

Future<Set<String>> _noPackagingRestaurantIds(Ref ref) async {
  final restaurants = await ref.watch(nearbyRestaurantsProvider.future);
  return restaurants
      .where((restaurant) {
        final hasNoPackagingTag = restaurant.tags.any((tag) {
          final normalized = tag.toLowerCase();
          return normalized.contains('no packaging') ||
              normalized.contains('free packaging') ||
              normalized.contains('zero packaging');
        });
        return hasNoPackagingTag || restaurant.deliveryFee == 0;
      })
      .map((restaurant) => restaurant.id)
      .toSet();
}

String _categoryKey(String value) {
  return value.trim().toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-');
}

typedef CategoryItemsFilter = ({String categoryId, String categoryName});

/// Dedicated menu items for a category listing screen.
final categoryMenuItemsProvider =
    FutureProvider.family<List<MenuItem>, CategoryItemsFilter>((
      ref,
      filter,
    ) async {
      final allItems = await ref.watch(allHomeMenuItemsProvider.future);
      final categoryId = filter.categoryId.toLowerCase();
      final categoryName = filter.categoryName.toLowerCase();

      return allItems.where((item) {
        final itemCategory = item.category.toLowerCase();
        final itemCategorySlug = itemCategory.replaceAll(RegExp(r'\s+'), '-');
        return itemCategorySlug == categoryId || itemCategory == categoryName;
      }).toList();
    });

// We keep the old search results provider just in case other screens use it
final searchQueryProvider = StateProvider<String>((ref) => '');

final searchResultsProvider = FutureProvider<List<Restaurant>>((ref) async {
  final query = ref.watch(searchQueryProvider);
  if (query.isEmpty) return [];

  final repository = ref.read(homeRepositoryProvider);
  return await repository.searchRestaurants(query);
});
