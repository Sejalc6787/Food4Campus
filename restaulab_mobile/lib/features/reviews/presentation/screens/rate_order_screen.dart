import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../../../core/services/meta_app_events_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../providers/reviews_providers.dart';
import '../../data/repositories/reviews_repository.dart';
import '../../../orders/presentation/providers/orders_providers.dart';
import '../../../home/presentation/widgets/customer_reviews_sheet.dart';
import '../../../home/presentation/providers/home_providers.dart';

/// Rate Order Screen - Post-delivery order rating
class RateOrderScreen extends ConsumerStatefulWidget {
  final String orderId;

  const RateOrderScreen({super.key, required this.orderId});

  @override
  ConsumerState<RateOrderScreen> createState() => _RateOrderScreenState();
}

class _RateOrderScreenState extends ConsumerState<RateOrderScreen> {
  int _overallRating = 0;
  int _foodRating = 0;
  int _deliveryRating = 0;
  final _reviewController = TextEditingController();
  final Map<String, int> _itemRatings = {};
  bool _isSubmitting = false;
  final List<String> _selectedImagePaths = [];
  final ImagePicker _picker = ImagePicker();

  @override
  void dispose() {
    _reviewController.dispose();
    super.dispose();
  }

  Future<void> _submitReview() async {
    if (_overallRating == 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please add an overall rating')),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    try {
      final repository = ref.read(reviewsRepositoryProvider);
      final notifier = ref.read(reviewsNotifierProvider.notifier);
      final List<String> uploadedUrls = [];

      // Upload photos first
      for (final path in _selectedImagePaths) {
        try {
          final url = await repository.uploadPhoto(path);
          uploadedUrls.add(url);
        } catch (e) {
          debugPrint('Failed to upload photo: $path - $e');
        }
      }

      // 1. Submit Overall Review
      final success = await notifier.submitReview(
        orderId: widget.orderId,
        rating: _overallRating,
        comment: _reviewController.text.trim().isNotEmpty
            ? _reviewController.text.trim()
            : null,
        photoUrls: uploadedUrls.isNotEmpty ? uploadedUrls : null,
      );

      if (!success) {
        final error = ref.read(reviewsNotifierProvider).error;
        throw Exception(error ?? 'Failed to submit overall review');
      }

      // 2. Submit Item Reviews
      for (final entry in _itemRatings.entries) {
        if (entry.value > 0) {
          // Do not fail the whole process if one item rating fails
          try {
            await notifier.submitReview(
              orderId: widget.orderId,
              rating: entry.value,
              menuItemId: entry.key,
            );
          } catch (e) {
            debugPrint('Failed to submit item review for ${entry.key}: $e');
          }
        }
      }

      await MetaAppEventsService.logRating(
        contentId: widget.orderId,
        valueToSum: _overallRating.toDouble(),
      );

      if (mounted) {
        // Refresh orders to update isReviewed flag on the list
        ref.read(ordersNotifierProvider.notifier).loadOrders();

        // Refresh the specific order details screen so it hides the submit button
        ref.invalidate(orderDetailProvider(widget.orderId));

        // Invalidate the restaurant reviews cache with the correct restaurantId
        // so new reviews show up in the food item reviews sheet
        final orderState = ref.read(orderDetailProvider(widget.orderId));
        orderState.whenData((order) {
          ref.invalidate(restaurantReviewsProvider(order.restaurantId));
          ref.invalidate(restaurantReviewStatsProvider(order.restaurantId));
          ref.invalidate(nearbyRestaurantsProvider);
          ref.invalidate(homeRestaurantProvider);
        });

        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Thank you for your feedback!')),
        );
        Navigator.of(context).pop();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'Error: ${e.toString().replaceFirst('Exception: ', '')}',
            ),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }

  Future<void> _pickImage() async {
    if (_selectedImagePaths.length >= 5) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Maximum 5 photos allowed')));
      return;
    }

    try {
      final XFile? image = await _picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 70,
        maxWidth: 1200,
      );

