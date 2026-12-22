import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class HomeRestaurantDiscovery1Screen extends StatelessWidget {
  const HomeRestaurantDiscovery1Screen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      backgroundColor: Colors.black54, // Simulating the blurry map background
      body: Stack(
        children: [
          // Background placeholder map view
          Positioned.fill(
            child: Container(
              color: theme.scaffoldBackgroundColor,
              child: Opacity(
                opacity: 0.6,
                child: Center(
                  child: Text("Map View Blur Marker Placeholder", style: TextStyle(color: Colors.grey)),
                ),
              ),
            ),
          ),
          
          // Top Bar
          Positioned(
            top: 0, left: 0, right: 0,
            child: Container(
              padding: EdgeInsets.only(top: MediaQuery.of(context).padding.top, bottom: 8.h, left: 16.w, right: 16.w),
              decoration: BoxDecoration(
                color: theme.scaffoldBackgroundColor.withValues(alpha: 0.95),
                border: Border(bottom: BorderSide(color: theme.dividerColor)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(Icons.location_on, color: theme.primaryColor),
                      SizedBox(width: 8.w),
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
                ],
              ),
            ),
          ),
          
          // Bottom Sheet (Customer Reviews)
          Positioned(
            bottom: 0, left: 0, right: 0,
            child: Container(
              height: MediaQuery.of(context).size.height * 0.85,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24.r)),
                boxShadow: [
                  BoxShadow(color: Colors.black26, blurRadius: 20, spreadRadius: 5),
                ],
              ),
              child: Column(
                children: [
                  // Handle
                  Container(
                    margin: EdgeInsets.only(top: 12.h, bottom: 4.h),
                    width: 48.w,
                    height: 6.h,
                    decoration: BoxDecoration(
                      color: Colors.grey.shade300,
                      borderRadius: BorderRadius.circular(100.r),
                    ),
                  ),
                  
                  // Header
                  Padding(
                    padding: EdgeInsets.all(20.w),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text("Customer Reviews", style: AppTextStyles.titleLarge().copyWith(fontWeight: FontWeight.bold)),
                            Text("Spice Garden • 1,240 reviews", style: AppTextStyles.bodyMedium(color: Colors.grey)),
                          ],
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
                          decoration: BoxDecoration(
                            color: Colors.green.shade50,
                            borderRadius: BorderRadius.circular(8.r),
                          ),
                          child: Row(
                            children: [
                              Text("4.5", style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.bold, fontSize: 16.sp)),
                              SizedBox(width: 4.w),
                              Icon(Icons.star, color: Colors.green.shade700, size: 16.sp),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  Divider(height: 1),
                  
                  // Content details
                  Expanded(
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Rating Breakdown
                          Padding(
                            padding: EdgeInsets.all(20.w),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text("Rating Breakdown", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                                SizedBox(height: 16.h),
                                _buildRatingBar(context, 5, 860, 0.7, Colors.green),
                                _buildRatingBar(context, 4, 240, 0.2, Colors.lightGreen),
                                _buildRatingBar(context, 3, 80, 0.05, Colors.amber),
                                _buildRatingBar(context, 2, 40, 0.03, Colors.orange),
                                _buildRatingBar(context, 1, 20, 0.02, Colors.red),
                              ],
                            ),
                          ),
                          Divider(height: 1),
                          
                          // Filters
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 12.h),
                            child: Row(
                              children: [
                                _buildFilterChip(context, "Most Recent", isSelected: true),
                                _buildFilterChip(context, "Highest Rated"),
                                _buildFilterChip(context, "Lowest Rated"),
                                _buildFilterChip(context, "Photos Only"),
                              ],
                            ),
                          ),
                          Divider(height: 1),
                          
                          // Reviews list
                          _buildReviewItem(
                            context,
                            name: "Rahul Mehta",
                            initial: "R",
                            initialColor: Colors.purple,
                            rating: 5,
                            timeAgo: "2 days ago",
                            content: "Absolutely loved the Hyderabadi Biryani! The spices were authentic and the chicken was tender. Delivery was super quick too. Will definitely order again.",
                            imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp',
                            helpfulCount: 12,
                          ),
                          Divider(height: 1),
                          _buildReviewItem(
                            context,
                            name: "Priya Singh",
                            initial: "P",
                            initialColor: Colors.blue,
                            rating: 4,
                            timeAgo: "5 days ago",
                            content: "Paneer Butter Masala was rich and creamy. The naan could have been a bit softer, but overall a great meal for a family dinner.",
                            helpfulCount: 4,
                          ),
                          Divider(height: 1),
                          _buildReviewItem(
                            context,
                            name: "Arjun Kumar",
                            avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCiq4lDsOMJJEy2EpOsqPb9L2WvGqzEGZuiYGZTr8AKfp5fQdnFR0dcosVDvU_SONoObIldlQkoUz68qIBBHTTXgXWi-QAZGekPRbCVhZGEP8lh3NkauQARKhyOXO1lu_hRcheuuirScoiFRscqF1Om1Z72Vtb6gtsDvNwQQDojF4lz53BtOCykGeWWAEHc4tmXFxT8gBQyME3aLcN7UPUUNdTaNfEwrWXodjCLWfRbe1dBo6drf850lrcEyPoN8XojH9Udagb2ynLa",
                            rating: 3,
                            timeAgo: "1 week ago",
                            content: "Decent food but delivery took longer than expected. The packaging was good though, no spills.",
                            reply: "Hi Arjun, apologies for the delay. We had a sudden rush that evening. Here's a coupon for your next order!",
                            helpfulCount: 0,
                          ),
                          Divider(height: 1),
                          _buildReviewItem(
                            context,
                            name: "Sneha Reddy",
                            initial: "S",
                            initialColor: Colors.orange,
                            rating: 5,
                            timeAgo: "2 weeks ago",
                            content: "Best Thali in the area! The variety is amazing and everything tastes homemade. Highly recommended for lunch.",
                            imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDdxR2K-9P7JWErhM0QIcOfZOGSY9Mvb_lVVFTuXx0VtB0NdIDeCpjYHL6pWTFnG8iDylLxgDYiL65NvL1-fr5Nst7muZz-EnOiykZ9w8YhorVKo8l4FNmsU32Ifj42BEaX371gDju3ZfRAXXg--eslichQujlzzTp19s7f08O9j-cb0kUIU_gt4ey2Ld0C00T4uvm63ywGzQQyud4zD9Jk_GcBwlNEPDWYuht4015mHVtUDTiSHsQMMF-yeI5qNEhWC-p7cQofuNaR',
                            helpfulCount: 28,
                          ),
                          SizedBox(height: 100.h),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          // Write a review button fixed at bottom
          Positioned(
            bottom: 0, left: 0, right: 0,
            child: Container(
              padding: EdgeInsets.all(20.w),
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                border: Border(top: BorderSide(color: theme.dividerColor)),
              ),
              child: SafeArea(
                top: false,
                child: SizedBox(
                  width: double.infinity,
                  height: 56.h,
                  child: ElevatedButton.icon(
                    onPressed: () {},
                    icon: Icon(Icons.rate_review, color: Colors.white),
                    label: Text("Write a Review", style: AppTextStyles.titleMedium().copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: theme.primaryColor,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.r)),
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

  Widget _buildRatingBar(BuildContext context, int star, int count, double percentage, Color color) {
    return Padding(
      padding: EdgeInsets.only(bottom: 8.h),
      child: Row(
        children: [
          SizedBox(
            width: 32.w,
            child: Text("$star ★", style: AppTextStyles.labelSmall(color: Colors.grey), textAlign: TextAlign.right),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Container(
              height: 8.h,
              decoration: BoxDecoration(
                color: Theme.of(context).dividerColor,
                borderRadius: BorderRadius.circular(4.r),
              ),
              alignment: Alignment.centerLeft,
              child: FractionallySizedBox(
                widthFactor: percentage,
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
            child: Text("$count", style: AppTextStyles.labelSmall(color: Colors.grey), textAlign: TextAlign.right),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip(BuildContext context, String label, {bool isSelected = false}) {
    final theme = Theme.of(context);
    return Container(
      margin: EdgeInsets.only(right: 8.w),
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
      decoration: BoxDecoration(
        color: isSelected ? theme.colorScheme.onSurface : theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(100.r),
        border: Border.all(color: isSelected ? Colors.transparent : theme.dividerColor),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: isSelected ? theme.colorScheme.surface : theme.colorScheme.onSurface,
          fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
          fontSize: 14.sp,
        ),
      ),
    );
  }

  Widget _buildReviewItem(
    BuildContext context, {
    required String name,
    String? initial,
    Color? initialColor,
    String? avatarUrl,
    required int rating,
    required String timeAgo,
    required String content,
    String? imageUrl,
    String? reply,
    required int helpfulCount,
  }) {
    final theme = Theme.of(context);
    return Padding(
      padding: EdgeInsets.all(20.w),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40.w,
                height: 40.w,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: initialColor?.withValues(alpha: 0.2) ?? Colors.grey.shade200,
                  image: avatarUrl != null ? DecorationImage(image: NetworkImage(avatarUrl), fit: BoxFit.cover) : null,
                ),
                alignment: Alignment.center,
                child: avatarUrl == null && initial != null 
                    ? Text(initial, style: TextStyle(color: initialColor, fontWeight: FontWeight.bold, fontSize: 18.sp)) 
                    : null,
              ),
              SizedBox(width: 12.w),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
                  Row(
                    children: [
                      Row(
                        children: List.generate(5, (index) => Icon(
                          index < rating ? Icons.star : Icons.star_border,
                          color: index < rating ? Colors.amber : Colors.grey.shade400,
                          size: 14.sp,
                        )),
                      ),
                      SizedBox(width: 8.w),
                      Text("• $timeAgo", style: AppTextStyles.labelSmall(color: Colors.grey)),
                    ],
                  ),
                ],
              ),
            ],
          ),
          SizedBox(height: 12.h),
          Text(content, style: AppTextStyles.bodyMedium(color: theme.colorScheme.onSurface.withValues(alpha: 0.8))),
          if (imageUrl != null) ...[
            SizedBox(height: 12.h),
            ClipRRect(
              borderRadius: BorderRadius.circular(8.r),
              child: Image.network(imageUrl, width: 64.w, height: 64.w, fit: BoxFit.cover),
            ),
          ],
          if (reply != null) ...[
            SizedBox(height: 12.h),
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: theme.hoverColor,
                borderRadius: BorderRadius.circular(8.r),
                border: Border.all(color: theme.dividerColor),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text("Restaurant Response", style: AppTextStyles.labelSmall().copyWith(fontWeight: FontWeight.bold)),
                      SizedBox(width: 8.w),
                      Text("• 6 days ago", style: AppTextStyles.labelSmall(color: Colors.grey)),
                    ],
                  ),
                  SizedBox(height: 4.h),
                  Text('"$reply"', style: AppTextStyles.bodySmall(color: Colors.grey).copyWith(fontStyle: FontStyle.italic)),
                ],
              ),
            ),
          ],
          SizedBox(height: 12.h),
          Row(
            children: [
              Icon(Icons.thumb_up_alt_outlined, size: 16.sp, color: helpfulCount > 20 ? theme.primaryColor : Colors.grey),
              SizedBox(width: 6.w),
              Text(
                helpfulCount > 0 ? "Helpful ($helpfulCount)" : "Helpful", 
                style: AppTextStyles.labelSmall(color: helpfulCount > 20 ? theme.primaryColor : Colors.grey).copyWith(fontWeight: FontWeight.w500)
              ),
            ],
          ),
        ],
      ),
    );
  }
}
