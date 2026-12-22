import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

class ShimmerLoading extends StatelessWidget {
  final Widget child;
  final bool isLoading;

  const ShimmerLoading({
    super.key,
    required this.isLoading,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    if (!isLoading) return child;

    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Shimmer.fromColors(
      baseColor: isDark ? Colors.grey[800]! : Colors.grey[300]!,
      highlightColor: isDark ? Colors.grey[700]! : Colors.grey[100]!,
      child: child,
    );
  }
}

class ShimmerPlaceholder extends StatelessWidget {
  final double width;
  final double height;
  final double borderRadius;
  final ShapeBorder shape;

  const ShimmerPlaceholder({
    super.key,
    this.width = double.infinity,
    this.height = 20,
    this.borderRadius = 8,
    this.shape = const RoundedRectangleBorder(),
  });

  const ShimmerPlaceholder.circular({
    super.key,
    required double size,
  }) : width = size,
       height = size,
       borderRadius = size / 2,
       shape = const CircleBorder();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: height,
      decoration: ShapeDecoration(
        color: Colors.white,
        shape: shape is CircleBorder 
            ? const CircleBorder()
            : RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(borderRadius.r),
              ),
      ),
    );
  }
}

/// Home Screen Skeletons
class HomeSkeleton extends StatelessWidget {
  const HomeSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      physics: const NeverScrollableScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Banner Skeleton
          Padding(
            padding: EdgeInsets.all(16.w),
            child: ShimmerPlaceholder(
              height: 160.h,
              borderRadius: 16.r,
            ),
          ),
          
          // Categories Skeleton
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: List.generate(4, (index) => Column(
                children: [
                   const ShimmerPlaceholder.circular(size: 60),
                   SizedBox(height: 8.h),
                   ShimmerPlaceholder(width: 50.w, height: 12.h),
                ],
              )),
            ),
          ),
          
          SizedBox(height: 32.h),
          
          // Section Title
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: ShimmerPlaceholder(width: 150.w, height: 20.h),
          ),
          
          SizedBox(height: 16.h),
          
          // Food Item Cards (Horizontal list style)
          SizedBox(
            height: 220.h,
            child: ListView.separated(
              padding: EdgeInsets.symmetric(horizontal: 16.w),
              scrollDirection: Axis.horizontal,
              itemCount: 3,
              separatorBuilder: (_, __) => SizedBox(width: 16.w),
              itemBuilder: (_, __) => Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ShimmerPlaceholder(width: 160.w, height: 120.h, borderRadius: 12.r),
                  SizedBox(height: 12.h),
                  ShimmerPlaceholder(width: 120.w, height: 16.h),
                  SizedBox(height: 8.h),
                  ShimmerPlaceholder(width: 80.w, height: 14.h),
                ],
              ),
            ),
          ),
          
          SizedBox(height: 32.h),
          
          // Another Section
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: ShimmerPlaceholder(width: 180.w, height: 20.h),
          ),
          
          SizedBox(height: 16.h),
          
          // ListView skeleton
          ...List.generate(3, (index) => Padding(
            padding: EdgeInsets.fromLTRB(16.w, 0, 16.w, 16.h),
            child: Row(
              children: [
                ShimmerPlaceholder(width: 80.w, height: 80.w, borderRadius: 12.r),
                SizedBox(width: 16.w),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ShimmerPlaceholder(width: double.infinity, height: 16.h),
                      SizedBox(height: 8.h),
                      ShimmerPlaceholder(width: 150.w, height: 14.h),
                      SizedBox(height: 8.h),
                      ShimmerPlaceholder(width: 60.w, height: 18.h),
                    ],
                  ),
                ),
              ],
            ),
          )),
        ],
      ),
    );
  }
}

class CategoryGridSkeleton extends StatelessWidget {
  const CategoryGridSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return ShimmerLoading(
      isLoading: true,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w),
        child: Wrap(
          spacing: 0,
          runSpacing: 20.h,
          children: List.generate(8, (index) {
            return SizedBox(
              width: (MediaQuery.of(context).size.width - 32.w) / 4,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const ShimmerPlaceholder.circular(size: 60),
                  SizedBox(height: 8.h),
                  ShimmerPlaceholder(width: 50.w, height: 12.h),
                ],
              ),
            );
          }),
        ),
      ),
    );
  }
}

class MenuItemHorizontalListSkeleton extends StatelessWidget {
  const MenuItemHorizontalListSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    const visibleCards = 2.4;
    final totalPadding = 32.w;
    final totalSpacers = 12.w * 2;
    final cardWidth = (MediaQuery.of(context).size.width - totalPadding - totalSpacers) / visibleCards;
    final listHeight = 260.h;

    return ShimmerLoading(
      isLoading: true,
      child: SizedBox(
        height: listHeight,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          physics: const NeverScrollableScrollPhysics(),
          padding: EdgeInsets.symmetric(horizontal: 16.w),
          itemCount: 4,
          separatorBuilder: (context, index) => SizedBox(width: 12.w),
          itemBuilder: (context, index) {
            return SizedBox(
              width: cardWidth,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ShimmerPlaceholder(width: cardWidth, height: 140.h, borderRadius: 16.r),
                  SizedBox(height: 12.h),
                  ShimmerPlaceholder(width: cardWidth * 0.8, height: 16.h),
                  SizedBox(height: 8.h),
                  ShimmerPlaceholder(width: cardWidth * 0.5, height: 14.h),
                  SizedBox(height: 12.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      ShimmerPlaceholder(width: 60.w, height: 24.h, borderRadius: 12.r),
                      ShimmerPlaceholder(width: 32.w, height: 32.w, borderRadius: 8.r),
                    ],
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class RestaurantCardSkeleton extends StatelessWidget {
  const RestaurantCardSkeleton({super.key});
  
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ShimmerLoading(
      isLoading: true,
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: theme.dividerColor.withValues(alpha: 0.1)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                ShimmerPlaceholder(width: 40.w, height: 40.w, borderRadius: 8.r),
                SizedBox(width: 12.w),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ShimmerPlaceholder(width: 120.w, height: 16.h),
                    SizedBox(height: 8.h),
                    ShimmerPlaceholder(width: 80.w, height: 12.h),
                  ],
                ),
                const Spacer(),
                ShimmerPlaceholder(width: 40.w, height: 20.h, borderRadius: 4.r),
              ],
            ),
            SizedBox(height: 16.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    ShimmerPlaceholder.circular(size: 14.sp),
                    SizedBox(width: 4.w),
                    ShimmerPlaceholder(width: 60.w, height: 14.h),
                  ],
                ),
                Row(
                  children: [
                    ShimmerPlaceholder.circular(size: 14.sp),
                    SizedBox(width: 4.w),
                    ShimmerPlaceholder(width: 80.w, height: 14.h),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
