import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class HomeRestaurantDiscovery3Screen extends StatelessWidget {
  const HomeRestaurantDiscovery3Screen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: PreferredSize(
        preferredSize: Size.fromHeight(kToolbarHeight),
        child: Container(
          color: theme.scaffoldBackgroundColor.withValues(alpha: 0.95),
          padding: EdgeInsets.only(top: MediaQuery.of(context).padding.top, left: 8.w, right: 16.w, bottom: 8.h),
          child: Row(
            children: [
              IconButton(
                icon: Icon(Icons.arrow_back, color: theme.colorScheme.onSurface),
                onPressed: () {},
              ),
              Expanded(
                child: Container(
                  height: 44.h,
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surface,
                    borderRadius: BorderRadius.circular(12.r),
                    boxShadow: [
                      BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4, offset: Offset(0, 2)),
                    ],
                  ),
                  child: Row(
                    children: [
                      SizedBox(width: 12.w),
                      Icon(Icons.search, color: theme.primaryColor, size: 20.sp),
                      SizedBox(width: 8.w),
                      Expanded(
                        child: TextField(
                          autofocus: true,
                          decoration: InputDecoration(
                            hintText: "Search in Spice Garden...",
                            hintStyle: AppTextStyles.bodyMedium(color: Colors.grey),
                            border: InputBorder.none,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Recent Searches
            Padding(
              padding: EdgeInsets.fromLTRB(16.w, 16.h, 16.w, 8.h),
              child: Text("RECENT SEARCHES", style: AppTextStyles.labelSmall(color: Colors.grey).copyWith(fontWeight: FontWeight.bold, letterSpacing: 1.2)),
            ),
            _buildRecentSearchItem(context, "Chicken Biryani"),
            _buildRecentSearchItem(context, "Butter Naan"),
            
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
              child: Divider(color: theme.dividerColor),
            ),
            
            // Popular Section Header
            Padding(
              padding: EdgeInsets.fromLTRB(16.w, 8.h, 16.w, 12.h),
              child: Row(
                children: [
                  Text("Popular on Spice Garden", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                  SizedBox(width: 8.w),
                  Icon(Icons.trending_up, color: theme.primaryColor, size: 20.sp),
                ],
              ),
            ),
            
            // Filters
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 4.h),
              child: Row(
                children: [
                  _buildFilterToggle(context, "Veg Only", icon: Icons.fiber_manual_record, iconColor: Colors.green, isSelected: false),
                  _buildFilterToggle(context, "Rating 4.0+", icon: Icons.star, iconColor: Colors.grey, isSelected: false),
                  _buildFilterToggle(context, "Spicy", icon: Icons.local_fire_department, iconColor: Colors.grey, isSelected: false),
                ],
              ),
            ),
            
            SizedBox(height: 16.h),
            
            // Item List
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 16.w),
              child: Column(
                children: [
                  _buildMenuItem(
                    context,
                    title: "Hyderabadi Chicken Dum Biryani",
                    description: "Authentic aromatic rice cooked with tender chicken pieces and spices.",
                    price: "₹320",
                    rating: "4.8",
                    reviewCount: "120",
                    isVeg: false,
                    tag: "Bestseller",
                    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp',
                  ),
                  SizedBox(height: 16.h),
                  _buildMenuItem(
                    context,
                    title: "Paneer Butter Masala",
                    description: "Rich creamy tomato gravy with soft paneer cubes, served with cream.",
                    price: "₹240",
                    rating: "4.6",
                    reviewCount: "85",
                    isVeg: true,
                    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPlPkOvxewMtT1roSHYcGFVkQy9mhHxb6cnPCTckFX_u_Y6noq4bH2DsZIMTyj8GJrAOePH1iWz5o5CkYK1yWlnqc3e4hz8sfBoBl_qYFDmDmmTaYOek4yOxGZslD0YmwVg2jvFnyPmJ5kDhSgXF-DiWl26TVD9VTDHjcPMVeNSPY-oKsjMmmytD7BQVRSe3OacNEBFDU6pdxBluKCwxGKoh1pybVShCX5_8hACkHn3bFR-ygGWv8NY0-LZCHVwTydxNakb0u0_XSi',
                  ),
                  SizedBox(height: 16.h),
                  _buildMenuItem(
                    context,
                    title: "Deluxe North Indian Thali",
                    description: "Dal makhani, paneer subzi, mix veg, rice, 2 roti, sweet.",
                    price: "₹180",
                    rating: "4.9",
                    reviewCount: "210",
                    isVeg: true,
                    tag: "Must Try",
                    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDdxR2K-9P7JWErhM0QIcOfZOGSY9Mvb_lVVFTuXx0VtB0NdIDeCpjYHL6pWTFnG8iDylLxgDYiL65NvL1-fr5Nst7muZz-EnOiykZ9w8YhorVKo8l4FNmsU32Ifj42BEaX371gDju3ZfRAXXg--eslichQujlzzTp19s7f08O9j-cb0kUIU_gt4ey2Ld0C00T4uvm63ywGzQQyud4zD9Jk_GcBwlNEPDWYuht4015mHVtUDTiSHsQMMF-yeI5qNEhWC-p7cQofuNaR',
                  ),
                  SizedBox(height: 16.h),
                  _buildMenuItem(
                    context,
                    title: "Chicken Pepperoni Pizza",
                    description: "Classic hand tossed pizza with generous pepperoni slices.",
                    price: "₹380",
                    rating: "4.5",
                    reviewCount: "62",
                    isVeg: false,
                    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuApULB-K7GKEe7lOhqwaJRs-cH-mOguiIC-wgr3PQoZHyrondKXmdrbcvAfz9dNjn0Ak3xCsIN62QQaaXgr9Wz_yFoR0Sho0F7iKi9rFt7entcGhm9s3jImLIFv7YQbwa44gcBohpPl-IN2zp57J7yxtIcFzq1_ZzYQ_sOFJyuBIHUaC-YmIenXPB5QxwX1omlaW-934ukI-9fvBWCUt5s4EOgGC2EdVUvHn2pLEttOUiyMqGHZG76M7pXrpl8ghHX7NknSn8IPdhUX',
                  ),
                  SizedBox(height: 32.h),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRecentSearchItem(BuildContext context, String text) {
    return InkWell(
      onTap: () {},
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
        child: Row(
          children: [
            Icon(Icons.history, color: Colors.grey, size: 20.sp),
            SizedBox(width: 12.w),
            Expanded(child: Text(text, style: AppTextStyles.bodyLarge())),
            Transform.rotate(
              angle: -0.785, // -45 degrees approx
              child: Icon(Icons.arrow_forward, color: Colors.grey, size: 16.sp),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFilterToggle(BuildContext context, String label, {IconData? icon, Color? iconColor, required bool isSelected}) {
    final theme = Theme.of(context);
    return Container(
      margin: EdgeInsets.only(right: 8.w),
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
      decoration: BoxDecoration(
        color: isSelected ? theme.primaryColor.withValues(alpha: 0.1) : theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(8.r),
        border: Border.all(color: isSelected ? theme.primaryColor : theme.dividerColor),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            if (icon == Icons.fiber_manual_record)
              Container(
                padding: EdgeInsets.all(1.w),
                decoration: BoxDecoration(border: Border.all(color: iconColor!), borderRadius: BorderRadius.circular(2.r)),
                child: Icon(icon, color: iconColor, size: 8.sp),
              )
            else
              Icon(icon, color: iconColor, size: 16.sp),
            SizedBox(width: 6.w),
          ],
          Text(label, style: TextStyle(color: isSelected ? theme.primaryColor : theme.colorScheme.onSurface, fontWeight: FontWeight.bold, fontSize: 14.sp)),
        ],
      ),
    );
  }

  Widget _buildMenuItem(
    BuildContext context, {
    required String title,
    required String description,
    required String price,
    required String rating,
    required String reviewCount,
    required bool isVeg,
    String? tag,
    required String imageUrl,
  }) {
    final theme = Theme.of(context);
    return Container(
      padding: EdgeInsets.all(12.w),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: theme.dividerColor),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.02), blurRadius: 4, offset: Offset(0, 2)),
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
                      padding: EdgeInsets.all(2.w),
                      decoration: BoxDecoration(border: Border.all(color: isVeg ? Colors.green : Colors.red), borderRadius: BorderRadius.circular(4.r)),
                      child: Icon(Icons.circle, color: isVeg ? Colors.green : Colors.red, size: 8.sp),
                    ),
                    if (tag != null) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: tag == "Bestseller" ? Colors.orange.shade100 : theme.primaryColor.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Text(tag, style: AppTextStyles.labelSmall(color: tag == "Bestseller" ? Colors.orange.shade800 : theme.primaryColor).copyWith(fontWeight: FontWeight.bold, fontSize: 10.sp)),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 4.h),
                Text(title, style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                SizedBox(height: 4.h),
                Text(description, style: AppTextStyles.bodySmall(color: Colors.grey), maxLines: 2, overflow: TextOverflow.ellipsis),
                SizedBox(height: 8.h),
                Row(
                  children: [
                    Text(price, style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                    SizedBox(width: 12.w),
                    Container(width: 1, height: 12.h, color: theme.dividerColor),
                    SizedBox(width: 12.w),
                    Icon(Icons.star, color: Colors.amber, size: 14.sp),
                    SizedBox(width: 2.w),
                    Text(rating, style: AppTextStyles.labelMedium().copyWith(fontWeight: FontWeight.bold)),
                    SizedBox(width: 2.w),
                    Text("($reviewCount)", style: AppTextStyles.labelMedium(color: Colors.grey)),
                  ],
                ),
              ],
            ),
          ),
          SizedBox(width: 12.w),
          Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.bottomCenter,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(12.r),
                child: Image.network(imageUrl, width: 110.w, height: 110.w, fit: BoxFit.cover),
              ),
              Positioned(
                bottom: -10.h,
                child: Container(
                  padding: EdgeInsets.symmetric(horizontal: 24.w, vertical: 6.h),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surface,
                    borderRadius: BorderRadius.circular(8.r),
                    border: Border.all(color: theme.dividerColor),
                    boxShadow: [
                      BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 4, offset: Offset(0, 2)),
                    ],
                  ),
                  child: Text("ADD", style: AppTextStyles.labelLarge(color: Colors.green.shade600).copyWith(fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
