import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/review_model.dart';
import '../../data/repositories/reviews_repository.dart';

export '../../data/models/review_model.dart';

/// Reviews State
class ReviewsState {
  final List<Review> reviews;
  final bool isLoading;
  final String? error;
  final bool isSubmitting;

  const ReviewsState({
    this.reviews = const [],
    this.isLoading = false,
    this.error,
    this.isSubmitting = false,
  });

  ReviewsState copyWith({
    List<Review>? reviews,
    bool? isLoading,
    String? error,
    bool? isSubmitting,
  }) {
    return ReviewsState(
      reviews: reviews ?? this.reviews,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      isSubmitting: isSubmitting ?? this.isSubmitting,
    );
  }
}

/// Reviews Notifier
class ReviewsNotifier extends StateNotifier<ReviewsState> {
  final ReviewsRepository _repository;

  ReviewsNotifier({required ReviewsRepository repository})
      : _repository = repository,
        super(const ReviewsState());

  /// Load reviews
  Future<void> loadReviews() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final reviews = await _repository.getMyReviews();
      state = state.copyWith(
        reviews: reviews,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  /// Submit a review
  Future<bool> submitReview({
    required String orderId,
    required int rating,
    String? menuItemId,
    String? comment,
    List<String>? photoUrls,
  }) async {
    state = state.copyWith(isSubmitting: true, error: null);
    try {
      final review = await _repository.submitReview(
        orderId: orderId,
        rating: rating,
        menuItemId: menuItemId,
        comment: comment,
        photoUrls: photoUrls,
      );
      state = state.copyWith(
        reviews: [review, ...state.reviews],
        isSubmitting: false,
      );
      return true;
    } catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }

  /// Delete a review
  Future<bool> deleteReview(String reviewId) async {
    try {
      await _repository.deleteReview(reviewId);
      state = state.copyWith(
        reviews: state.reviews.where((r) => r.id != reviewId).toList(),
      );
      return true;
    } catch (e) {
      state = state.copyWith(
        error: e.toString().replaceFirst('Exception: ', ''),
      );
      return false;
    }
  }
}

/// Reviews Notifier Provider
final reviewsNotifierProvider =
    StateNotifierProvider<ReviewsNotifier, ReviewsState>((ref) {
  return ReviewsNotifier(
    repository: ref.read(reviewsRepositoryProvider),
  );
});

/// My Reviews Provider
final myReviewsProvider = Provider<List<Review>>((ref) {
  return ref.watch(reviewsNotifierProvider).reviews;
});
