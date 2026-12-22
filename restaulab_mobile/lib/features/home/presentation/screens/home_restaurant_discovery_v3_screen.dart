import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

class HomeRestaurantDiscoveryV3Screen extends StatelessWidget {
  const HomeRestaurantDiscoveryV3Screen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F7F6), // background-light
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            Expanded(
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildRecentSearches(),
                    Divider(color: const Color(0xFFF3F4F6), height: 1.h, thickness: 1.h),
                    SizedBox(height: 16.h),
                    _buildPopularSectionTitle(),
                    SizedBox(height: 16.h),
                    _buildFilters(),
                    SizedBox(height: 16.h),
                    _buildMenuList(),
                    SizedBox(height: 32.h), // Bottom padding
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
      decoration: const BoxDecoration(
        color: Color(0xFFF8F7F6),
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8.w),
            margin: EdgeInsets.only(left: -8.w),
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.arrow_back, color: const Color(0xFF111827), size: 24.sp),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Container(
              height: 44.h,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12.r),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.02),
                    blurRadius: 2,
                    offset: const Offset(0, 1),
                  ),
                ],
              ),
              child: Row(
                children: [
                  SizedBox(width: 12.w),
                  Icon(Icons.search, color: const Color(0xFFEE8C2B), size: 20.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: TextField(
                      autofocus: true,
                      decoration: InputDecoration(
                        hintText: 'Search in Spice Garden...',
                        hintStyle: TextStyle(
                          color: const Color(0xFF9CA3AF),
                          fontSize: 16.sp,
                          fontWeight: FontWeight.w500,
                        ),
                        border: InputBorder.none,
                        isDense: true,
                        contentPadding: EdgeInsets.zero,
                      ),
                      style: TextStyle(
                        fontSize: 16.sp,
                        color: const Color(0xFF111827),
                        fontWeight: FontWeight.w500,
                      ),
                      cursorColor: const Color(0xFFEE8C2B),
                    ),
                  ),
                  SizedBox(width: 16.w),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecentSearches() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 16.h),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: EdgeInsets.only(left: 4.w, bottom: 8.h),
            child: Text(
              'RECENT SEARCHES',
              style: TextStyle(
                fontSize: 12.sp,
                fontWeight: FontWeight.bold,
                color: const Color(0xFF9CA3AF),
                letterSpacing: 0.5,
              ),
            ),
          ),
          _buildRecentSearchItem('Chicken Biryani'),
          _buildRecentSearchItem('Butter Naan'),
        ],
      ),
    );
  }

  Widget _buildRecentSearchItem(String title) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 12.h, horizontal: 8.w),
      child: Row(
        children: [
          Icon(Icons.history, color: const Color(0xFF9CA3AF), size: 24.sp),
          SizedBox(width: 12.w),
          Expanded(
            child: Text(
              title,
              style: TextStyle(
                fontSize: 16.sp,
                fontWeight: FontWeight.w500,
                color: const Color(0xFF374151),
              ),
            ),
          ),
          Transform.rotate(
            angle: -0.8, // -45 degrees roughly
            child: Icon(Icons.arrow_forward, color: const Color(0xFFD1D5DB), size: 18.sp),
          ),
        ],
      ),
    );
  }

  Widget _buildPopularSectionTitle() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Row(
        children: [
          Text(
            'Popular on Spice Garden',
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.bold,
              color: const Color(0xFF111827),
            ),
          ),
          SizedBox(width: 8.w),
          Icon(Icons.trending_up, color: const Color(0xFFEE8C2B), size: 20.sp),
        ],
      ),
    );
  }

  Widget _buildFilters() {
    return SizedBox(
      height: 36.h,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: EdgeInsets.symmetric(horizontal: 16.w),
        children: [
          _buildFilterChip(
            label: 'Veg Only',
            isActive: false,
            activeColor: const Color(0xFF16A34A),
            activeBgColor: const Color(0xFFF0FDF4),
            child: _buildVegBox(const Color(0xFF374151)),
          ),
          SizedBox(width: 8.w),
          _buildFilterChip(
            label: 'Rating 4.0+',
            isActive: false,
            activeColor: const Color(0xFFEE8C2B),
            activeBgColor: const Color(0xFFFFF7ED),
            child: Icon(Icons.star_border, size: 16.sp, color: const Color(0xFF374151)),
          ),
          SizedBox(width: 8.w),
          _buildFilterChip(
            label: 'Spicy',
            isActive: false,
            activeColor: const Color(0xFFEE8C2B),
            activeBgColor: const Color(0xFFFFF7ED),
            child: Icon(Icons.local_fire_department_outlined, size: 16.sp, color: const Color(0xFF374151)),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip({
    required String label,
    required bool isActive,
    required Color activeColor,
    required Color activeBgColor,
    required Widget child,
  }) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
      decoration: BoxDecoration(
        color: isActive ? activeBgColor : Colors.white,
        borderRadius: BorderRadius.circular(8.r),
        border: Border.all(
          color: isActive ? activeColor : const Color(0xFFE5E7EB),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          isActive
              ? ColorFiltered(
                  colorFilter: ColorFilter.mode(activeColor, BlendMode.srcIn),
                  child: child,
                )
              : child,
          SizedBox(width: 6.w),
          Text(
            label,
            style: TextStyle(
              fontSize: 14.sp,
              fontWeight: FontWeight.w600,
              color: isActive ? activeColor : const Color(0xFF374151),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVegBox(Color color) {
    return Container(
      width: 12.w,
      height: 12.w,
      decoration: BoxDecoration(
        border: Border.all(color: color),
        borderRadius: BorderRadius.circular(2.r),
      ),
      child: Center(
        child: Container(
          width: 6.w,
          height: 6.w,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
      ),
    );
  }

  Widget _buildMenuList() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Column(
        children: [
          _buildMenuItem(
            title: 'Hyderabadi Chicken Dum Biryani',
            description: 'Authentic aromatic rice cooked with tender chicken pieces and spices.',
            price: '320',
            rating: '4.8',
            reviews: '(120)',
            imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=800&auto=format&fit=crop',
            isVeg: false,
            isBestseller: true,
          ),
          SizedBox(height: 16.h),
          _buildMenuItem(
            title: 'Paneer Butter Masala',
            description: 'Rich creamy tomato gravy with soft paneer cubes, served with cream.',
            price: '240',
            rating: '4.6',
            reviews: '(85)',
            imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc0?q=80&w=800&auto=format&fit=crop',
            isVeg: true,
          ),
          SizedBox(height: 16.h),
          _buildMenuItem(
            title: 'Deluxe North Indian Thali',
            description: 'Dal makhani, paneer subzi, mix veg, rice, 2 roti, sweet.',
            price: '180',
            rating: '4.9',
            reviews: '(210)',
            imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=800&auto=format&fit=crop',
            isVeg: true,
            mustTry: true,
          ),
          SizedBox(height: 16.h),
          _buildMenuItem(
            title: 'Chicken Pepperoni Pizza',
            description: 'Classic hand tossed pizza with generous pepperoni slices.',
            price: '380',
            rating: '4.5',
            reviews: '(62)',
            imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=800&auto=format&fit=crop',
            isVeg: false,
          ),
        ],
      ),
    );
  }

  Widget _buildMenuItem({
    required String title,
    required String description,
    required String price,
    required String rating,
    required String reviews,
    required String imageUrl,
    required bool isVeg,
    bool isBestseller = false,
    bool mustTry = false,
  }) {
    return Container(
      padding: EdgeInsets.all(12.w),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: const Color(0xFFF3F4F6)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 4,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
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
                        border: Border.all(color: isVeg ? const Color(0xFF16A34A) : const Color(0xFFEF4444)),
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
                    if (isBestseller) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF9C3),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Text(
                          'BESTSELLER',
                          style: TextStyle(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.bold,
                            color: const Color(0xFF854D0E),
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    ],
                    if (mustTry) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEE8C2B).withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Text(
                          'MUST TRY',
                          style: TextStyle(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.bold,
                            color: const Color(0xFFEE8C2B),
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 4.h),
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF111827),
                    height: 1.2,
                  ),
                ),
                SizedBox(height: 4.h),
                Text(
                  description,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF6B7280),
                  ),
                ),
                SizedBox(height: 8.h),
                Row(
                  children: [
                    Text(
                      '₹$price',
                      style: TextStyle(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.bold,
                        color: const Color(0xFF111827),
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Container(width: 1.w, height: 12.h, color: const Color(0xFFD1D5DB)),
                    SizedBox(width: 12.w),
                    Icon(Icons.star, color: const Color(0xFFEAB308), size: 14.sp),
                    SizedBox(width: 2.w),
                    Text(
                      rating,
                      style: TextStyle(fontSize: 12.sp, fontWeight: FontWeight.bold, color: const Color(0xFF4B5563)),
                    ),
                    SizedBox(width: 4.w),
                    Text(
                      reviews,
                      style: TextStyle(fontSize: 12.sp, color: const Color(0xFF9CA3AF)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          SizedBox(width: 12.w),
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 112.w,
                height: 112.w,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12.r),
                  color: const Color(0xFFF3F4F6),
                  image: DecorationImage(
                    image: NetworkImage(imageUrl),
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              Positioned(
                bottom: -8.h,
                left: 0,
                right: 0,
                child: Center(
                  child: Container(
                    height: 32.h,
                    padding: EdgeInsets.symmetric(horizontal: 24.w),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(8.r),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.05),
                          blurRadius: 4,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Center(
                      child: Text(
                        'ADD',
                        style: TextStyle(
                          color: const Color(0xFF16A34A),
                          fontSize: 14.sp,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
