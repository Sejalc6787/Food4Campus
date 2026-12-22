import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:go_router/go_router.dart';

import '../../../reviews/data/models/review_model.dart';
import '../../../reviews/data/repositories/reviews_repository.dart';

final restaurantReviewsProvider = FutureProvider.family<List<Review>, String>((
  ref,
  restaurantId,
) {
  final repository = ref.read(reviewsRepositoryProvider);
  return repository.getRestaurantReviews(restaurantId);
});

final restaurantReviewStatsProvider =
    FutureProvider.family<Map<String, dynamic>, String>((ref, restaurantId) {
      final repository = ref.read(reviewsRepositoryProvider);
      return repository.getRestaurantReviewStats(restaurantId);
    });

class CustomerReviewsSheet extends ConsumerStatefulWidget {
  final String restaurantId;
  final String restaurantName;
  final double averageRating;
  final int reviewCount;
  final String? menuItemId;

  const CustomerReviewsSheet({
    super.key,
    required this.restaurantId,
    required this.restaurantName,
    required this.averageRating,
    required this.reviewCount,
    this.menuItemId,
  });

  static Future<void> show(
    BuildContext context, {
    required String restaurantId,
    required String restaurantName,
    required double averageRating,
    required int reviewCount,
    String? menuItemId,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => CustomerReviewsSheet(
        restaurantId: restaurantId,
        restaurantName: restaurantName,
        averageRating: averageRating,
        reviewCount: reviewCount,
        menuItemId: menuItemId,
      ),
    );
  }

  @override
  ConsumerState<CustomerReviewsSheet> createState() =>
      _CustomerReviewsSheetState();
}

