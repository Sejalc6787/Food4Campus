import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../theme/app_text_styles.dart';

/// Status Stepper Widget - Shows order progress
class StatusStepper extends StatelessWidget {
  final List<StatusStep> steps;
  final int currentStep;

  const StatusStepper({
    super.key,
    required this.steps,
    required this.currentStep,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      children: List.generate(steps.length, (index) {
        final step = steps[index];
        final isCompleted = index < currentStep;
        final isCurrent = index == currentStep;
        final isLast = index == steps.length - 1;

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Step indicator
            Column(
              children: [
                Container(
                  width: 32.w,
                  height: 32.w,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: isCompleted
                        ? Colors.green
                        : isCurrent
                        ? theme.colorScheme.primary
                        : theme.colorScheme.surfaceContainerHighest,
                    border: Border.all(
                      color: isCompleted
                          ? Colors.green
                          : isCurrent
                          ? theme.colorScheme.primary
                          : theme.dividerColor,
                      width: 2,
                    ),
                  ),
                  child: Icon(
                    isCompleted ? Icons.check : step.icon ?? Icons.circle,
                    size: 16.w,
                    color: isCompleted || isCurrent
                        ? Colors.white
                        : theme.colorScheme.onSurface.withValues(alpha: 0.4),
                  ),
                ),
                if (!isLast)
                  Container(
                    width: 2,
                    height: 40.h,
                    color: isCompleted ? Colors.green : theme.dividerColor,
                  ),
              ],
            ),
            SizedBox(width: 16.w),
            // Step content
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(bottom: isLast ? 0 : 24.h),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      step.title,
                      style: AppTextStyles.bodyMedium(
                        color: isCompleted || isCurrent
                            ? theme.colorScheme.onSurface
                            : theme.colorScheme.onSurface.withValues(
                                alpha: 0.5,
                              ),
                      ),
                    ),
                    if (step.subtitle != null)
                      Text(
                        step.subtitle!,
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.6,
                          ),
                        ),
                      ),
                    if (step.timestamp != null)
                      Text(
                        step.timestamp!,
                        style: AppTextStyles.labelSmall(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ],
        );
      }),
    );
  }
}

class StatusStep {
  final String title;
  final String? subtitle;
  final String? timestamp;
  final IconData? icon;

  const StatusStep({
    required this.title,
    this.subtitle,
    this.timestamp,
    this.icon,
  });
}

/// Price Display Widget
class PriceDisplay extends StatelessWidget {
  final double price;
  final double? originalPrice;
  final String currency;
  final TextStyle? priceStyle;
  final TextStyle? originalPriceStyle;
  final bool showCurrency;

  const PriceDisplay({
    super.key,
    required this.price,
    this.originalPrice,
    this.currency = '₹',
    this.priceStyle,
    this.originalPriceStyle,
    this.showCurrency = true,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final hasDiscount = originalPrice != null && originalPrice! > price;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          '${showCurrency ? currency : ''}${price.toStringAsFixed(0)}',
          style: priceStyle ?? AppTextStyles.titleMedium(),
        ),
        if (hasDiscount) ...[
          SizedBox(width: 8.w),
          Text(
            '$currency${originalPrice!.toStringAsFixed(0)}',
            style:
                originalPriceStyle ??
                AppTextStyles.bodySmall(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ).copyWith(decoration: TextDecoration.lineThrough),
          ),
        ],
      ],
    );
  }
}

/// Quantity Stepper Widget
class QuantityStepper extends StatelessWidget {
  final int quantity;
  final ValueChanged<int> onChanged;
  final int minQuantity;
  final int maxQuantity;
  final double? size;
  final Color? backgroundColor;

