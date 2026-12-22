import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

class HomeRestaurantDiscoveryV6Screen extends StatelessWidget {
  const HomeRestaurantDiscoveryV6Screen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            _buildFilters(),
            Expanded(
              child: Row(
                children: [
                  _buildSideNav(),
                  _buildMainContent(),
                ],
              ),
            ),
          ],
        ),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      floatingActionButton: _buildCartBanner(),
    );
  }

  Widget _buildHeader() {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            IconButton(
              onPressed: () {},
              icon: const Icon(Icons.arrow_back),
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(),
            ),
            Column(
              children: [
                Text(
                  'Spice Garden',
                  style: TextStyle(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF111827),
                    height: 1.2,
                  ),
                ),
                SizedBox(height: 2.h),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('North Indian', style: _subtitleStyle()),
                    _dotSeparator(),
                    Text('Chinese', style: _subtitleStyle()),
                    _dotSeparator(),
                    Text('4.5', style: _subtitleStyle()),
                    SizedBox(width: 2.w),
                    Icon(Icons.star, size: 10.sp, color: const Color(0xFF16A34A)),
                  ],
                ),
              ],
            ),
            Row(
              children: [
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.search),
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ),
                SizedBox(width: 12.w),
                IconButton(
                  onPressed: () {},
                  icon: const Icon(Icons.more_vert),
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  TextStyle _subtitleStyle() {
    return TextStyle(
      fontSize: 10.sp,
      fontWeight: FontWeight.w500,
      color: const Color(0xFF6B7280),
    );
  }

  Widget _dotSeparator() {
    return Container(
      margin: EdgeInsets.symmetric(horizontal: 4.w),
      width: 4.w,
      height: 4.w,
      decoration: const BoxDecoration(
        color: Color(0xFF9CA3AF),
        shape: BoxShape.circle,
      ),
    );
  }

  Widget _buildFilters() {
    return Container(
      padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 12.h),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            _buildVegToggle(true),
            SizedBox(width: 16.w),
            _buildVegToggle(false),
            SizedBox(width: 16.w),
            Container(width: 1.w, height: 16.h, color: const Color(0xFFE5E7EB)),
            SizedBox(width: 16.w),
            _buildFilterChip('Bestseller'),
            SizedBox(width: 8.w),
            _buildFilterChip('Spicy'),
          ],
        ),
      ),
    );
  }

  Widget _buildVegToggle(bool isVeg) {
    return Row(
      children: [
        Container(
          width: 32.w,
          height: 16.h,
          decoration: BoxDecoration(
            color: const Color(0xFFE5E7EB),
            borderRadius: BorderRadius.circular(8.r),
          ),
          child: Stack(
            children: [
              Positioned(
                left: 2.w,
                top: 2.h,
                child: Container(
                  width: 12.w,
                  height: 12.w,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    border: Border.all(color: const Color(0xFFE5E7EB)),
                  ),
                ),
              ),
            ],
          ),
        ),
        SizedBox(width: 8.w),
        Text(
          isVeg ? 'Veg' : 'Non-Veg',
          style: TextStyle(
            fontSize: 12.sp,
            fontWeight: FontWeight.bold,
            color: const Color(0xFF4B5563),
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String label) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: const Color(0xFFE5E7EB)),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12.sp,
          fontWeight: FontWeight.bold,
          color: const Color(0xFF4B5563),
        ),
      ),
    );
  }

  Widget _buildSideNav() {
    return Container(
      width: 88.w,
      decoration: const BoxDecoration(
        color: Color(0xFFF9FAFB),
        border: Border(right: BorderSide(color: Color(0xFFF3F4F6))),
      ),
      child: ListView(
        padding: EdgeInsets.only(bottom: 100.h),
        children: [
          _buildNavItem('Recommended', Icons.recommend, isActive: true),
          _buildNavItem('Starters', null),
          _buildNavItem('Main\nCourse', null),
          _buildNavItem('Breads', null),
          _buildNavItem('Rice &\nBiryani', null),
          _buildNavItem('Desserts', null),
        ],
      ),
    );
  }

  Widget _buildNavItem(String label, IconData? icon, {bool isActive = false}) {
    return Container(
      decoration: BoxDecoration(
        color: isActive ? Colors.white : Colors.transparent,
        border: Border(
          right: BorderSide(
            color: isActive ? const Color(0xFFEE8C2B) : Colors.transparent,
            width: 2.w,
          ),
        ),
      ),
      padding: EdgeInsets.symmetric(vertical: 16.h, horizontal: 4.w),
      child: Column(
        children: [
          if (icon != null) ...[
            Container(
              width: 32.w,
              height: 32.w,
              decoration: BoxDecoration(
                color: isActive ? const Color(0xFFEE8C2B).withValues(alpha: 0.1) : Colors.transparent,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: isActive ? const Color(0xFFEE8C2B) : const Color(0xFF6B7280), size: 18.sp),
            ),
            SizedBox(height: 4.h),
          ],
          Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 10.sp,
              fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
              color: isActive ? const Color(0xFF111827) : const Color(0xFF6B7280),
              height: 1.2,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMainContent() {
    return Expanded(
      child: Container(
        color: Colors.white,
        child: ListView(
          padding: EdgeInsets.only(bottom: 120.h), // padding for cart floating action button
          children: [
            _buildCategorySection('Recommended', [
              _buildMenuItem(
                title: 'Paneer Butter Masala',
                description: 'Rich and creamy tomato gravy with soft cubes of cottage cheese.',
                price: '240',
                rating: '4.5', // placeholder computed based on UI icon filled counts
                reviews: '186 ratings',
                imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc0?q=80&w=800&auto=format&fit=crop',
                isVeg: true,
                isBestseller: true,
              ),
              _buildMenuItem(
                title: 'Hyderabadi Chicken Dum Biryani',
                description: 'Authentic aromatic rice cooked with tender chicken pieces and exotic spices.',
                price: '320',
                rating: '4.8',
                reviews: '1.2k ratings',
                imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=800&auto=format&fit=crop',
                isVeg: false,
                isSpicy: true,
                hasQuantity: true, // Example of item already in cart
              ),
            ]),
            Container(height: 8.h, color: const Color(0xFFF3F4F6)),
            _buildCategorySection('Starters', [
              _buildMenuItem(
                title: 'Gobi Manchurian Dry',
                description: 'Crispy cauliflower florets tossed in spicy manchurian sauce.',
                price: '180',
                rating: '4.0',
                reviews: '42 ratings',
                imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=800&auto=format&fit=crop', // generic
                isVeg: true,
              ),
            ]),
            Container(height: 8.h, color: const Color(0xFFF3F4F6)),
            _buildCategorySection('Main Course', [
              _buildMenuItem(
                title: 'Dal Makhani',
                description: 'Black lentils cooked overnight with cream and butter. A classic!',
                price: '210',
                rating: '4.9',
                reviews: '510 ratings',
                imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=800&auto=format&fit=crop', // generic
                isVeg: true,
              ),
            ]),
          ],
        ),
      ),
    );
  }

  Widget _buildCategorySection(String title, List<Widget> items) {
    return Padding(
      padding: EdgeInsets.fromLTRB(16.w, 24.h, 16.w, 8.h),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.bold,
              color: const Color(0xFF111827),
            ),
          ),
          SizedBox(height: 16.h),
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: items.length,
            separatorBuilder: (context, index) => const Divider(color: Color(0xFFF3F4F6)),
            itemBuilder: (context, index) => items[index],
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
    bool isSpicy = false,
    bool hasQuantity = false,
  }) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 12.h),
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
                        borderRadius: BorderRadius.circular(4.r),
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
                        child: Row(
                          children: [
                            Icon(Icons.star, size: 10.sp, color: const Color(0xFF854D0E)),
                            SizedBox(width: 4.w),
                            Text(
                              'Bestseller',
                              style: TextStyle(
                                fontSize: 10.sp,
                                fontWeight: FontWeight.bold,
                                color: const Color(0xFF854D0E),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (isSpicy) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF2F2),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Text(
                          'Spicy',
                          style: TextStyle(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.bold,
                            color: const Color(0xFFDC2626),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 8.h),
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 15.sp,
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF111827),
                    height: 1.2,
                  ),
                ),
                SizedBox(height: 4.h),
                Text(
                  '₹$price',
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
                          index < 4 ? Icons.star : Icons.star_half,
                          size: 14.sp,
                          color: const Color(0xFFEAB308),
                        );
                      }),
                    ),
                    SizedBox(width: 4.w),
                    Text(
                      reviews,
                      style: TextStyle(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w500,
                        color: const Color(0xFF6B7280),
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 8.h),
                Text(
                  description,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.sp,
                    color: const Color(0xFF6B7280),
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: 12.w),
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 116.w,
                height: 96.h,
                decoration: BoxDecoration(
                  color: const Color(0xFFF3F4F6),
                  borderRadius: BorderRadius.circular(12.r),
                  image: DecorationImage(
                    image: NetworkImage(imageUrl),
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              Positioned(
                bottom: -12.h,
                left: 10.w, // Centers horizontally within the 116.w container (approximately 85% width)
                right: 10.w,
                child: hasQuantity
                    ? Container(
                        height: 32.h,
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
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                          children: [
                            Text('-', style: TextStyle(color: const Color(0xFF9CA3AF), fontSize: 18.sp, fontWeight: FontWeight.bold)),
                            Text('2', style: TextStyle(color: const Color(0xFF16A34A), fontSize: 14.sp, fontWeight: FontWeight.bold)),
                            Text('+', style: TextStyle(color: const Color(0xFF16A34A), fontSize: 18.sp, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      )
                    : Container(
                        height: 32.h,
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
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildCartBanner() {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 24.h),
      child: Container(
        height: 52.h,
        decoration: BoxDecoration(
          color: const Color(0xFFEE8C2B),
          borderRadius: BorderRadius.circular(12.r),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFFEE8C2B).withValues(alpha: 0.3),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        padding: EdgeInsets.symmetric(horizontal: 16.w),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  '2 ITEMS ADDED',
                  style: TextStyle(
                    fontSize: 10.sp,
                    fontWeight: FontWeight.bold,
                    color: Colors.white.withValues(alpha: 0.9),
                    letterSpacing: 0.5,
                  ),
                ),
                SizedBox(height: 2.h),
                Row(
                  children: [
                    Text(
                      '₹640',
                      style: TextStyle(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    SizedBox(width: 4.w),
                    Text(
                      '₹720',
                      style: TextStyle(
                        fontSize: 12.sp,
                        color: Colors.white.withValues(alpha: 0.7),
                        decoration: TextDecoration.lineThrough,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            Row(
              children: [
                Text(
                  'VIEW CART',
                  style: TextStyle(
                    fontSize: 14.sp,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                SizedBox(width: 8.w),
                Container(
                  padding: EdgeInsets.all(6.w),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.shopping_cart, color: Colors.white, size: 20.sp),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
