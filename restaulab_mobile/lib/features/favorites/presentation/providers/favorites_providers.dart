import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../restaurant/data/models/menu_item_model.dart';
import '../../data/repositories/favorites_repository.dart';

/// Favorites State
class FavoritesState {
  final List<Map<String, dynamic>> items;
  final bool isLoading;
  final bool hasLoaded;
  final String? error;

  const FavoritesState({
    this.items = const [],
    this.isLoading = false,
    this.hasLoaded = false,
    this.error,
  });

  FavoritesState copyWith({
    List<Map<String, dynamic>>? items,
    bool? isLoading,
    bool? hasLoaded,
    String? error,
  }) {
    return FavoritesState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      hasLoaded: hasLoaded ?? this.hasLoaded,
      error: error,
    );
  }
}

/// Favorites Notifier
class FavoritesNotifier extends StateNotifier<FavoritesState> {
  final FavoritesRepository _repository;

  FavoritesNotifier({required FavoritesRepository repository})
    : _repository = repository,
      super(const FavoritesState());

  /// Load all favorites
  Future<void> loadFavorites() async {
    state = state.copyWith(isLoading: true, error: null);
    var items = state.items;
    String? error;

    try {
      items = await _repository.getFavoriteItems();
    } catch (e) {
      error ??= e.toString().replaceFirst('Exception: ', '');
    }

    state = state.copyWith(
      items: items,
      isLoading: false,
      hasLoaded: true,
      error: error,
    );
  }

  /// Toggle item favorite
  Future<void> toggleItemFavorite(
    String itemId, {
    MenuItem? item,
    String? restaurantId,
  }) async {
    final isFavorite = state.items.any((i) => i['id'] == itemId);
    try {
      if (isFavorite) {
        await _repository.removeFavoriteItem(itemId);
        state = state.copyWith(
          items: state.items.where((i) => i['id'] != itemId).toList(),
        );
      } else {
        if (item == null) {
          return;
        }

        await _repository.addFavoriteItem(item, restaurantId: restaurantId);
        final itemJson = item.toJson()
          ..['restaurantId'] = item.restaurantId ?? restaurantId
          ..['addedAt'] = DateTime.now().toIso8601String();
        state = state.copyWith(
          items: [itemJson, ...state.items.where((i) => i['id'] != itemId)],
        );
      }
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }
}

/// Favorites Notifier Provider
final favoritesNotifierProvider =
    StateNotifierProvider<FavoritesNotifier, FavoritesState>((ref) {
      return FavoritesNotifier(
        repository: ref.read(favoritesRepositoryProvider),
      );
    });

/// Is Menu Item Favorited Provider
final isItemFavoritedProvider = Provider.family<bool, String>((ref, itemId) {
  final state = ref.watch(favoritesNotifierProvider);
  return state.items.any((item) => item['id'] == itemId);
});
