import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../providers/home_providers.dart';

class HomeFilterSlider extends ConsumerWidget {
  const HomeFilterSlider({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    final bgColor = isDark ? theme.colorScheme.surface : Colors.grey.shade100;
    final thumbColor = isDark ? const Color(0xFF3F3F46) : Colors.white;

    final selectedIndex = ref.watch(vegFilterProvider);

    return Container(
      padding: EdgeInsets.all(4.w),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(100.r),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final tabWidth = constraints.maxWidth / 3;

          return SizedBox(
            height: 40.h,
            child: Stack(
              children: [
                // Animated Pill Thumb
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 300),
                  curve: Curves.easeOut,
                  left: selectedIndex * tabWidth,
                  top: 0,
                  bottom: 0,
                  width: tabWidth,
                  child: Container(
                    decoration: BoxDecoration(
                      color: thumbColor,
                      borderRadius: BorderRadius.circular(100.r),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.05),
                          blurRadius: 4,
                          offset: const Offset(0, 1),
                        ),
                      ],
                    ),
                  ),
                ),

                // Tab Buttons
                Row(
                  children: [
                    _buildTab(context, ref, 0, 'All', theme, selectedIndex),
                    _buildTab(context, ref, 1, 'Veg Only', theme, selectedIndex, isVeg: true),
                    _buildTab(context, ref, 2, 'Non-Veg', theme, selectedIndex, isNonVeg: true),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildTab(
    BuildContext context, 
    WidgetRef ref, 
    int index, 
    String text, 
    ThemeData theme, 
    int selectedIndex,
    {bool isVeg = false, bool isNonVeg = false}
  ) {
    final isSelected = selectedIndex == index;

    Color textColor = theme.colorScheme.onSurface;
    if (isVeg) {
      textColor = isSelected ? Colors.green.shade700 : Colors.green.shade600;
    } else if (isNonVeg) {
      textColor = isSelected ? Colors.red.shade600 : Colors.red.shade500;
    } else if (!isSelected) {
      textColor = theme.colorScheme.onSurface.withValues(alpha: 0.6);
    }

    return Expanded(
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          ref.read(vegFilterProvider.notifier).state = index;
        },
        child: Center(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isVeg || isNonVeg) ...[
                Container(
                  width: 12.w,
                  height: 12.w,
                  decoration: BoxDecoration(
                    border: Border.all(color: textColor),
                    borderRadius: BorderRadius.circular(2.r),
                  ),
                  child: Center(
                    child: Container(
                      width: 6.w,
                      height: 6.w,
                      decoration: BoxDecoration(
                        color: textColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                ),
                SizedBox(width: 6.w),
              ],
              Text(
                text,
                style: AppTextStyles.titleSmall().copyWith(
                  fontWeight: FontWeight.bold,
                  color: textColor,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
