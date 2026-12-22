import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:cached_network_image/cached_network_image.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/category_model.dart';

/// Category Chip Widget
class CategoryChip extends StatelessWidget {
  final Category category;
  final VoidCallback? onTap;
  final bool isSelected;

  const CategoryChip({
    super.key,
    required this.category,
    this.onTap,
    this.isSelected = false,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    // Determine background based on theme for the new design
    final isMore = category.name.toLowerCase() == 'more';
    final bgColor = isDark 
        ? theme.colorScheme.surface 
        : (isMore ? Colors.grey.shade50 : Colors.orange.shade50);
    
    final iconColor = isMore 
        ? (isDark ? Colors.grey.shade500 : Colors.grey.shade400)
        : theme.primaryColor;

    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Container(
            width: 64.w,
            height: 64.w,
            decoration: BoxDecoration(
              color: isSelected ? theme.primaryColor : bgColor,
              borderRadius: BorderRadius.circular(16.r),
              border: Border.all(
                color: isSelected ? theme.primaryColor : (isDark ? Colors.grey.shade800 : Colors.grey.shade100),
                width: 1,
              ),
              boxShadow: theme.brightness == Brightness.light ? [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.02),
                  blurRadius: 2,
                  offset: const Offset(0, 1),
                ),
              ] : null,
            ),
            child: isMore
                ? Center(
                    child: Icon(
                      Icons.grid_view_rounded,
                      size: 32.sp,
                      color: isSelected ? Colors.white : iconColor,
                    ),
                  )
                : category.imageUrl != null && category.imageUrl!.isNotEmpty
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(16.r),
                    child: CachedNetworkImage(
                      imageUrl: category.imageUrl!,
                      fit: BoxFit.cover,
                      width: 64.w,
                      height: 64.w,
                      placeholder: (context, url) => Center(
                        child: SizedBox(
                          width: 20.w,
                          height: 20.w,
                          child: const CircularProgressIndicator(strokeWidth: 2),
                        ),
                      ),
                      errorWidget: (context, url, error) => Center(
                        child: Text(
                          category.icon,
                          style: TextStyle(
                            fontSize: 32.sp,
                            color: iconColor,
                          ),
                        ),
                      ),
                    ),
                  )
                : Center(
                    child: Text(
                      category.icon,
                      style: TextStyle(
                        fontSize: 32.sp,
                        color: iconColor,
                      ),
                    ),
                  ),
          ),
          SizedBox(height: 8.h),
          SizedBox(
            width: 72.w,
            child: Text(
              category.name,
              style: AppTextStyles.labelSmall().copyWith(
                fontWeight: FontWeight.w600,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.8),
              ),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