  const QuantityStepper({
    super.key,
    required this.quantity,
    required this.onChanged,
    this.minQuantity = 0,
    this.maxQuantity = 99,
    this.size,
    this.backgroundColor,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final buttonSize = size ?? 32.w;

    return Container(
      decoration: BoxDecoration(
        color: backgroundColor ?? theme.colorScheme.primary,
        borderRadius: BorderRadius.circular(8.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            onTap: quantity > minQuantity
                ? () => onChanged(quantity - 1)
                : null,
            borderRadius: BorderRadius.horizontal(left: Radius.circular(8.r)),
            child: SizedBox(
              width: buttonSize,
              height: buttonSize,
              child: Icon(
                Icons.remove,
                color: quantity > minQuantity
                    ? Colors.white
                    : Colors.white.withValues(alpha: 0.5),
                size: 18.w,
              ),
            ),
          ),
          SizedBox(
            width: buttonSize,
            child: Text(
              '$quantity',
              style: AppTextStyles.labelLarge(color: Colors.white),
              textAlign: TextAlign.center,
            ),
          ),
          InkWell(
            onTap: quantity < maxQuantity
                ? () => onChanged(quantity + 1)
                : null,
            borderRadius: BorderRadius.horizontal(right: Radius.circular(8.r)),
            child: SizedBox(
              width: buttonSize,
              height: buttonSize,
              child: Icon(
                Icons.add,
                color: quantity < maxQuantity
                    ? Colors.white
                    : Colors.white.withValues(alpha: 0.5),
                size: 18.w,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Rating Stars Widget
class RatingStars extends StatelessWidget {
  final double rating;
  final int maxStars;
  final double starSize;
  final Color? activeColor;
  final Color? inactiveColor;
  final bool showValue;
  final bool interactive;
  final ValueChanged<double>? onRatingChanged;

  const RatingStars({
    super.key,
    required this.rating,
    this.maxStars = 5,
    this.starSize = 20,
    this.activeColor,
    this.inactiveColor,
    this.showValue = false,
    this.interactive = false,
    this.onRatingChanged,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final active = activeColor ?? Colors.amber;
    final inactive = inactiveColor ?? Colors.grey.shade300;

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        ...List.generate(maxStars, (index) {
          final starValue = index + 1;
          final filled = rating >= starValue;
          final halfFilled = rating > index && rating < starValue;

          return GestureDetector(
            onTap: interactive && onRatingChanged != null
                ? () => onRatingChanged!(starValue.toDouble())
                : null,
            child: Icon(
              halfFilled
                  ? Icons.star_half
                  : filled
                  ? Icons.star
                  : Icons.star_border,
              size: starSize.w,
              color: filled || halfFilled ? active : inactive,
            ),
          );
        }),
        if (showValue) ...[
          SizedBox(width: 4.w),
          Text(
            rating.toStringAsFixed(1),
            style: AppTextStyles.labelMedium(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
            ),
          ),
        ],
      ],
    );
  }
}

/// App Search Bar Widget
class AppSearchBar extends StatelessWidget {
  final TextEditingController? controller;
  final String hintText;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final VoidCallback? onTap;
  final bool autofocus;
  final bool readOnly;
  final Widget? leading;
  final Widget? trailing;
  final FocusNode? focusNode;

  const AppSearchBar({
    super.key,
    this.controller,
    this.hintText = 'Search...',
    this.onChanged,
    this.onSubmitted,
    this.onTap,
    this.autofocus = false,
    this.readOnly = false,
    this.leading,
    this.trailing,
    this.focusNode,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: TextField(
        controller: controller,
        focusNode: focusNode,
        autofocus: autofocus,
        readOnly: readOnly,
        onTap: onTap,
        onChanged: onChanged,
        onSubmitted: onSubmitted,
        decoration: InputDecoration(
          hintText: hintText,
          hintStyle: AppTextStyles.bodyMedium(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
          ),
          prefixIcon:
              leading ??
              Icon(
                Icons.search,
                color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
              ),
          suffixIcon: trailing,
          border: InputBorder.none,
          isDense: true,
          contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 9.h),
        ),
      ),
    );
  }
}

/// Badge Widget
class AppBadge extends StatelessWidget {
  final String? label;
  final int? count;
  final Color? color;
  final Color? textColor;
  final double? size;

  const AppBadge({
    super.key,
    this.label,
    this.count,
    this.color,
    this.textColor,
    this.size,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bgColor = color ?? theme.colorScheme.error;
    final txtColor = textColor ?? Colors.white;
    final text =
        label ?? (count != null ? (count! > 99 ? '99+' : '$count') : '');

    if (text.isEmpty && count == null) {
      // Dot badge
      return Container(
        width: (size ?? 8).w,
        height: (size ?? 8).w,
        decoration: BoxDecoration(color: bgColor, shape: BoxShape.circle),
      );
    }

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(10.r),
      ),
      child: Text(text, style: AppTextStyles.labelSmall(color: txtColor)),
    );
  }
}

/// Veg/Non-Veg Indicator
class VegIndicator extends StatelessWidget {
  final bool isVeg;
  final double size;

  const VegIndicator({super.key, required this.isVeg, this.size = 16});

  @override
  Widget build(BuildContext context) {
    final color = isVeg ? Colors.green : Colors.red;

    return Container(
      width: size.w,
      height: size.w,
      decoration: BoxDecoration(
        border: Border.all(color: color, width: 1.5),
        borderRadius: BorderRadius.circular(2.r),
      ),
      child: Center(
        child: Container(
          width: (size / 2).w,
          height: (size / 2).w,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
      ),
    );
  }
}

/// Discount Banner Widget
class DiscountBanner extends StatelessWidget {
  final String text;
  final Color? backgroundColor;
  final Color? textColor;

  const DiscountBanner({
    super.key,
    required this.text,
    this.backgroundColor,
    this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8.w, vertical: 4.h),
      decoration: BoxDecoration(
        color: backgroundColor ?? Colors.blue,
        borderRadius: BorderRadius.circular(4.r),
      ),
      child: Text(
        text,
        style: AppTextStyles.labelSmall(color: textColor ?? Colors.white),
      ),
    );
  }
}

/// Time Display Widget
class TimeDisplay extends StatelessWidget {
  final int minutes;
  final bool showIcon;

  const TimeDisplay({super.key, required this.minutes, this.showIcon = true});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showIcon) ...[
          Icon(
            Icons.access_time,
            size: 14.w,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
          SizedBox(width: 4.w),
        ],
        Text(
          '$minutes min',
          style: AppTextStyles.bodySmall(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
        ),
      ],
    );
  }
}

/// Distance Display Widget
class DistanceDisplay extends StatelessWidget {
  final double kilometers;
  final bool showIcon;

  const DistanceDisplay({
    super.key,
    required this.kilometers,
    this.showIcon = true,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final display = kilometers < 1
        ? '${(kilometers * 1000).toStringAsFixed(0)} m'
        : '${kilometers.toStringAsFixed(1)} km';

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showIcon) ...[
          Icon(
            Icons.location_on_outlined,
            size: 14.w,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
          SizedBox(width: 4.w),
        ],
        Text(
          display,
          style: AppTextStyles.bodySmall(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
        ),
      ],
    );
  }
}
