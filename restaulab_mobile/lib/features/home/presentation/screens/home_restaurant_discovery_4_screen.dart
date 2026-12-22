import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import '../../../../core/theme/app_text_styles.dart';

class HomeRestaurantDiscovery4Screen extends StatefulWidget {
  const HomeRestaurantDiscovery4Screen({super.key});

  @override
  State<HomeRestaurantDiscovery4Screen> createState() => _HomeRestaurantDiscovery4ScreenState();
}

class _HomeRestaurantDiscovery4ScreenState extends State<HomeRestaurantDiscovery4Screen> {
  int _selectedCategoryIndex = 0;
  bool _isVegSelected = false;
  bool _isNonVegSelected = false;

  final List<String> _categories = [
    "Recommended",
    "Starters",
    "Main\nCourse",
    "Breads",
    "Rice &\nBiryani",
    "Desserts"
  ];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: _buildAppBar(context),
      body: Column(
        children: [
          _buildFilterRow(context),
          Expanded(
            child: Row(
              children: [
                _buildSidebar(context),
                Expanded(child: _buildMenuContent(context)),
              ],
            ),
          ),
        ],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: _buildFloatingCart(context),
    );
  }

  PreferredSizeWidget _buildAppBar(BuildContext context) {
    final theme = Theme.of(context);
    return AppBar(
      backgroundColor: theme.colorScheme.surface,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      centerTitle: true,
      leading: IconButton(
        icon: Icon(Icons.arrow_back, color: theme.colorScheme.onSurface),
        onPressed: () {},
      ),
      title: Column(
        children: [
          Text("Spice Garden", style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text("North Indian", style: AppTextStyles.labelSmall(color: Colors.grey)),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: 4.w),
                child: Icon(Icons.circle, color: Colors.grey, size: 4.sp),
              ),
              Text("Chinese", style: AppTextStyles.labelSmall(color: Colors.grey)),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: 4.w),
                child: Icon(Icons.circle, color: Colors.grey, size: 4.sp),
              ),
              Text("4.5", style: AppTextStyles.labelSmall(color: Colors.grey)),
              Icon(Icons.star, color: Colors.green, size: 10.sp),
            ],
          ),
        ],
      ),
      actions: [
        IconButton(icon: Icon(Icons.search, color: theme.colorScheme.onSurface), onPressed: () {}),
        IconButton(icon: Icon(Icons.more_vert, color: theme.colorScheme.onSurface), onPressed: () {}),
      ],
      bottom: PreferredSize(
        preferredSize: Size.fromHeight(1.0),
        child: Divider(height: 1.0, color: theme.dividerColor),
      ),
    );
  }

  Widget _buildFilterRow(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      color: theme.colorScheme.surface,
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            _buildToggleFilter(context, "Veg", Colors.green, _isVegSelected, (v) => setState(() => _isVegSelected = v)),
            SizedBox(width: 16.w),
            _buildToggleFilter(context, "Non-Veg", Colors.red, _isNonVegSelected, (v) => setState(() => _isNonVegSelected = v)),
            SizedBox(width: 16.w),
            Container(width: 1, height: 16.h, color: theme.dividerColor),
            SizedBox(width: 16.w),
            _buildChipFilter(context, "Bestseller"),
            SizedBox(width: 8.w),
            _buildChipFilter(context, "Spicy"),
          ],
        ),
      ),
    );
  }

  Widget _buildToggleFilter(BuildContext context, String label, Color activeColor, bool value, ValueChanged<bool> onChanged) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 36.w,
          height: 20.h,
          child: Switch(
            value: value,
            onChanged: onChanged,
            activeThumbColor: Colors.white,
            activeTrackColor: activeColor,
            inactiveThumbColor: Colors.white,
            inactiveTrackColor: Colors.grey.shade300,
            materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
        ),
        SizedBox(width: 8.w),
        Text(label, style: AppTextStyles.labelMedium(color: Colors.grey).copyWith(fontWeight: FontWeight.bold)),
      ],
    );
  }

  Widget _buildChipFilter(BuildContext context, String label) {
    final theme = Theme.of(context);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(100.r),
        border: Border.all(color: theme.dividerColor),
      ),
      child: Text(label, style: AppTextStyles.labelMedium(color: Colors.grey).copyWith(fontWeight: FontWeight.bold)),
    );
  }

  Widget _buildSidebar(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: 88.w,
      color: theme.brightness == Brightness.dark ? Color(0xFF1F1A16) : Colors.grey.shade50,
      child: ListView.builder(
        itemCount: _categories.length,
        itemBuilder: (context, index) {
          final isSelected = index == _selectedCategoryIndex;
          return InkWell(
            onTap: () => setState(() => _selectedCategoryIndex = index),
            child: Container(
              padding: EdgeInsets.symmetric(vertical: 20.h),
              decoration: BoxDecoration(
                color: isSelected ? theme.colorScheme.surface : Colors.transparent,
                border: Border(
                  right: BorderSide(
                    color: isSelected ? theme.primaryColor : Colors.transparent,
                    width: 3.w,
                  ),
                ),
              ),
              child: Column(
                children: [
                  if (index == 0) ...[
                    Container(
                      padding: EdgeInsets.all(6.w),
                      decoration: BoxDecoration(color: theme.primaryColor.withValues(alpha: 0.1), shape: BoxShape.circle),
                      child: Icon(Icons.thumb_up, color: theme.primaryColor, size: 18.sp),
                    ),
                    SizedBox(height: 4.h),
                  ],
                  Text(
                    _categories[index],
                    textAlign: TextAlign.center,
                    style: AppTextStyles.labelSmall(
                      color: isSelected ? (theme.brightness == Brightness.dark ? Colors.white : Colors.black) : Colors.grey,
                    ).copyWith(fontWeight: isSelected ? FontWeight.bold : FontWeight.w500),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildMenuContent(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      color: theme.colorScheme.surface,
      child: ListView(
        padding: EdgeInsets.only(bottom: 100.h),
        children: [
          _buildCategorySection(context, "Recommended", [
            _buildMenuItem(
              context,
              title: "Paneer Butter Masala",
              price: "₹240",
              rating: "4.6",
              ratingCount: "186 ratings",
              desc: "Rich and creamy tomato gravy with soft cubes of cottage cheese.",
              isVeg: true,
              tag: "Bestseller",
              imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPlPkOvxewMtT1roSHYcGFVkQy9mhHxb6cnPCTckFX_u_Y6noq4bH2DsZIMTyj8GJrAOePH1iWz5o5CkYK1yWlnqc3e4hz8sfBoBl_qYFDmDmmTaYOek4yOxGZslD0YmwVg2jvFnyPmJ5kDhSgXF-DiWl26TVD9VTDHjcPMVeNSPY-oKsjMmmytD7BQVRSe3OacNEBFDU6pdxBluKCwxGKoh1pybVShCX5_8hACkHn3bFR-ygGWv8NY0-LZCHVwTydxNakb0u0_XSi',
              addButton: _buildAddButton(context),
            ),
            _buildMenuItem(
              context,
              title: "Hyderabadi Chicken Dum Biryani",
              price: "₹320",
              rating: "4.5",
              ratingCount: "1.2k ratings",
              desc: "Authentic aromatic rice cooked with tender chicken pieces and exotic spices.",
              isVeg: false,
              tag: "Spicy",
              tagColor: Colors.red,
              imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCE7YVMtuj0GNmICWflQscUKUTIPLcDCvmbolRdGSYBoFZtX-hbvckXGuhuwxMijR4ZG7dgMl49hpeI2roEm9twzyS675Q2uBCyEK33UmFGwvlxh-bz_vILe0A_Xi2ZGdvKwCz3cMTigJR_Tm68QezqIO0Z5X5jJRqquFkKVCY-OGcbh_nThkR0J-00oPmUh4mzq-pEFxsfXNFEGaFvsslJGf45xnqKHX9Tm_L-TrRuyrCv3mUJuj1Y9MXtAJyIAm8sesft8LRNwPAp',
              addButton: _buildQuantityControl(context, 2),
            ),
          ]),
          Divider(thickness: 8, color: theme.dividerColor.withValues(alpha: 0.1)),
          _buildCategorySection(context, "Starters", [
            _buildMenuItem(
              context,
              title: "Gobi Manchurian Dry",
              price: "₹180",
              rating: "4.2",
              ratingCount: "42 ratings",
              desc: "Crispy cauliflower florets tossed in spicy manchurian sauce.",
              isVeg: true,
              imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDdxR2K-9P7JWErhM0QIcOfZOGSY9Mvb_lVVFTuXx0VtB0NdIDeCpjYHL6pWTFnG8iDylLxgDYiL65NvL1-fr5Nst7muZz-EnOiykZ9w8YhorVKo8l4FNmsU32Ifj42BEaX371gDju3ZfRAXXg--eslichQujlzzTp19s7f08O9j-cb0kUIU_gt4ey2Ld0C00T4uvm63ywGzQQyud4zD9Jk_GcBwlNEPDWYuht4015mHVtUDTiSHsQMMF-yeI5qNEhWC-p7cQofuNaR',
              addButton: _buildAddButton(context),
            ),
          ]),
          Divider(thickness: 8, color: theme.dividerColor.withValues(alpha: 0.1)),
          _buildCategorySection(context, "Main Course", [
            _buildMenuItem(
              context,
              title: "Dal Makhani",
              price: "₹210",
              rating: "4.9",
              ratingCount: "510 ratings",
              desc: "Black lentils cooked overnight with cream and butter. A classic!",
              isVeg: true,
              imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCDskQeAyGLR0-BNqndfzKNali5ZKrOMer8migmlucdpfA5unU6N2EFrKcKKsilXNDVZBnC4kDaOZoi8TUdc1zvya-2ezca7jzW51s-qhKK3jq2PMl4TuV77HdEPAS49N-wsHVyQ503ALKDDdPn3j-316pKAQ0Z2b-Tz-h4DbjRgeY0iqF7sCI45ZLYGVx8duIKKfA0uQeSGQOX7oUcpDnCoqSkOfLHAJchaOD2BroYtDnlHQefA6PyMyYT9XaXePwBsWLD684SfYb',
              addButton: _buildAddButton(context),
            ),
          ]),
        ],
      ),
    );
  }

  Widget _buildCategorySection(BuildContext context, String title, List<Widget> items) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: EdgeInsets.fromLTRB(16.w, 24.h, 16.w, 8.h),
          child: Text(title, style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
        ),
        ...items,
      ],
    );
  }

  Widget _buildMenuItem(
    BuildContext context, {
    required String title,
    required String price,
    required String rating,
    required String ratingCount,
    required String desc,
    required bool isVeg,
    String? tag,
    Color? tagColor,
    required String imageUrl,
    required Widget addButton,
  }) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 12.h),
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
                          color: tagColor != null ? tagColor.withValues(alpha: 0.1) : Colors.orange.shade100,
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Row(
                          children: [
                            if (tag == "Bestseller") Icon(Icons.star, color: Colors.orange.shade800, size: 10.sp),
                            if (tag == "Bestseller") SizedBox(width: 2.w),
                            Text(tag, style: AppTextStyles.labelSmall(color: tagColor ?? Colors.orange.shade800).copyWith(fontWeight: FontWeight.bold, fontSize: 10.sp)),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 4.h),
                Text(title, style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
                SizedBox(height: 4.h),
                Text(price, style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold)),
                SizedBox(height: 4.h),
                Row(
                  children: [
                    Row(
                      children: List.generate(5, (index) => Icon(Icons.star, color: Colors.amber, size: 12.sp)),
                    ),
                    SizedBox(width: 4.w),
                    Text(ratingCount, style: AppTextStyles.labelSmall(color: Colors.grey).copyWith(fontWeight: FontWeight.w500)),
                  ],
                ),
                SizedBox(height: 4.h),
                Text(desc, style: AppTextStyles.labelMedium(color: Colors.grey), maxLines: 2, overflow: TextOverflow.ellipsis),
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
                child: Image.network(imageUrl, width: 100.w, height: 100.w, fit: BoxFit.cover),
              ),
              Positioned(
                bottom: -10.h,
                child: addButton,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAddButton(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: 80.w,
      height: 32.h,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(8.r),
        border: Border.all(color: theme.dividerColor),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 4, offset: Offset(0, 2)),
        ],
      ),
      alignment: Alignment.center,
      child: Text("ADD", style: AppTextStyles.labelLarge(color: Colors.green.shade600).copyWith(fontWeight: FontWeight.bold)),
    );
  }

  Widget _buildQuantityControl(BuildContext context, int quantity) {
    final theme = Theme.of(context);
    return Container(
      width: 90.w,
      height: 32.h,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(8.r),
        border: Border.all(color: theme.dividerColor),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 4, offset: Offset(0, 2)),
        ],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(child: Center(child: Text("-", style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 18.sp)))),
          Text(quantity.toString(), style: AppTextStyles.labelLarge(color: Colors.green.shade600).copyWith(fontWeight: FontWeight.bold)),
          Expanded(child: Center(child: Text("+", style: TextStyle(color: Colors.green.shade600, fontWeight: FontWeight.bold, fontSize: 18.sp)))),
        ],
      ),
    );
  }

  Widget _buildFloatingCart(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Container(
        height: 60.h,
        decoration: BoxDecoration(
          color: theme.primaryColor,
          borderRadius: BorderRadius.circular(16.r),
          boxShadow: [
            BoxShadow(color: theme.primaryColor.withValues(alpha: 0.3), blurRadius: 10, offset: Offset(0, 4)),
          ],
        ),
        padding: EdgeInsets.symmetric(horizontal: 16.w),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text("2 ITEMS ADDED", style: AppTextStyles.labelSmall(color: Colors.white).copyWith(fontWeight: FontWeight.bold)),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text("₹640", style: AppTextStyles.titleMedium().copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
                    SizedBox(width: 4.w),
                    Text("₹720", style: AppTextStyles.labelMedium(color: Colors.white70).copyWith(decoration: TextDecoration.lineThrough)),
                  ],
                ),
              ],
            ),
            Row(
              children: [
                Text("VIEW CART", style: AppTextStyles.labelLarge(color: Colors.white).copyWith(fontWeight: FontWeight.bold)),
                SizedBox(width: 8.w),
                Container(
                  padding: EdgeInsets.all(6.w),
                  decoration: BoxDecoration(color: Colors.black12, shape: BoxShape.circle),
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