class _CustomerReviewsSheetState extends ConsumerState<CustomerReviewsSheet> {
  @override
  void initState() {
    super.initState();
    // Always invalidate so reviews are always fresh when sheet opens
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.invalidate(restaurantReviewsProvider(widget.restaurantId));
    });
  }

  @override
  Widget build(BuildContext context) {
    final reviewsAsync = ref.watch(
      restaurantReviewsProvider(widget.restaurantId),
    );
    final statsAsync = ref.watch(
      restaurantReviewStatsProvider(widget.restaurantId),
    );
    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      decoration: BoxDecoration(
        color: Colors.white, // surface-light
        borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.2),
            blurRadius: 20,
            offset: const Offset(0, -5),
          ),
        ],
      ),
      child: Column(
        children: [
          _buildHandleBar(),
          _buildHeader(),
          Expanded(
            child: reviewsAsync.when(
              data: (allReviews) {
                final reviews = widget.menuItemId != null
                    ? allReviews
                          .where((r) => r.menuItemId == widget.menuItemId)
                          .toList()
                    : allReviews;

                return CustomScrollView(
                  slivers: [
                    if (widget.menuItemId == null)
                      SliverToBoxAdapter(
                        child: statsAsync.when(
                          data: (stats) => _buildRatingBreakdown(stats),
                          loading: () => _buildRatingBreakdown(null),
                          error: (_, __) => const SizedBox(),
                        ),
                      ),
                    if (reviews.isEmpty)
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: EdgeInsets.all(40.w),
                          child: Center(
                            child: Text(
                              'No reviews yet',
                              style: TextStyle(
                                fontSize: 14.sp,
                                color: Colors.grey,
                              ),
                            ),
                          ),
                        ),
                      )
                    else
                      SliverList(
                        delegate: SliverChildBuilderDelegate((context, index) {
                          if (index == reviews.length) {
                            return SizedBox(
                              height: 80.h,
                            ); // Bottom padding for sticky button
                          }
                          final review = reviews[index];
                          final userName = review.userName ?? 'Anonymous';
                          final initials = userName.isNotEmpty
                              ? userName[0].toUpperCase()
                              : '?';

                          return _buildReviewItem(
                            initials: initials,
                            bgColor: const Color(0xFFF3E8FF), // Default purple
                            textColor: const Color(0xFF9333EA),
                            name: userName,
                            rating: review.rating,
                            timeAgo: DateFormat(
                              'MMM d, yyyy',
                            ).format(review.createdAt),
                            content: review.comment,
                            photoUrls: review.photos,
                            imageUrl: review.userAvatar,
                            restaurantResponse: review.reply?.message,
                            responseAgo: review.reply != null
                                ? DateFormat(
                                    'MMM d, yyyy',
                                  ).format(review.reply!.createdAt)
                                : null,
                          );
                        }, childCount: reviews.length + 1),
                      ),
                  ],
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, stack) =>
                  Center(child: Text('Error loading reviews')),
            ),
          ),
          _buildWriteReviewButton(context),
        ],
      ),
    );
  }

  Widget _buildHandleBar() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: 12.h, bottom: 4.h),
      child: Center(
        child: Container(
          width: 48.w,
          height: 6.h,
          decoration: BoxDecoration(
            color: const Color(0xFFD1D5DB), // gray-300
            borderRadius: BorderRadius.circular(3.r),
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.fromLTRB(20.w, 8.h, 20.w, 16.h),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Customer Reviews',
                style: TextStyle(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFF111827),
                ),
              ),
              SizedBox(height: 2.h),
              Text(
                widget.restaurantName,
                style: TextStyle(
                  fontSize: 14.sp,
                  color: const Color(0xFF6B7280),
                ),
              ),
            ],
          ),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
            decoration: BoxDecoration(
              color: const Color(0xFFDCFCE7), // green-100
              borderRadius: BorderRadius.circular(8.r),
            ),
            child: Row(
              children: [
                Text(
                  widget.averageRating.toStringAsFixed(1),
                  style: TextStyle(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF15803D), // green-700
                  ),
                ),
                SizedBox(width: 4.w),
                Icon(Icons.star, color: const Color(0xFF15803D), size: 18.sp),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRatingBreakdown(Map<String, dynamic>? stats) {
    if (stats == null) return const SizedBox();

    int totalCount = 0;

    // Create a map of rating to count for easier lookup
    final Map<int, int> ratingCounts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
    final distribution = stats['ratingDistribution'];
    if (distribution is Map) {
      for (final entry in distribution.entries) {
        final rating = int.tryParse(entry.key.toString());
        final count = (entry.value as num?)?.toInt() ?? 0;
        if (rating != null && ratingCounts.containsKey(rating)) {
          ratingCounts[rating] = count;
          totalCount += count;
        }
      }
    } else {
      final breakdown = stats['ratingBreakdown'] as List<dynamic>? ?? [];
      for (final item in breakdown) {
        if (item is! Map<String, dynamic>) continue;
        final rating = (item['rating'] as num?)?.toInt();
        final count = (item['count'] as num?)?.toInt() ?? 0;
        if (rating != null && ratingCounts.containsKey(rating)) {
          ratingCounts[rating] = count;
          totalCount += count;
        }
      }
    }

    // Default to widget count if totalCount from breakdown is 0 but we have reviews
    if (totalCount == 0) {
      totalCount = widget.reviewCount > 0 ? widget.reviewCount : 1;
    }

    return Padding(
      padding: EdgeInsets.all(20.w),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Rating Breakdown',
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.bold,
              color: const Color(0xFF111827),
            ),
          ),
          SizedBox(height: 16.h),
          _buildRatingBar(
            5,
            ratingCounts[5]! / totalCount,
            ratingCounts[5]!,
            const Color(0xFF22C55E),
          ), // green-500
          SizedBox(height: 8.h),
          _buildRatingBar(
            4,
            ratingCounts[4]! / totalCount,
            ratingCounts[4]!,
            const Color(0xFF4ADE80),
          ), // green-400
          SizedBox(height: 8.h),
          _buildRatingBar(
            3,
            ratingCounts[3]! / totalCount,
            ratingCounts[3]!,
            const Color(0xFFFACC15),
          ), // yellow-400
          SizedBox(height: 8.h),
          _buildRatingBar(
            2,
            ratingCounts[2]! / totalCount,
            ratingCounts[2]!,
            const Color(0xFFFB923C),
          ), // orange-400
          SizedBox(height: 8.h),
          _buildRatingBar(
            1,
            ratingCounts[1]! / totalCount,
            ratingCounts[1]!,
            const Color(0xFFEF4444),
          ), // red-500
        ],
      ),
    );
  }

  Widget _buildRatingBar(int star, double percent, int count, Color color) {
    return Row(
      children: [
        SizedBox(
          width: 32.w,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              Text(
                '$star',
                style: TextStyle(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w500,
                  color: const Color(0xFF4B5563),
                ),
              ),
              SizedBox(width: 2.w),
              Icon(Icons.star, size: 10.sp, color: const Color(0xFF4B5563)),
            ],
          ),
        ),
        SizedBox(width: 12.w),
        Expanded(
          child: Container(
            height: 8.h,
            decoration: BoxDecoration(
              color: const Color(0xFFF3F4F6),
              borderRadius: BorderRadius.circular(4.r),
            ),
            child: FractionallySizedBox(
              alignment: Alignment.centerLeft,
              widthFactor: percent,
              child: Container(
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(4.r),
                ),
              ),
            ),
          ),
        ),
        SizedBox(width: 12.w),
        SizedBox(
          width: 32.w,
          child: Text(
            '$count',
            textAlign: TextAlign.right,
            style: TextStyle(
              fontSize: 12.sp,
              fontWeight: FontWeight.w500,
              color: const Color(0xFF4B5563),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildReviewItem({
    String? initials,
    Color? bgColor,
    Color? textColor,
    String? imageUrl,
    required String name,
    required int rating,
    required String timeAgo,
    String? content,
    List<String> photoUrls = const [],
    String? restaurantResponse,
    String? responseAgo,
    int helpfulCount = 0,
    bool isHelpfulActive = false,
  }) {
    return Container(
      padding: EdgeInsets.all(20.w),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (imageUrl != null)
                Container(
                  width: 40.w,
                  height: 40.w,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    image: DecorationImage(
                      image: NetworkImage(imageUrl),
                      fit: BoxFit.cover,
                    ),
                  ),
                )
              else
                Container(
                  width: 40.w,
                  height: 40.w,
                  decoration: BoxDecoration(
                    color: bgColor,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Text(
                      initials ?? '',
                      style: TextStyle(
                        fontSize: 18.sp,
                        fontWeight: FontWeight.bold,
                        color: textColor,
                      ),
                    ),
                  ),
                ),
              SizedBox(width: 12.w),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    style: TextStyle(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.bold,
                      color: const Color(0xFF111827),
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Row(
                    children: [
                      Row(
                        children: List.generate(5, (index) {
                          return Icon(
                            index < rating ? Icons.star : Icons.star_border,
                            size: 14.sp,
                            color: const Color(0xFFFACC15),
                          );
                        }),
                      ),
                      SizedBox(width: 4.w),
                      Text(
                        '• $timeAgo',
                        style: TextStyle(
                          fontSize: 12.sp,
                          color: const Color(0xFF9CA3AF),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
          if (content != null && content.isNotEmpty) ...[
            SizedBox(height: 12.h),
            Text(
              content,
              style: TextStyle(
                fontSize: 14.sp,
                color: const Color(0xFF4B5563),
                height: 1.5,
              ),
            ),
          ],
          if (photoUrls.isNotEmpty) ...[
            SizedBox(height: 12.h),
            SizedBox(
              height: 80.h,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: photoUrls.length,
                separatorBuilder: (_, __) => SizedBox(width: 8.w),
                itemBuilder: (context, index) => ClipRRect(
                  borderRadius: BorderRadius.circular(8.r),
                  child: Image.network(
                    photoUrls[index],
                    width: 80.w,
                    height: 80.h,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => Container(
                      width: 80.w,
                      height: 80.h,
                      color: const Color(0xFFF3F4F6),
                      child: const Icon(
                        Icons.broken_image_outlined,
                        color: Color(0xFF9CA3AF),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
          if (restaurantResponse != null) ...[
            SizedBox(height: 12.h),
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: const Color(0xFFF9FAFB),
                borderRadius: BorderRadius.circular(8.r),
                border: Border.all(color: const Color(0xFFF3F4F6)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        'Restaurant Response',
                        style: TextStyle(
                          fontSize: 12.sp,
                          fontWeight: FontWeight.bold,
                          color: const Color(0xFF111827),
                        ),
                      ),
                      SizedBox(width: 4.w),
                      Text(
                        '• $responseAgo',
                        style: TextStyle(
                          fontSize: 10.sp,
                          color: const Color(0xFF9CA3AF),
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    restaurantResponse,
                    style: TextStyle(
                      fontSize: 12.sp,
                      color: const Color(0xFF6B7280),
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (content != null && content.isNotEmpty ||
              photoUrls.isNotEmpty ||
              restaurantResponse != null)
            SizedBox(height: 4.h),
          Row(
            children: [
              Icon(
                isHelpfulActive ? Icons.thumb_up : Icons.thumb_up_outlined,
                size: 18.sp,
                color: isHelpfulActive
                    ? const Color(0xFFEE8C2B)
                    : const Color(0xFF6B7280),
              ),
              SizedBox(width: 6.w),
              Text(
                helpfulCount > 0 ? 'Helpful ($helpfulCount)' : 'Helpful',
                style: TextStyle(
                  fontSize: 12.sp,
                  fontWeight: FontWeight.w500,
                  color: isHelpfulActive
                      ? const Color(0xFFEE8C2B)
                      : const Color(0xFF6B7280),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildWriteReviewButton(BuildContext context) {
    return GestureDetector(
      onTap: () {
        // Find a recent completed order for this restaurant to review
        // In a real app we'd navigate to order history if we don't know the orderId
        // or let them review the restaurant generally (though the API expects an orderId)
        Navigator.pop(context); // Close sheet
        context.push('/orders'); // Go to orders so they can pick one to review
      },
      child: Container(
        padding: EdgeInsets.fromLTRB(
          16.w,
          16.h,
          16.w,
          32.h,
        ), // Safe area bottom
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Color(0xFFF3F4F6))),
        ),
        child: Container(
          width: double.infinity,
          height: 52.h,
          decoration: BoxDecoration(
            color: const Color(0xFFEE8C2B),
            borderRadius: BorderRadius.circular(12.r),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFFFED7AA), // orange-200
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.rate_review, color: Colors.white, size: 20.sp),
              SizedBox(width: 8.w),
              Text(
                'Write a Review',
                style: TextStyle(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
