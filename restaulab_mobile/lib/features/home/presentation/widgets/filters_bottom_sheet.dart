import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';

/// Filter options for restaurant search
class FilterOptions {
  String? sortBy;
  List<String> cuisines;
  bool vegOnly;
  RangeValues priceRange;
  double minRating;
  bool hasOffers;

  FilterOptions({
    this.sortBy,
    this.cuisines = const [],
    this.vegOnly = false,
    this.priceRange = const RangeValues(0, 1000),
    this.minRating = 0,
    this.hasOffers = false,
  });

  FilterOptions copyWith({
    String? sortBy,
    List<String>? cuisines,
    bool? vegOnly,
    RangeValues? priceRange,
    double? minRating,
    bool? hasOffers,
  }) {
    return FilterOptions(
      sortBy: sortBy ?? this.sortBy,
      cuisines: cuisines ?? this.cuisines,
      vegOnly: vegOnly ?? this.vegOnly,
      priceRange: priceRange ?? this.priceRange,
      minRating: minRating ?? this.minRating,
      hasOffers: hasOffers ?? this.hasOffers,
    );
  }

  bool get hasActiveFilters =>
      sortBy != null ||
      cuisines.isNotEmpty ||
      vegOnly ||
      priceRange != const RangeValues(0, 1000) ||
      minRating > 0 ||
      hasOffers;

  void clear() {
    sortBy = null;
    cuisines = [];
    vegOnly = false;
    priceRange = const RangeValues(0, 1000);
    minRating = 0;
    hasOffers = false;
  }
}

/// Filters Bottom Sheet for restaurant search
class FiltersBottomSheet extends StatefulWidget {
  final FilterOptions initialFilters;
  final Function(FilterOptions) onApply;

  const FiltersBottomSheet({
    super.key,
    required this.initialFilters,
    required this.onApply,
  });

  static Future<void> show(
    BuildContext context, {
    required FilterOptions initialFilters,
    required Function(FilterOptions) onApply,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => FiltersBottomSheet(
        initialFilters: initialFilters,
        onApply: onApply,
      ),
    );
  }

  @override
  State<FiltersBottomSheet> createState() => _FiltersBottomSheetState();
}

class _FiltersBottomSheetState extends State<FiltersBottomSheet> {
  late FilterOptions _filters;

  final List<String> _sortOptions = [
    'Relevance',
    'Rating',
    'Distance',
    'Cost: Low to High',
    'Cost: High to Low',
    'Delivery Time',
  ];

  final List<String> _cuisineOptions = [
    'North Indian',
    'South Indian',
    'Chinese',
    'Italian',
    'Mexican',
    'Thai',
    'Japanese',
    'Continental',
    'Fast Food',
    'Desserts',
    'Beverages',
    'Healthy',
  ];

