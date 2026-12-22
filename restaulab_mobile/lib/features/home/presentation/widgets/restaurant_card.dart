import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/restaurant_model.dart';

/// Restaurant Card Widget
class RestaurantCard extends StatelessWidget {
  final Restaurant restaurant;
  final VoidCallback? onTap;

  const RestaurantCard({super.key, required this.restaurant, this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return GestureDetector(
      // Closed restaurants stay tappable — menu is still browsable, only
      // ordering is blocked (on the detail screen / checkout).
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: theme.dividerColor),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image
            Stack(
              children: [
                CachedNetworkImage(
                  imageUrl: restaurant.imageUrl,
                  height: 150.h,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  placeholder: (context, url) => Container(
                    height: 150.h,
                    color: Colors.grey.shade200,
                    child: const Center(child: CircularProgressIndicator()),
                  ),
                  errorWidget: (context, url, error) => Container(
                    height: 150.h,
                    color: Colors.grey.shade200,
                    child: const Icon(Icons.restaurant, size: 48),
                  ),
                ),

                // Closed overlay
                if (!restaurant.isOpen)
                  Positioned.fill(
                    child: Container(
                      color: Colors.black54,
                      child: Center(
                        child: Container(
                          padding: EdgeInsets.symmetric(
                            horizontal: 16.w,
                            vertical: 8.h,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          child: Text(
                            restaurant.openingTime != null
                                ? 'Closed · Opens at ${restaurant.openingTime}'
                                : 'Currently Closed',
                            style: AppTextStyles.labelMedium(),
                          ),
                        ),
                      ),
                    ),
                  ),

                // Tags
                if (restaurant.tags.isNotEmpty)
                  Positioned(
                    bottom: 8.h,
                    left: 8.w,
                    child: Row(
                      children: restaurant.tags.take(2).map((tag) {
                        return Container(
                          margin: EdgeInsets.only(right: 8.w),
                          padding: EdgeInsets.symmetric(
                            horizontal: 8.w,
                            vertical: 4.h,
                          ),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary,
                            borderRadius: BorderRadius.circular(4.r),
                          ),
                          child: Text(
                            tag,
                            style: AppTextStyles.labelSmall(
                              color: Colors.white,
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
              ],
            ),

            // Content
            Padding(
              padding: EdgeInsets.all(12.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Name & Rating
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          restaurant.name,
                          style: AppTextStyles.titleMedium(),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Row(
                        children: [
                          Icon(Icons.star, color: Colors.amber, size: 16.w),
                          SizedBox(width: 4.w),
                          Text(
                            restaurant.rating.toStringAsFixed(1),
                            style: AppTextStyles.labelMedium(),
                          ),
                          Text(
                            ' (${restaurant.reviewCount})',
                            style: AppTextStyles.bodySmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  SizedBox(height: 4.h),

                  // Cuisine
                  Text(
                    restaurant.cuisine,
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                    ),
                  ),

                  SizedBox(height: 8.h),

                  // Delivery info
                  Row(
                    children: [
                      Icon(
                        Icons.access_time,
                        size: 14.w,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.5,
                        ),
                      ),
                      SizedBox(width: 4.w),
                      Text(
                        restaurant.deliveryTime,
                        style: AppTextStyles.bodySmall(),
                      ),
                      SizedBox(width: 16.w),
                      Icon(
                        Icons.location_on_outlined,
                        size: 14.w,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.5,
                        ),
                      ),
                      SizedBox(width: 4.w),
                      Text(
                        restaurant.distance,
                        style: AppTextStyles.bodySmall(),
                      ),
                      SizedBox(width: 16.w),
                      Text(
                        restaurant.deliveryFee == 0
                            ? 'Free Delivery'
                            : '₹${restaurant.deliveryFee.toInt()} delivery',
                        style: AppTextStyles.bodySmall(
                          color: restaurant.deliveryFee == 0
                              ? theme.colorScheme.primary
                              : null,
                        ),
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
}