      if (image != null) {
        setState(() {
          _selectedImagePaths.add(image.path);
        });
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Error picking image: $e')));
    }
  }

  void _removeImage(int index) {
    setState(() {
      _selectedImagePaths.removeAt(index);
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Rate Your Order'),
        actions: [
          TextButton(onPressed: () => context.pop(), child: const Text('Skip')),
        ],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16.w),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Overall Rating
            Center(
              child: Column(
                children: [
                  Text(
                    'How was your order?',
                    style: AppTextStyles.headlineSmall(),
                  ),
                  SizedBox(height: 16.h),
                  _buildStarRating(
                    _overallRating,
                    (rating) => setState(() => _overallRating = rating),
                    size: 48.w,
                  ),
                  SizedBox(height: 8.h),
                  Text(
                    _getRatingText(_overallRating),
                    style: AppTextStyles.bodyMedium(
                      color: _getRatingColor(_overallRating),
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(height: 32.h),
            Divider(),
            SizedBox(height: 24.h),

            // Food Quality Rating
            _buildRatingSection(
              title: 'Food Quality',
              icon: Icons.restaurant,
              rating: _foodRating,
              onRatingChanged: (rating) => setState(() => _foodRating = rating),
            ),

            SizedBox(height: 24.h),

            // Delivery Rating
            _buildRatingSection(
              title: 'Delivery Experience',
              icon: Icons.delivery_dining,
              rating: _deliveryRating,
              onRatingChanged: (rating) =>
                  setState(() => _deliveryRating = rating),
            ),

            SizedBox(height: 32.h),
            _buildItemsRatingList(),

            SizedBox(height: 32.h),

            // Review Text
            Text(
              'Write a Review (Optional)',
              style: AppTextStyles.labelLarge(),
            ),
            SizedBox(height: 8.h),
            TextField(
              controller: _reviewController,
              maxLines: 5,
              maxLength: 500,
              decoration: InputDecoration(
                hintText: 'Share your experience with others...',
                border: const OutlineInputBorder(
                  borderRadius: BorderRadius.zero,
                ),
              ),
            ),

            SizedBox(height: 16.h),

            // Photo Upload
            Text('Add Photos (Optional)', style: AppTextStyles.labelLarge()),
            SizedBox(height: 12.h),
            if (_selectedImagePaths.isNotEmpty) ...[
              SizedBox(
                height: 100.h,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount:
                      _selectedImagePaths.length +
                      (_selectedImagePaths.length < 5 ? 1 : 0),
                  itemBuilder: (context, index) {
                    if (index == _selectedImagePaths.length) {
                      return _buildAddPhotoButton(theme);
                    }
                    return _buildSelectedPhotoItem(
                      _selectedImagePaths[index],
                      index,
                    );
                  },
                ),
              ),
            ] else
              _buildAddPhotoButton(theme, height: 100.h),

            SizedBox(height: 32.h),

            // Submit Button
            AppButton(
              text: 'Submit Review',
              onPressed: _submitReview,
              isLoading: _isSubmitting,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStarRating(
    int rating,
    Function(int) onRatingChanged, {
    double size = 32,
  }) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (index) {
        return GestureDetector(
          onTap: () => onRatingChanged(index + 1),
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 4.w),
            child: Icon(
              index < rating ? Icons.star : Icons.star_border,
              color: index < rating ? Colors.amber : Colors.grey,
              size: size,
            ),
          ),
        );
      }),
    );
  }

  Widget _buildRatingSection({
    required String title,
    required IconData icon,
    required int rating,
    required Function(int) onRatingChanged,
  }) {
    final theme = Theme.of(context);

    return Row(
      children: [
        Container(
          padding: EdgeInsets.all(8.w),
          decoration: BoxDecoration(
            color: theme.colorScheme.primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(8.r),
          ),
          child: Icon(icon, color: theme.colorScheme.primary),
        ),
        SizedBox(width: 12.w),
        Expanded(child: Text(title, style: AppTextStyles.bodyMedium())),
        _buildStarRating(rating, onRatingChanged, size: 28.w),
      ],
    );
  }

  String _getRatingText(int rating) {
    switch (rating) {
      case 1:
        return 'Poor';
      case 2:
        return 'Fair';
      case 3:
        return 'Good';
      case 4:
        return 'Very Good';
      case 5:
        return 'Excellent';
      default:
        return 'Tap to rate';
    }
  }

  Color _getRatingColor(int rating) {
    switch (rating) {
      case 1:
        return Colors.red;
      case 2:
        return Colors.orange;
      case 3:
        return Colors.amber;
      case 4:
        return Colors.lightGreen;
      case 5:
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  Widget _buildAddPhotoButton(ThemeData theme, {double? height}) {
    return Padding(
      padding: EdgeInsets.only(right: 12.w),
      child: InkWell(
        onTap: _pickImage,
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          width: height ?? 100.w,
          height: height ?? 100.h,
          decoration: BoxDecoration(
            border: Border.all(
              color: theme.dividerColor,
              style: BorderStyle.solid,
            ),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.add_a_photo_outlined,
                color: theme.colorScheme.primary,
                size: 32.w,
              ),
              SizedBox(height: 4.h),
              Text(
                'Add Photos',
                style: TextStyle(
                  fontFamily: 'Plus Jakarta Sans',
                  fontSize: 12.sp,
                  color: theme.colorScheme.primary,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildItemsRatingList() {
    final orderDetailsState = ref.watch(orderDetailProvider(widget.orderId));

    return orderDetailsState.when(
      data: (order) {
        if (order.items.isEmpty) return const SizedBox.shrink();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Rate the Items', style: AppTextStyles.labelLarge()),
            SizedBox(height: 12.h),
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: order.items.length,
              separatorBuilder: (context, index) => SizedBox(height: 16.h),
              itemBuilder: (context, index) {
                final item = order.items[index];
                final rating = _itemRatings[item.menuItemId] ?? 0;

                return Row(
                  children: [
                    if (item.image != null)
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8.r),
                        child: Image.network(
                          item.image!,
                          width: 48.w,
                          height: 48.h,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) =>
                              Container(
                                width: 48.w,
                                height: 48.h,
                                color: Colors.grey[200],
                                child: Icon(
                                  Icons.fastfood,
                                  size: 24.w,
                                  color: Colors.grey,
                                ),
                              ),
                        ),
                      )
                    else
                      Container(
                        width: 48.w,
                        height: 48.h,
                        decoration: BoxDecoration(
                          color: Colors.grey[200],
                          borderRadius: BorderRadius.circular(8.r),
                        ),
                        child: Icon(
                          Icons.fastfood,
                          size: 24.w,
                          color: Colors.grey,
                        ),
                      ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.name,
                            style: AppTextStyles.bodyMedium(
                              fontWeight: FontWeight.w600,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            '${item.quantity}x',
                            style: AppTextStyles.bodySmall(),
                          ),
                        ],
                      ),
                    ),
                    _buildStarRating(
                      rating,
                      (val) =>
                          setState(() => _itemRatings[item.menuItemId] = val),
                      size: 24.w,
                    ),
                  ],
                );
              },
            ),
            SizedBox(height: 24.h),
            const Divider(),
            SizedBox(height: 24.h),
          ],
        );
      },
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (err, stack) => const SizedBox.shrink(),
    );
  }

  Widget _buildSelectedPhotoItem(String path, int index) {
    return Padding(
      padding: EdgeInsets.only(right: 12.w),
      child: Stack(
        children: [
          Container(
            width: 100.w,
            height: 100.h,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(12.r),
              image: DecorationImage(
                image: FileImage(File(path)),
                fit: BoxFit.cover,
              ),
            ),
          ),
          Positioned(
            top: 4,
            right: 4,
            child: GestureDetector(
              onTap: () => _removeImage(index),
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: const BoxDecoration(
                  color: Colors.black54,
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.close, size: 16.sp, color: Colors.white),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
