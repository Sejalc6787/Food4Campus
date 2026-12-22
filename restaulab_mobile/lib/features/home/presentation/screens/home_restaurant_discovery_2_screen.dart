import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class HomeRestaurantDiscovery2Screen extends StatelessWidget {
  const HomeRestaurantDiscovery2Screen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        backgroundColor: theme.scaffoldBackgroundColor.withValues(alpha: 0.95),
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        leading: Padding(
          padding: EdgeInsets.all(8.w),
          child: Container(
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              shape: BoxShape.circle,
              border: Border.all(color: theme.dividerColor),
            ),
            child: IconButton(
              icon: Icon(Icons.arrow_back, color: theme.colorScheme.onSurface, size: 20.sp),
              onPressed: () {},
              padding: EdgeInsets.zero,
            ),
          ),
        ),
        title: Text("All Categories", style: AppTextStyles.titleLarge().copyWith(fontWeight: FontWeight.bold)),
        actions: [
          Padding(
            padding: EdgeInsets.all(8.w),
            child: Container(
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                shape: BoxShape.circle,
                border: Border.all(color: theme.dividerColor),
              ),
              child: IconButton(
                icon: Icon(Icons.search, color: theme.colorScheme.onSurface, size: 20.sp),
                onPressed: () {},
                padding: EdgeInsets.zero,
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Search Bar
          Padding(
            padding: EdgeInsets.all(16.w),
            child: Container(
              height: 48.h,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                borderRadius: BorderRadius.circular(12.r),
                boxShadow: [
                  BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 4, offset: Offset(0, 2)),
                ],
              ),
              child: Row(
                children: [
                  SizedBox(width: 16.w),
                  Icon(Icons.search, color: Colors.grey, size: 20.sp),
                  SizedBox(width: 8.w),
                  Expanded(
                    child: TextField(
                      decoration: InputDecoration(
                        hintText: "Find a category...",
                        hintStyle: AppTextStyles.bodyMedium(color: Colors.grey),
                        border: InputBorder.none,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          // Grid
          Expanded(
            child: GridView.count(
              crossAxisCount: 2,
              padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
              crossAxisSpacing: 16.w,
              mainAxisSpacing: 16.h,
              childAspectRatio: 0.85,
              children: [
                _buildCategoryItem(context, "Biryani", "42 Items", imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp'),
                _buildCategoryItem(context, "North Indian", "35 Items", imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPlPkOvxewMtT1roSHYcGFVkQy9mhHxb6cnPCTckFX_u_Y6noq4bH2DsZIMTyj8GJrAOePH1iWz5o5CkYK1yWlnqc3e4hz8sfBoBl_qYFDmDmmTaYOek4yOxGZslD0YmwVg2jvFnyPmJ5kDhSgXF-DiWl26TVD9VTDHjcPMVeNSPY-oKsjMmmytD7BQVRSe3OacNEBFDU6pdxBluKCwxGKoh1pybVShCX5_8hACkHn3bFR-ygGWv8NY0-LZCHVwTydxNakb0u0_XSi'),
                _buildCategoryItem(context, "Thali", "18 Items", imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDdxR2K-9P7JWErhM0QIcOfZOGSY9Mvb_lVVFTuXx0VtB0NdIDeCpjYHL6pWTFnG8iDylLxgDYiL65NvL1-fr5Nst7muZz-EnOiykZ9w8YhorVKo8l4FNmsU32Ifj42BEaX371gDju3ZfRAXXg--eslichQujlzzTp19s7f08O9j-cb0kUIU_gt4ey2Ld0C00T4uvm63ywGzQQyud4zD9Jk_GcBwlNEPDWYuht4015mHVtUDTiSHsQMMF-yeI5qNEhWC-p7cQofuNaR'),
                _buildCategoryItem(context, "Pizza", "24 Items", imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuApULB-K7GKEe7lOhqwaJRs-cH-mOguiIC-wgr3PQoZHyrondKXmdrbcvAfz9dNjn0Ak3xCsIN62QQaaXgr9Wz_yFoR0Sho0F7iKi9rFt7entcGhm9s3jImLIFv7YQbwa44gcBohpPl-IN2zp57J7yxtIcFzq1_ZzYQ_sOFJyuBIHUaC-YmIenXPB5QxwX1omlaW-934ukI-9fvBWCUt5s4EOgGC2EdVUvHn2pLEttOUiyMqGHZG76M7pXrpl8ghHX7NknSn8IPdhUX'),
                _buildCategoryItem(context, "South Indian", "28 Items", icon: Icons.tapas, iconColor: Colors.orange),
                _buildCategoryItem(context, "Chinese", "31 Items", icon: Icons.ramen_dining, iconColor: Colors.red),
                _buildCategoryItem(context, "Rolls", "15 Items", imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDalvz0xoSSA9LyeuAiJ7o5y-XAry4ZdopDS6h75rQs9XnlOgVnI_gVMB2Gfz9ND6ehwOzdXDNcbmKhGJols8g68bFMWTLb_Ldz3Y27Oa_EE6rXPs8EeglA-Nb2NroYUSgM0_MTjtcxg6Fo_tXGOZ-_wg9vE4EdGENGZVUfDSN5zwWtLgKzAJuPHOUWvodo8FnXNr5z9JMi5zysbauAc7D3B-ntssh-_7rqWQGP7dqYWonCWL_rOzYW4-XMmGqxfDAnWeno06MwyqYk'),
                _buildCategoryItem(context, "Desserts", "22 Items", icon: Icons.icecream, iconColor: Colors.pink),
                _buildCategoryItem(context, "Beverages", "14 Items", icon: Icons.local_bar, iconColor: Colors.blue),
                _buildCategoryItem(context, "Snacks", "45 Items", icon: Icons.fastfood, iconColor: Colors.yellow),
                _buildCategoryItem(context, "Healthy", "9 Items", icon: Icons.eco, iconColor: Colors.green),
                _buildCategoryItem(context, "Combos", "16 Items", icon: Icons.lunch_dining, iconColor: Colors.purple),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: _buildBottomNavigationBar(context),
    );
  }

  Widget _buildCategoryItem(BuildContext context, String title, String subtitle, {String? imageUrl, IconData? icon, Color? iconColor}) {
    final theme = Theme.of(context);
    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(24.r),
        border: Border.all(color: theme.dividerColor),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.02), blurRadius: 4, offset: Offset(0, 2)),
        ],
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 80.w,
            height: 80.w,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: imageUrl == null ? iconColor?.withValues(alpha: 0.1) : theme.colorScheme.surface,
              border: Border.all(color: theme.scaffoldBackgroundColor, width: 4),
              image: imageUrl != null ? DecorationImage(image: NetworkImage(imageUrl), fit: BoxFit.cover) : null,
              boxShadow: [
                BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurStyle: BlurStyle.inner),
              ],
            ),
            child: imageUrl == null && icon != null ? Icon(icon, color: iconColor, size: 40.sp) : null,
          ),
          SizedBox(height: 12.h),
          Text(title, style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
          SizedBox(height: 4.h),
          Container(
            padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
            decoration: BoxDecoration(
              color: theme.primaryColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(100.r),
            ),
            child: Text(subtitle, style: AppTextStyles.labelSmall(color: theme.primaryColor).copyWith(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  Widget _buildBottomNavigationBar(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        border: Border(top: BorderSide(color: theme.dividerColor)),
      ),
      child: SafeArea(
        child: SizedBox(
          height: 64.h,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildNavItem(context, Icons.home, "Home", false),
              _buildNavItem(context, Icons.grid_view, "Menu", true),
              _buildFloatingCartIcon(context),
              _buildNavItem(context, Icons.receipt_long, "Orders", false),
              _buildNavItem(context, Icons.settings, "Account", false),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildNavItem(BuildContext context, IconData icon, String label, bool isActive) {
    final color = isActive ? Theme.of(context).primaryColor : Colors.grey;
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, color: color, size: 24.sp),
        SizedBox(height: 4.h),
        Text(label, style: AppTextStyles.labelSmall(color: color).copyWith(fontWeight: isActive ? FontWeight.bold : FontWeight.normal)),
      ],
    );
  }

  Widget _buildFloatingCartIcon(BuildContext context) {
    final theme = Theme.of(context);
    return Transform.translate(
      offset: Offset(0, -20.h),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: 56.w,
            height: 56.w,
            decoration: BoxDecoration(
              color: theme.brightness == Brightness.dark ? Colors.white : Colors.black,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(color: Colors.black.withValues(alpha: 0.2), blurRadius: 10, offset: Offset(0, 4)),
              ],
            ),
            child: Icon(Icons.shopping_cart, color: theme.brightness == Brightness.dark ? Colors.black : Colors.white, size: 26.sp),
          ),
          Positioned(
            top: -4.h,
            right: -4.w,
            child: Container(
              padding: EdgeInsets.all(6.w),
              decoration: BoxDecoration(
                color: theme.primaryColor,
                shape: BoxShape.circle,
                border: Border.all(color: theme.colorScheme.surface, width: 2),
              ),
              child: Text("2", style: TextStyle(color: Colors.white, fontSize: 10.sp, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
    );
  }
}
