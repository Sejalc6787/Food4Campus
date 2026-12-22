import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

class MenuItemDetailSheet extends StatelessWidget {
  final String title;
  final String description;
  final String price;
  final String imageUrl;
  final bool isVeg;
  final bool isBestseller;
  final String rating;
  final String reviews;

  const MenuItemDetailSheet({
    super.key,
    required this.title,
    required this.description,
    required this.price,
    required this.imageUrl,
    required this.isVeg,
    this.isBestseller = false,
    this.rating = '',
    this.reviews = '',
  });

  static Future<void> show(BuildContext context, {
    required String title,
    required String description,
    required String price,
    required String imageUrl,
    required bool isVeg,
    bool isBestseller = false,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => MenuItemDetailSheet(
        title: title,
        description: description,
        price: price,
        imageUrl: imageUrl,
        isVeg: isVeg,
        isBestseller: isBestseller,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.75, // Matches the 65-70% height in HTML
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.2),
            blurRadius: 20,
            offset: const Offset(0, -5),
          ),
        ],
      ),
      child: Stack(
        children: [
          Column(
            children: [
              _buildImageHeader(context),
              Expanded(
                child: ListView(
                  padding: EdgeInsets.fromLTRB(20.w, 20.h, 20.w, 100.h), // padding for bottom bar
                  children: [
                    _buildTitlePrice(),
                    SizedBox(height: 16.h),
                    Text(
                      description,
                      style: TextStyle(
                        fontSize: 14.sp,
                        color: const Color(0xFF6B7280),
                        height: 1.5,
                      ),
                    ),
                    SizedBox(height: 16.h),
                    _buildNutritionTags(),
                    SizedBox(height: 16.h),
                    _buildIngredients(),
                    SizedBox(height: 16.h),
                    Divider(color: const Color(0xFFF3F4F6), height: 1.h, thickness: 1.h),
                    SizedBox(height: 8.h),
                    _buildReviews(),
                  ],
                ),
              ),
            ],
          ),
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _buildBottomAddToCart(),
          ),
        ],
      ),
    );
  }

  Widget _buildImageHeader(BuildContext context) {
    return SizedBox(
      height: 200.h,
      width: double.infinity,
      child: Stack(
        children: [
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
              image: DecorationImage(
                image: NetworkImage(imageUrl),
                fit: BoxFit.cover,
              ),
            ),
          ),
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
              gradient: LinearGradient(
                begin: Alignment.bottomCenter,
                end: Alignment.topCenter,
                colors: [
                  Colors.black.withValues(alpha: 0.6),
                  Colors.transparent,
                ],
              ),
            ),
          ),
          if (isBestseller)
            Positioned(
              top: 16.h,
              left: 16.w,
              child: Container(
                padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                decoration: BoxDecoration(
                  color: const Color(0xFFEAB308),
                  borderRadius: BorderRadius.circular(4.r),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.1),
                      blurRadius: 4,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Text(
                  'BEST SELLER',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10.sp,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                  ),
                ),
              ),
            ),
          Positioned(
            top: 16.h,
            right: 16.w,
            child: GestureDetector(
              onTap: () => Navigator.pop(context),
              child: Container(
                width: 32.w,
                height: 32.w,
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.3),
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                ),
                child: Center(
                  child: Icon(Icons.close, color: Colors.white, size: 20.sp),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTitlePrice() {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 16.w,
                    height: 16.w,
                    decoration: BoxDecoration(
                      border: Border.all(color: isVeg ? const Color(0xFF16A34A) : const Color(0xFFEF4444), width: 2),
                      borderRadius: BorderRadius.circular(2.r),
                    ),
                    child: Center(
                      child: Container(
                        width: 8.w,
                        height: 8.w,
                        decoration: BoxDecoration(
                          color: isVeg ? const Color(0xFF16A34A) : const Color(0xFFEF4444),
                          shape: BoxShape.circle,
                        ),
                      ),
                    ),
                  ),
                  SizedBox(width: 8.w),
                  Text(
                    isVeg ? 'VEG' : 'NON-VEG',
                    style: TextStyle(
                      fontSize: 12.sp,
                      fontWeight: FontWeight.bold,
                      color: isVeg ? const Color(0xFF16A34A) : const Color(0xFFEF4444),
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
              SizedBox(height: 8.h),
              Text(
                title,
                style: TextStyle(
                  fontSize: 20.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFF111827),
                  height: 1.2,
                ),
              ),
            ],
          ),
        ),
        SizedBox(width: 16.w),
        Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              '₹$price',
              style: TextStyle(
                fontSize: 20.sp,
                fontWeight: FontWeight.bold,
                color: const Color(0xFF111827),
              ),
            ),
            SizedBox(height: 4.h),
            Container(
              padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
              decoration: BoxDecoration(
                color: const Color(0xFFEE8C2B).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(4.r),
              ),
              child: Text(
                'CUSTOMIZABLE',
                style: TextStyle(
                  fontSize: 10.sp,
                  fontWeight: FontWeight.bold,
                  color: const Color(0xFFEE8C2B),
                  letterSpacing: 0.5,
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildNutritionTags() {
    return Wrap(
      spacing: 8.w,
      runSpacing: 8.h,
      children: [
        _buildNutritionalTag(Icons.scale, '500g', const Color(0xFFF3F4F6), const Color(0xFF4B5563)),
        _buildNutritionalTag(Icons.local_fire_department, 'Med Spicy', const Color(0xFFFFF7ED), const Color(0xFFC2410C)),
        _buildNutritionalTag(Icons.bolt, '720 Cal', const Color(0xFFEFF6FF), const Color(0xFF1D4ED8)),
        _buildNutritionalTag(Icons.fitness_center, '32g Pro', const Color(0xFFF0FDF4), const Color(0xFF15803D)),
      ],
    );
  }

  Widget _buildNutritionalTag(IconData icon, String text, Color bgColor, Color textColor) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(8.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14.sp, color: textColor),
          SizedBox(width: 4.w),
          Text(
            text,
            style: TextStyle(
              fontSize: 10.sp,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildIngredients() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Key Ingredients:',
          style: TextStyle(
            fontSize: 12.sp,
            fontWeight: FontWeight.bold,
            color: const Color(0xFF111827),
          ),
        ),
        SizedBox(height: 8.h),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _buildIngredientTag(Icons.spa, const Color(0xFFF97316), 'Saffron'),
              SizedBox(width: 8.w),
              _buildIngredientTag(Icons.grain, const Color(0xFFCA8A04), 'Basmati Rice'),
              SizedBox(width: 8.w),
              _buildIngredientTag(Icons.pets, const Color(0xFFF87171), 'Chicken'), // Using generic pet/animal icon since egg_alt is standard Android
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildIngredientTag(IconData icon, Color iconColor, String text) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: const Color(0xFFF9FAFB),
        borderRadius: BorderRadius.circular(6.r),
        border: Border.all(color: const Color(0xFFF3F4F6)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12.sp, color: iconColor),
          SizedBox(width: 4.w),
          Text(
            text,
            style: TextStyle(
              fontSize: 10.sp,
              fontWeight: FontWeight.w500,
              color: const Color(0xFF4B5563),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviews() {
    if (rating.isEmpty && reviews.isEmpty) {
      return const SizedBox.shrink();
    }

    return InkWell(
      onTap: () {},
      borderRadius: BorderRadius.circular(12.r),
      child: Padding(
        padding: EdgeInsets.symmetric(vertical: 8.h),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'User Reviews',
                  style: TextStyle(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF111827),
                  ),
                ),
                SizedBox(height: 2.h),
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                      decoration: BoxDecoration(
                        color: const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(4.r),
                      ),
                      child: Row(
                        children: [
                          Text(
                            rating,
                            style: TextStyle(
                              fontSize: 10.sp,
                              fontWeight: FontWeight.bold,
                              color: const Color(0xFF15803D),
                            ),
                          ),
                          SizedBox(width: 2.w),
                          Icon(Icons.star, size: 10.sp, color: const Color(0xFF15803D)),
                        ],
                      ),
                    ),
                    SizedBox(width: 8.w),
                    Text(
                      reviews,
                      style: TextStyle(
                        fontSize: 10.sp,
                        color: const Color(0xFF6B7280),
                        decoration: TextDecoration.underline,
                        decorationStyle: TextDecorationStyle.dotted,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            Row(
              children: [
                Text(
                  'Read All',
                  style: TextStyle(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFFEE8C2B),
                  ),
                ),
                Icon(Icons.chevron_right, size: 16.sp, color: const Color(0xFFEE8C2B)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomAddToCart() {
    return Container(
      padding: EdgeInsets.fromLTRB(16.w, 12.h, 16.w, 24.h), // Extra padding for safe area
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Row(
        children: [
          Container(
            height: 48.h,
            padding: EdgeInsets.symmetric(horizontal: 8.w),
            decoration: BoxDecoration(
              color: const Color(0xFFF3F4F6),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.remove),
                  color: const Color(0xFF6B7280),
                  iconSize: 20.sp,
                  onPressed: () {},
                ),
                SizedBox(
                  width: 24.w,
                  child: Text(
                    '1',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.bold,
                      color: const Color(0xFF111827),
                    ),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.add),
                  color: const Color(0xFF6B7280),
                  iconSize: 20.sp,
                  onPressed: () {},
                ),
              ],
            ),
          ),
          SizedBox(width: 16.w),
          Expanded(
            child: Container(
              height: 48.h,
              decoration: BoxDecoration(
                color: const Color(0xFFEE8C2B),
                borderRadius: BorderRadius.circular(12.r),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFFF97316).withValues(alpha: 0.2),
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () {},
                  borderRadius: BorderRadius.circular(12.r),
                  child: Padding(
                    padding: EdgeInsets.symmetric(horizontal: 16.w),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Add to Cart',
                          style: TextStyle(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                        Text(
                          '₹$price',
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
              ),
            ),
          ),
        ],
      ),
    );
  }
}
