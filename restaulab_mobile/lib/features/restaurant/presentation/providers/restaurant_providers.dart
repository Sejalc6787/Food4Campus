import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/menu_item_model.dart';
import '../../data/repositories/restaurant_repository.dart';
import '../../../home/data/models/restaurant_model.dart';
import '../../../home/data/repositories/home_repository.dart';

export '../../data/models/menu_item_model.dart';
export '../../../cart/presentation/providers/cart_providers.dart';

/// Restaurant Detail Provider
final restaurantDetailProvider = FutureProvider.autoDispose
    .family<Restaurant?, String>((ref, id) async {
  final repository = ref.read(homeRepositoryProvider);
  return await repository.getRestaurantById(id);
});

/// Menu Items Provider
/// autoDispose so re-entering a restaurant refetches the menu instead of
/// serving a stale cached list for the lifetime of the app session.
final menuItemsProvider = FutureProvider.autoDispose
    .family<List<MenuItem>, String>((ref, restaurantId) async {
  final repository = ref.read(restaurantRepositoryProvider);
  return await repository.getMenuItems(restaurantId);
});

/// Restaurant Search Query Provider
final restaurantSearchQueryProvider = StateProvider<String>((ref) => '');

/// Restaurant Search Results Provider
final restaurantSearchResultsProvider =
    FutureProvider.family<List<MenuItem>, String>((ref, restaurantId) async {
      final query = ref.watch(restaurantSearchQueryProvider);
      if (query.isEmpty) return [];

      final repository = ref.read(restaurantRepositoryProvider);
      return await repository.searchMenuItems(restaurantId, query);
    });

// ── Restaurant Detail Screen State Providers ──

/// Selected sidebar category (null = "Recommended" = show all)
/// Scoped per restaurant so switching restaurants doesn't leak filter state.
final selectedMenuCategoryProvider = StateProvider.autoDispose
    .family<String?, String>((ref, restaurantId) => null);

/// Filter: show only veg items
final menuVegFilterProvider = StateProvider.autoDispose
    .family<bool, String>((ref, restaurantId) => false);

/// Filter: show only non-veg items
final menuNonVegFilterProvider = StateProvider.autoDispose
    .family<bool, String>((ref, restaurantId) => false);

/// Filter: show only bestseller items
final menuBestsellerFilterProvider = StateProvider.autoDispose
    .family<bool, String>((ref, restaurantId) => false);

/// Extracts unique sorted category names from the menu items list
final menuCategoryNamesProvider = Provider.family<List<String>, String>((
  ref,
  restaurantId,
) {
  final itemsAsync = ref.watch(menuItemsProvider(restaurantId));
  return itemsAsync.maybeWhen(
    data: (items) {
      final seen = <String>{};
      final names = <String>[];
      for (final item in items) {
        if (seen.add(item.category)) {
          names.add(item.category);
        }
      }
      return names;
    },
    orElse: () => [],
  );
});

/// Filtered menu items based on category + filter chip state
final filteredMenuItemsProvider =
    Provider.family<AsyncValue<List<MenuItem>>, String>((ref, restaurantId) {
      final itemsAsync = ref.watch(menuItemsProvider(restaurantId));
      final selectedCategory = ref.watch(
        selectedMenuCategoryProvider(restaurantId),
      );
      final vegOnly = ref.watch(menuVegFilterProvider(restaurantId));
      final nonVegOnly = ref.watch(menuNonVegFilterProvider(restaurantId));
      final bestsellerOnly = ref.watch(
        menuBestsellerFilterProvider(restaurantId),
      );

      return itemsAsync.whenData((items) {
        var filtered = items.toList();

        // Category filter
        if (selectedCategory != null) {
          filtered = filtered
              .where((i) => i.category == selectedCategory)
              .toList();
        }

        // Veg / Non-Veg (mutually exclusive)
        if (vegOnly) {
          filtered = filtered.where((i) => i.isVeg).toList();
        } else if (nonVegOnly) {
          filtered = filtered.where((i) => !i.isVeg).toList();
        }

        // Bestseller
        if (bestsellerOnly) {
          filtered = filtered.where((i) => i.isBestseller).toList();
        }

        return filtered;
      });
    });
