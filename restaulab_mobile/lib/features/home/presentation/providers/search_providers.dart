import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../data/models/restaurant_model.dart';
import '../../data/repositories/home_repository.dart';
import '../../../restaurant/data/models/menu_item_model.dart';
import 'home_providers.dart';

// --- Recent Searches ---

final recentSearchesProvider =
    StateNotifierProvider<RecentSearchesNotifier, List<String>>((ref) {
      return RecentSearchesNotifier();
    });

class RecentSearchesNotifier extends StateNotifier<List<String>> {
  static const _key = 'recent_searches';

  RecentSearchesNotifier() : super([]) {
    _load();
  }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final items = prefs.getStringList(_key) ?? [];
    state = items;
  }

  Future<void> addSearch(String query) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) return;

    final newList = List<String>.from(state);
    newList.remove(trimmed);
    newList.insert(0, trimmed);
    if (newList.length > 20) {
      newList.removeLast();
    }
    state = newList;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_key, state);
  }

  Future<void> removeSearch(String query) async {
    final newList = List<String>.from(state);
    newList.remove(query);
    state = newList;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_key, state);
  }

  Future<void> clearAll() async {
    state = [];
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_key);
  }
}

// --- Search Form State ---

final searchScreenQueryProvider = StateProvider<String>((ref) => '');
final searchVegFilterProvider = StateProvider<bool>((ref) => false);
final searchRatingFilterProvider = StateProvider<bool>((ref) => false);
final searchSpicyFilterProvider = StateProvider<bool>((ref) => false);

// --- Restaurant Results ---

final searchScreenRestaurantsProvider = FutureProvider<List<Restaurant>>((
  ref,
) async {
  final query = ref.watch(searchScreenQueryProvider).trim();
  if (query.isEmpty) return [];

  final repository = ref.read(homeRepositoryProvider);
  return repository.searchRestaurants(query);
});

// --- Filtered Menu Items ---

final searchScreenMenuItemsProvider = FutureProvider<List<MenuItem>>((
  ref,
) async {
  final query = ref.watch(searchScreenQueryProvider).toLowerCase();
  final isVegOnly = ref.watch(searchVegFilterProvider);
  final isRating4Plus = ref.watch(searchRatingFilterProvider);
  final isSpicy = ref.watch(searchSpicyFilterProvider);

  // Fetch all menu items from the nearby restaurant using the existing provider
  final allItems = await ref.watch(allHomeMenuItemsProvider.future);

  return allItems.where((item) {
    // Query filter
    if (query.isNotEmpty) {
      final nameMatches = item.name.toLowerCase().contains(query);
      final descMatches =
          item.description?.toLowerCase().contains(query) ?? false;
      if (!nameMatches && !descMatches) {
        return false;
      }
    }

    // Chips filter
    if (isVegOnly && !item.isVeg) {
      return false;
    }

    if (isRating4Plus && !item.isBestseller) {
      // Using isBestseller as a proxy for Rating 4.0+
      return false;
    }

    if (isSpicy) {
      // Text match for spicy
      final nameLower = item.name.toLowerCase();
      final descLower = item.description?.toLowerCase() ?? '';
      final hasSpicyKeyword =
          nameLower.contains('spicy') ||
          nameLower.contains('chilli') ||
          nameLower.contains('chili') ||
          nameLower.contains('pepper') ||
          descLower.contains('spicy') ||
          descLower.contains('chilli') ||
          descLower.contains('chili') ||
          descLower.contains('pepper');
      if (!hasSpicyKeyword) {
        return false;
      }
    }

    return true;
  }).toList();
});
