import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class HomeRestaurantDiscovery5Screen extends StatelessWidget {
  const HomeRestaurantDiscovery5Screen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      body: Stack(
        children: [
          // Background UI
          Column(
            children: [
              _buildTopBar(context),
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    children: [
                      _buildRestaurantBanner(context),
                      _buildPromos(context),
                      _buildCategories(context),
                      _buildMenuHighlights(context),
                      SizedBox(height: 80.h),
                    ],
                  ),
                ),
              ),
            ],
          ),
          
          // Bottom Navigation
          Positioned(
            bottom: 0, left: 0, right: 0,
            child: _buildBottomNav(context),
          ),
          
          // Modal Backdrop
          Positioned.fill(
            child: Container(
              color: Colors.black.withValues(alpha: 0.6),
            ),
          ),
          
          // Modal Bottom Sheet
          Positioned(
            bottom: 0, left: 0, right: 0,
            child: _buildItemModal(context),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      color: theme.scaffoldBackgroundColor.withValues(alpha: 0.95),
      padding: EdgeInsets.only(top: MediaQuery.of(context).padding.top, bottom: 16.h),
      child: Column(
        children: [
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.location_on, color: theme.primaryColor),
                    SizedBox(width: 4.w),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text("Your Location", style: AppTextStyles.labelSmall(color: Colors.grey)),
                        Row(
                          children: [
                            Text("Indiranagar, BLR", style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
                            Icon(Icons.expand_more, size: 16.sp),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
                Row(
                  children: [
                    Stack(
                      children: [
                        Container(
                          padding: EdgeInsets.all(8.w),
                          decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: theme.dividerColor)),
                          child: Icon(Icons.notifications_none, size: 20.sp),
                        ),
                        Positioned(
                          top: 8.h, right: 8.w,
                          child: Container(width: 8.w, height: 8.w, decoration: BoxDecoration(color: Colors.red, shape: BoxShape.circle, border: Border.all(color: theme.colorScheme.surface, width: 1.5))),
                        ),
                      ],
                    ),
                    SizedBox(width: 12.w),
                    Container(
                      padding: EdgeInsets.all(8.w),
                      decoration: BoxDecoration(color: theme.brightness == Brightness.dark ? Colors.white : Colors.black, shape: BoxShape.circle),
                      child: Icon(Icons.person, color: theme.brightness == Brightness.dark ? Colors.black : Colors.white, size: 20.sp),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: Container(
              height: 48.h,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                borderRadius: BorderRadius.circular(12.r),
                boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4, offset: Offset(0, 2))],
              ),
              child: Row(
                children: [
                  SizedBox(width: 16.w),
                  Icon(Icons.search, color: Colors.grey, size: 20.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: TextField(
                      decoration: InputDecoration(
                        hintText: "Search biryani, paneer...",
                        hintStyle: AppTextStyles.bodyMedium(color: Colors.grey),
                        border: InputBorder.none,
                      ),
                    ),
                  ),
                  Container(
                    width: 48.w, height: 48.h,
                    decoration: BoxDecoration(
                      border: Border(left: BorderSide(color: theme.dividerColor)),
                    ),
                    child: Icon(Icons.tune, color: Colors.grey, size: 20.sp),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRestaurantBanner(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(color: theme.dividerColor),
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(8.w),
                      decoration: BoxDecoration(color: theme.primaryColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8.r)),
                      child: Icon(Icons.storefront, color: theme.primaryColor),
                    ),
                    SizedBox(width: 12.w),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text("Spice Garden", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                        Text("Nearest to you • 15 mins", style: AppTextStyles.labelSmall(color: Colors.grey)),
                      ],
                    ),
                  ],
                ),
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                  decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(4.r)),
                  child: Row(
                    children: [
                      Text("4.5", style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.bold, fontSize: 12.sp)),
                      SizedBox(width: 4.w),
                      Icon(Icons.star, color: Colors.green.shade700, size: 12.sp),
                    ],
                  ),
                ),
              ],
            ),
            SizedBox(height: 12.h),
            Divider(height: 1),
            SizedBox(height: 12.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(Icons.schedule, color: Colors.grey, size: 14.sp),
                    SizedBox(width: 4.w),
                    Text("Open until 11 PM", style: AppTextStyles.labelSmall(color: Colors.grey)),
                  ],
                ),
                Row(
                  children: [
                    Icon(Icons.delivery_dining, color: Colors.grey, size: 14.sp),
                    SizedBox(width: 4.w),
                    Text("Free delivery", style: AppTextStyles.labelSmall(color: Colors.grey)),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPromos(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
      child: Row(
        children: [
          _buildPromoCard(context, "50% OFF First Order", "Use code WELCOME50", 'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp'),
          _buildPromoCard(context, "Weekend Special", "On orders over ₹250", 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPlPkOvxewMtT1roSHYcGFVkQy9mhHxb6cnPCTckFX_u_Y6noq4bH2DsZIMTyj8GJrAOePH1iWz5o5CkYK1yWlnqc3e4hz8sfBoBl_qYFDmDmmTaYOek4yOxGZslD0YmwVg2jvFnyPmJ5kDhSgXF-DiWl26TVD9VTDHjcPMVeNSPY-oKsjMmmytD7BQVRSe3OacNEBFDU6pdxBluKCwxGKoh1pybVShCX5_8hACkHn3bFR-ygGWv8NY0-LZCHVwTydxNakb0u0_XSi'),
        ],
      ),
    );
  }

  Widget _buildPromoCard(BuildContext context, String title, String subtitle, String imageUrl) {
    return Container(
      width: 280.w,
      height: 140.h,
      margin: EdgeInsets.only(right: 16.w),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16.r),
        image: DecorationImage(image: NetworkImage(imageUrl), fit: BoxFit.cover),
      ),
      child: Stack(
        children: [
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16.r),
              gradient: LinearGradient(begin: Alignment.bottomCenter, end: Alignment.topCenter, colors: [Colors.black.withValues(alpha: 0.8), Colors.transparent]),
            ),
          ),
          Positioned(
            bottom: 16.h, left: 16.w,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                  decoration: BoxDecoration(color: Theme.of(context).primaryColor, borderRadius: BorderRadius.circular(4.r)),
                  child: Text("PROMO", style: AppTextStyles.labelSmall(color: Colors.white).copyWith(fontWeight: FontWeight.bold, fontSize: 8.sp)),
                ),
                SizedBox(height: 8.h),
                Text(title, style: AppTextStyles.titleMedium().copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                Text(subtitle, style: AppTextStyles.labelMedium(color: Colors.white70)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCategories(BuildContext context) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 8.h),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: Text("Categories", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
          ),
          SizedBox(height: 16.h),
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: NeverScrollableScrollPhysics(),
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            mainAxisSpacing: 16.h,
            children: [
              _buildCatIcon(context, Icons.rice_bowl, "Biryani"),
              _buildCatIcon(context, Icons.dinner_dining, "North Indian"),
              _buildCatIcon(context, Icons.bento, "Thali"),
              _buildCatIcon(context, Icons.local_pizza, "Pizza"),
              _buildCatIcon(context, Icons.tapas, "South Indian"),
              _buildCatIcon(context, Icons.ramen_dining, "Chinese"),
              _buildCatIcon(context, Icons.kebab_dining, "Rolls"),
              _buildCatIcon(context, Icons.grid_view, "More", isMore: true),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildCatIcon(BuildContext context, IconData icon, String label, {bool isMore = false}) {
    final theme = Theme.of(context);
    return Column(
      children: [
        Container(
          width: 64.w, height: 64.w,
          decoration: BoxDecoration(
            color: isMore ? theme.colorScheme.surface : Colors.orange.shade50,
            borderRadius: BorderRadius.circular(16.r),
            border: isMore ? Border.all(color: theme.dividerColor) : null,
          ),
          alignment: Alignment.center,
          child: Icon(icon, color: isMore ? Colors.grey : theme.primaryColor, size: 32.sp),
        ),
        SizedBox(height: 8.h),
        Text(label, style: AppTextStyles.labelSmall().copyWith(fontWeight: FontWeight.bold)),
      ],
    );
  }

  Widget _buildMenuHighlights(BuildContext context) {
    // simplified since it's behind the modal in the picture mostly
    return Container();
  }

  Widget _buildBottomNav(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      height: 64.h,
      decoration: BoxDecoration(color: theme.colorScheme.surface, border: Border(top: BorderSide(color: theme.dividerColor))),
      child: SafeArea(
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            Icon(Icons.home, color: theme.primaryColor),
            Icon(Icons.search, color: Colors.grey),
            Icon(Icons.shopping_cart, color: Colors.grey),
            Icon(Icons.receipt_long, color: Colors.grey),
            Icon(Icons.settings, color: Colors.grey),
          ],
        ),
      ),
    );
  }

  Widget _buildItemModal(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      height: MediaQuery.of(context).size.height * 0.7,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
      ),
      child: Column(
        children: [
          // Image header
          SizedBox(
            height: 180.h,
            child: Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.vertical(top: Radius.circular(32.r)),
                  child: Image.network(
                    'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp',
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
                ),
                Positioned(
                  top: 16.h, left: 16.w,
                  child: Container(
                    padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                    decoration: BoxDecoration(color: Colors.amber, borderRadius: BorderRadius.circular(4.r)),
                    child: Text("BEST SELLER", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 10.sp)),
                  ),
                ),
                Positioned(
                  top: 16.h, right: 16.w,
                  child: Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(color: Colors.black38, shape: BoxShape.circle),
                    child: Icon(Icons.close, color: Colors.white, size: 20.sp),
                  ),
                ),
              ],
            ),
          ),
          
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(20.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  padding: EdgeInsets.all(2.w),
                                  decoration: BoxDecoration(border: Border.all(color: Colors.red), borderRadius: BorderRadius.circular(4.r)),
                                  child: Icon(Icons.circle, color: Colors.red, size: 8.sp),
                                ),
                                SizedBox(width: 8.w),
                                Text("NON-VEG", style: AppTextStyles.labelSmall(color: Colors.red).copyWith(fontWeight: FontWeight.bold)),
                              ],
                            ),
                            SizedBox(height: 8.h),
                            Text("Hyderabadi Chicken Dum Biryani", style: AppTextStyles.titleLarge().copyWith(fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text("₹320", style: AppTextStyles.titleLarge().copyWith(fontWeight: FontWeight.bold)),
                          Container(
                            padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                            decoration: BoxDecoration(color: theme.primaryColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(4.r)),
                            child: Text("CUSTOMIZABLE", style: AppTextStyles.labelSmall(color: theme.primaryColor).copyWith(fontWeight: FontWeight.bold, fontSize: 8.sp)),
                          ),
                        ],
                      ),
                    ],
                  ),
                  SizedBox(height: 16.h),
                  Text(
                    "Authentic aromatic rice cooked with tender chicken pieces, saffron, and whole spices. Served with creamy Raita and spicy Mirchi ka Salan.",
                    style: AppTextStyles.bodyMedium(color: Colors.grey),
                  ),
                  SizedBox(height: 16.h),
                  Wrap(
                    spacing: 8.w,
                    runSpacing: 8.h,
                    children: [
                      _buildTag(context, Icons.scale, "500g", Colors.grey),
                      _buildTag(context, Icons.local_fire_department, "Med Spicy", Colors.orange),
                      _buildTag(context, Icons.bolt, "720 Cal", Colors.blue),
                      _buildTag(context, Icons.fitness_center, "32g Pro", Colors.green),
                    ],
                  ),
                  SizedBox(height: 16.h),
                  Row(
                    children: [
                      Text("Key Ingredients:", style: AppTextStyles.labelSmall().copyWith(fontWeight: FontWeight.bold)),
                      SizedBox(width: 8.w),
                      _buildIngredient(context, Icons.spa, "Saffron", Colors.orange),
                      _buildIngredient(context, Icons.grain, "Basmati Rice", Colors.amber),
                      _buildIngredient(context, Icons.egg_alt, "Chicken", Colors.redAccent),
                    ],
                  ),
                  SizedBox(height: 16.h),
                  Divider(height: 1),
                  SizedBox(height: 16.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text("User Reviews", style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
                          Row(
                            children: [
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                                decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(4.r)),
                                child: Row(
                                  children: [
                                    Text("4.8", style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.bold, fontSize: 10.sp)),
                                    SizedBox(width: 4.w),
                                    Icon(Icons.star, color: Colors.green.shade700, size: 10.sp),
                                  ],
                                ),
                              ),
                              SizedBox(width: 8.w),
                              Text("100+ ratings", style: AppTextStyles.labelSmall(color: Colors.grey).copyWith(decoration: TextDecoration.underline)),
                            ],
                          ),
                        ],
                      ),
                      Row(
                        children: [
                          Text("Read All", style: AppTextStyles.labelMedium(color: theme.primaryColor).copyWith(fontWeight: FontWeight.bold)),
                          Icon(Icons.chevron_right, color: theme.primaryColor),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          
          // Add to cart bottom bar
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              border: Border(top: BorderSide(color: theme.dividerColor)),
            ),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Container(
                    decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(8.r)),
                    child: Row(
                      children: [
                        IconButton(icon: Icon(Icons.remove, size: 20.sp), onPressed: () {}),
                        Text("1", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                        IconButton(icon: Icon(Icons.add, size: 20.sp), onPressed: () {}),
                      ],
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {},
                      style: ElevatedButton.styleFrom(
                        backgroundColor: theme.primaryColor,
                        padding: EdgeInsets.symmetric(vertical: 16.h),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.r)),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Padding(
                            padding: const EdgeInsets.only(left: 16.0),
                            child: Text("Add to Cart", style: AppTextStyles.titleMedium().copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                          ),
                          Padding(
                            padding: const EdgeInsets.only(right: 16.0),
                            child: Text("₹320", style: AppTextStyles.titleMedium().copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTag(BuildContext context, IconData icon, String text, Color color) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 14.sp),
          SizedBox(width: 4.w),
          Text(text, style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 10.sp)),
        ],
      ),
    );
  }

  Widget _buildIngredient(BuildContext context, IconData icon, String text, Color color) {
    final theme = Theme.of(context);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 4.h),
      margin: EdgeInsets.only(right: 8.w),
      decoration: BoxDecoration(
        border: Border.all(color: theme.dividerColor),
        borderRadius: BorderRadius.circular(4.r),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 12.sp),
          SizedBox(width: 4.w),
          Text(text, style: AppTextStyles.labelSmall(color: Colors.grey)),
        ],
      ),
    );
  }
}