  @override
  void initState() {
    super.initState();
    _filters = widget.initialFilters.copyWith(
      cuisines: List.from(widget.initialFilters.cuisines),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20.r)),
      ),
      child: Column(
        children: [
          // Handle
          Container(
            margin: EdgeInsets.only(top: 12.h),
            width: 40.w,
            height: 4.h,
            decoration: BoxDecoration(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(2.r),
            ),
          ),

          // Header
          Padding(
            padding: EdgeInsets.all(16.w),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Filters',
                  style: AppTextStyles.headlineSmall(),
                ),
                TextButton(
                  onPressed: () {
                    setState(() => _filters.clear());
                  },
                  child: Text(
                    'Clear All',
                    style: AppTextStyles.labelLarge(
                      color: theme.colorScheme.error,
                    ),
                  ),
                ),
              ],
            ),
          ),

          Divider(height: 1),

          // Content
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(16.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Sort By
                  _buildSectionTitle('Sort By'),
                  SizedBox(height: 12.h),
                  Wrap(
                    spacing: 8.w,
                    runSpacing: 8.h,
                    children: _sortOptions.map((option) {
                      final isSelected = _filters.sortBy == option;
                      return ChoiceChip(
                        label: Text(option),
                        selected: isSelected,
                        onSelected: (selected) {
                          setState(() {
                            _filters.sortBy = selected ? option : null;
                          });
                        },
                      );
                    }).toList(),
                  ),

                  SizedBox(height: 24.h),

                  // Cuisines
                  _buildSectionTitle('Cuisines'),
                  SizedBox(height: 12.h),
                  Wrap(
                    spacing: 8.w,
                    runSpacing: 8.h,
                    children: _cuisineOptions.map((cuisine) {
                      final isSelected = _filters.cuisines.contains(cuisine);
                      return FilterChip(
                        label: Text(cuisine),
                        selected: isSelected,
                        onSelected: (selected) {
                          setState(() {
                            if (selected) {
                              _filters.cuisines.add(cuisine);
                            } else {
                              _filters.cuisines.remove(cuisine);
                            }
                          });
                        },
                      );
                    }).toList(),
                  ),

                  SizedBox(height: 24.h),

                  // Veg Only Toggle
                  _buildSwitchTile(
                    title: 'Veg Only',
                    subtitle: 'Show only vegetarian restaurants',
                    icon: Icons.eco,
                    iconColor: Colors.green,
                    value: _filters.vegOnly,
                    onChanged: (value) {
                      setState(() => _filters.vegOnly = value);
                    },
                  ),

                  SizedBox(height: 24.h),

                  // Rating
                  _buildSectionTitle('Minimum Rating'),
                  SizedBox(height: 12.h),
                  Row(
                    children: [0.0, 3.0, 3.5, 4.0, 4.5].map((rating) {
                      final isSelected = _filters.minRating == rating;
                      return Padding(
                        padding: EdgeInsets.only(right: 8.w),
                        child: ChoiceChip(
                          avatar: rating > 0
                              ? Icon(
                                  Icons.star,
                                  size: 16.w,
                                  color: isSelected ? Colors.white : Colors.amber,
                                )
                              : null,
                          label: Text(rating == 0 ? 'Any' : rating.toString()),
                          selected: isSelected,
                          onSelected: (selected) {
                            setState(() {
                              _filters.minRating = selected ? rating : 0;
                            });
                          },
                        ),
                      );
                    }).toList(),
                  ),

                  SizedBox(height: 24.h),

                  // Price Range
                  _buildSectionTitle(
                    'Price Range: ₹${_filters.priceRange.start.toInt()} - ₹${_filters.priceRange.end.toInt()}',
                  ),
                  SizedBox(height: 12.h),
                  RangeSlider(
                    values: _filters.priceRange,
                    min: 0,
                    max: 1000,
                    divisions: 20,
                    labels: RangeLabels(
                      '₹${_filters.priceRange.start.toInt()}',
                      '₹${_filters.priceRange.end.toInt()}',
                    ),
                    onChanged: (values) {
                      setState(() => _filters.priceRange = values);
                    },
                  ),

                  SizedBox(height: 24.h),

                  // Offers
                  _buildSwitchTile(
                    title: 'Offers',
                    subtitle: 'Show restaurants with active offers',
                    icon: Icons.local_offer,
                    iconColor: theme.colorScheme.primary,
                    value: _filters.hasOffers,
                    onChanged: (value) {
                      setState(() => _filters.hasOffers = value);
                    },
                  ),

                  SizedBox(height: 24.h),
                ],
              ),
            ),
          ),

          // Bottom Actions
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.1),
                  blurRadius: 8,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: SafeArea(
              child: Row(
                children: [
                  Expanded(
                    child: AppButton(
                      text: 'Cancel',
                      isOutlined: true,
                      onPressed: () => Navigator.pop(context),
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: AppButton(
                      text: 'Apply Filters',
                      onPressed: () {
                        widget.onApply(_filters);
                        Navigator.pop(context);
                      },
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

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: AppTextStyles.labelLarge(),
    );
  }

  Widget _buildSwitchTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color iconColor,
    required bool value,
    required ValueChanged<bool> onChanged,
  }) {
    final theme = Theme.of(context);

    return Container(
      padding: EdgeInsets.all(12.w),
      decoration: BoxDecoration(
        border: Border.all(color: theme.dividerColor),
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8.w),
            decoration: BoxDecoration(
              color: iconColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8.r),
            ),
            child: Icon(icon, color: iconColor, size: 24.w),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTextStyles.labelLarge()),
                Text(
                  subtitle,
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
          Switch(
            value: value,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}
