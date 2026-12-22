import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/services/location_service.dart';
import '../../../profile/presentation/providers/profile_providers.dart';
import '../../../../features/auth/presentation/providers/auth_providers.dart';
import '../../../../core/router/app_router.dart';

/// Location Selection Screen - Choose delivery location
class LocationSelectionScreen extends ConsumerStatefulWidget {
  const LocationSelectionScreen({super.key});

  @override
  ConsumerState<LocationSelectionScreen> createState() => _LocationSelectionScreenState();
}

class _LocationSelectionScreenState extends ConsumerState<LocationSelectionScreen> {
  final _searchController = TextEditingController();
  List<LocationData> _searchResults = [];
  bool _isSearching = false;
  bool _isLoadingCurrent = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final authState = ref.read(authNotifierProvider);
      if (authState.isAuthenticated) {
        ref.read(addressesNotifierProvider.notifier).loadAddresses();
      }
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _getCurrentLocation() async {
    setState(() => _isLoadingCurrent = true);
    
    try {
      final locationService = ref.read(locationServiceProvider);
      final location = await locationService.getCurrentLocation();
      
      if (location != null && mounted) {
        ref.read(selectedLocationProvider.notifier).state = location;
        context.pop();
      }
    } catch (e) {
      if (mounted) {
        final theme = Theme.of(context);
        final errorMessage = e.toString().replaceAll('Exception: ', '');
        final isPermanent = errorMessage.contains('permanently') || errorMessage.contains('disabled');
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(errorMessage),
            backgroundColor: theme.colorScheme.error,
            action: isPermanent ? SnackBarAction(
              label: 'Settings',
              textColor: theme.colorScheme.onError,
              onPressed: () => Geolocator.openLocationSettings(),
            ) : null,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isLoadingCurrent = false);
      }
    }
  }

  Future<void> _searchPlaces(String query) async {
    if (query.isEmpty) {
      setState(() {
        _searchResults = [];
        _isSearching = false;
      });
      return;
    }

    setState(() => _isSearching = true);

    try {
      final locationService = ref.read(locationServiceProvider);
      final results = await locationService.searchPlaces(query);
      
      if (mounted) {
        setState(() {
          _searchResults = results;
          _isSearching = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isSearching = false);
      }
    }
  }

  void _selectLocation(LocationData location) {
    ref.read(selectedLocationProvider.notifier).state = location;
    context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final addressesState = ref.watch(addressesNotifierProvider);
    final savedAddresses = addressesState.addresses;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Select Location'),
      ),
      body: Column(
        children: [
          // Search Bar
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: AppTextField(
              controller: _searchController,
              hint: 'Search for area, street name...',
              prefixIcon: Icon(Icons.search, size: 20.w),
              onChanged: (value) => _searchPlaces(value),
            ),
          ),

          // Current Location Button
          InkWell(
            onTap: _isLoadingCurrent ? null : _getCurrentLocation,
            child: Container(
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(
                    color: theme.dividerColor,
                  ),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8.w),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primary.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: _isLoadingCurrent
                        ? SizedBox(
                            width: 20.w,
                            height: 20.w,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: theme.colorScheme.primary,
                            ),
                          )
                        : Icon(
                            Icons.my_location,
                            color: theme.colorScheme.primary,
                            size: 20.w,
                          ),
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Use current location',
                          style: AppTextStyles.labelLarge(
                            color: theme.colorScheme.primary,
                          ),
                        ),
                        Text(
                          'Using GPS',
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Icon(
                    Icons.chevron_right,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                  ),
                ],
              ),
            ),
          ),

          // Content
          Expanded(
            child: _isSearching
                ? const Center(child: CircularProgressIndicator())
                : _searchResults.isNotEmpty
                    ? _buildSearchResults()
                    : _buildSavedAddresses(savedAddresses, addressesState.isLoading),
          ),
        ],
      ),
    );
  }

  Widget _buildSearchResults() {
    final theme = Theme.of(context);

    return ListView.builder(
      padding: EdgeInsets.symmetric(vertical: 8.h),
      itemCount: _searchResults.length,
      itemBuilder: (context, index) {
        final location = _searchResults[index];
        return ListTile(
          leading: Icon(
            Icons.location_on_outlined,
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
          title: Text(location.address ?? 'Unknown'),
          subtitle: Text(
            '${location.city ?? ''}, ${location.state ?? ''}',
            style: AppTextStyles.bodySmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          onTap: () => _selectLocation(location),
          trailing: IconButton(
            icon: const Icon(Icons.bookmark_add_outlined),
            onPressed: () {
              context.pushNamed(
                RouteNames.addAddress,
                extra: location,
              );
            },
            tooltip: 'Save as address',
          ),
        );
      },
    );
  }

  Widget _buildSavedAddresses(List<Address> addresses, bool isLoading) {
    final theme = Theme.of(context);

    if (isLoading && addresses.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    return SingleChildScrollView(
      padding: EdgeInsets.all(16.w),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Add New Address
          InkWell(
            onTap: () {
              // Navigate to add address
              context.push('/addresses/add');
            },
            child: Container(
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                border: Border.all(
                  color: theme.colorScheme.primary,
                  style: BorderStyle.solid,
                ),
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.add,
                    color: theme.colorScheme.primary,
                  ),
                  SizedBox(width: 12.w),
                  Text(
                    'Add New Address',
                    style: AppTextStyles.labelLarge(
                      color: theme.colorScheme.primary,
                    ),
                  ),
                ],
              ),
            ),
          ),

          SizedBox(height: 24.h),

          // Saved Addresses
          Text(
            'SAVED ADDRESSES',
            style: AppTextStyles.labelSmall(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          SizedBox(height: 12.h),

          if (addresses.isEmpty)
            Center(
              child: Padding(
                padding: EdgeInsets.all(32.w),
                child: Text(
                  'No saved addresses',
                  style: AppTextStyles.bodyMedium(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ),
            )
          else
            ...addresses.map((address) => _buildAddressCard(address)),
        ],
      ),
    );
  }

  Widget _buildAddressCard(Address address) {
    final theme = Theme.of(context);
    final isHome = address.label.toLowerCase() == 'home';

    return Container(
      margin: EdgeInsets.only(bottom: 12.h),
      child: InkWell(
        onTap: () {
          final location = LocationData(
            latitude: address.latitude ?? 0.0,
            longitude: address.longitude ?? 0.0,
            address: address.address,
            city: address.city,
          );
          _selectLocation(location);
        },
        borderRadius: BorderRadius.circular(12.r),
        child: Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            border: Border.all(
              color: theme.dividerColor,
            ),
            borderRadius: BorderRadius.circular(12.r),
          ),
          child: Row(
            children: [
              Container(
                padding: EdgeInsets.all(8.w),
                decoration: BoxDecoration(
                  color: theme.colorScheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: Icon(
                  isHome ? Icons.home : Icons.work,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  size: 24.w,
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          address.label,
                          style: AppTextStyles.labelLarge(),
                        ),
                        if (address.isDefault) ...[
                          SizedBox(width: 8.w),
                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: 8.w,
                              vertical: 2.h,
                            ),
                            decoration: BoxDecoration(
                              color: theme.colorScheme.primary.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(4.r),
                            ),
                            child: Text(
                              'Default',
                              style: AppTextStyles.labelSmall(
                                color: theme.colorScheme.primary,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    SizedBox(height: 4.h),
                    Text(
                      address.address,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
