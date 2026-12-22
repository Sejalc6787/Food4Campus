import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/services/location_service.dart';
import '../../../profile/presentation/providers/profile_providers.dart';
import '../../../profile/data/repositories/profile_repository.dart';

/// Add/Edit Address Screen with map and form
class AddEditAddressScreen extends ConsumerStatefulWidget {
  final String? addressId;
  final LocationData? initialLocation;

  const AddEditAddressScreen({
    super.key,
    this.addressId,
    this.initialLocation,
  });

  @override
  ConsumerState<AddEditAddressScreen> createState() => _AddEditAddressScreenState();
}

class _AddEditAddressScreenState extends ConsumerState<AddEditAddressScreen> {
  final _formKey = GlobalKey<FormState>();
  final _addressLine1Controller = TextEditingController();
  final _addressLine2Controller = TextEditingController();
  final _landmarkController = TextEditingController();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _pincodeController = TextEditingController();
  
  String _addressType = 'home';
  bool _isDefault = false;
  bool _isLoading = false;
  bool _isSaving = false;

  double _latitude = 28.6139;
  double _longitude = 77.2090;

  bool get _isEditing => widget.addressId != null;

  @override
  void initState() {
    super.initState();
    if (_isEditing) {
      _loadAddress();
    } else if (widget.initialLocation != null) {
      _setInitialLocation(widget.initialLocation!);
    } else {
      _getCurrentLocation();
    }
  }

  void _setInitialLocation(LocationData location) {
    setState(() {
      _latitude = location.latitude;
      _longitude = location.longitude;
      if (location.address != null) {
        _addressLine1Controller.text = location.address!;
      }
      if (location.city != null && location.city!.isNotEmpty) {
        _cityController.text = location.city!;
      }
      if (location.state != null && location.state!.isNotEmpty) {
        _stateController.text = location.state!;
      }
      if (location.postalCode != null && location.postalCode!.isNotEmpty) {
        _pincodeController.text = location.postalCode!;
      }
    });
  }

  @override
  @override
  void dispose() {
    _addressLine1Controller.dispose();
    _addressLine2Controller.dispose();
    _landmarkController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _pincodeController.dispose();
    super.dispose();
  }

  Future<void> _loadAddress() async {
    setState(() => _isLoading = true);
    
    try {
      // Find the address from the addresses provider
      final addressesState = ref.read(addressesNotifierProvider);
      final address = addressesState.addresses.firstWhere(
        (a) => a.id == widget.addressId,
        orElse: () => throw Exception('Address not found'),
      );
      
      if (mounted) {
        _addressLine1Controller.text = address.address;
        _addressLine2Controller.text = '';
        _landmarkController.text = address.landmark ?? '';
        _nameController.text = address.label;
        _phoneController.text = '';
        _cityController.text = address.city;
        _stateController.text = address.state;
        _pincodeController.text = address.pincode;
        _latitude = address.latitude ?? _latitude;
        _longitude = address.longitude ?? _longitude;
        _addressType = address.label.toLowerCase();
        if (_addressType != 'home' && _addressType != 'work') {
          _addressType = 'other';
        }
        _isDefault = address.isDefault;
        
        setState(() => _isLoading = false);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to load address: $e')),
        );
      }
    }
  }

  Future<void> _getCurrentLocation() async {
    try {
      final locationService = ref.read(locationServiceProvider);
      final location = await locationService.getCurrentLocation();
      
      if (location != null && mounted) {
        setState(() {
          _latitude = location.latitude;
          _longitude = location.longitude;
          if (location.address != null) {
            _addressLine1Controller.text = location.address!;
          }
          if (location.city != null && location.city!.isNotEmpty) {
            _cityController.text = location.city!;
          }
          if (location.state != null && location.state!.isNotEmpty) {
            _stateController.text = location.state!;
          }
          if (location.postalCode != null && location.postalCode!.isNotEmpty) {
            _pincodeController.text = location.postalCode!;
          }
        });
      }
    } catch (e) {
      // Ignore location errors
    }
  }

  Future<void> _saveAddress() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      final addressStr = [
        _addressLine1Controller.text.trim(),
        if (_addressLine2Controller.text.trim().isNotEmpty)
          _addressLine2Controller.text.trim(),
      ].join(', ');

      final city = _cityController.text.trim().isNotEmpty ? _cityController.text.trim() : 'Unknown';
      final stateStr = _stateController.text.trim().isNotEmpty ? _stateController.text.trim() : 'Unknown';
      final pincode = _pincodeController.text.trim().isNotEmpty ? _pincodeController.text.trim() : '000000';

      if (_isEditing) {
        final repository = ref.read(profileRepositoryProvider);
        await repository.updateAddress(widget.addressId!, {
          'label': _addressType == 'home' ? 'Home' : _addressType == 'work' ? 'Work' : 'Other',
          'addressLine1': addressStr,
          'city': city,
          'state': stateStr,
          'postalCode': pincode,
          'landmark': _landmarkController.text.trim().isNotEmpty ? _landmarkController.text.trim() : null,
          'isDefault': _isDefault,
          'latitude': _latitude,
          'longitude': _longitude,
        });
      } else {
        await ref.read(addressesNotifierProvider.notifier).addAddress(
          label: _addressType == 'home' ? 'Home' : _addressType == 'work' ? 'Work' : 'Other',
          address: addressStr,
          city: city,
          stateStr: stateStr,
          pincode: pincode,
          landmark: _landmarkController.text.trim().isNotEmpty ? _landmarkController.text.trim() : null,
          latitude: _latitude,
          longitude: _longitude,
        );
      }

      // Reload addresses
      ref.read(addressesNotifierProvider.notifier).loadAddresses();

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_isEditing ? 'Address updated' : 'Address added'),
          ),
        );
        context.pop();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to save address: $e')),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(
          title: Text(_isEditing ? 'Edit Address' : 'Add Address'),
        ),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(_isEditing ? 'Edit Address' : 'Add Address'),
        actions: [
          if (_isEditing)
            IconButton(
              icon: const Icon(Icons.delete_outline),
              onPressed: _confirmDelete,
            ),
        ],
      ),
      body: Column(
        children: [
          // Map Section
          Container(
            height: 200.h,
            width: double.infinity,
            color: Colors.grey.shade200,
            child: Stack(
              children: [
                // Placeholder for map
                Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.map,
                        size: 48.w,
                        color: Colors.grey.shade400,
                      ),
                      SizedBox(height: 8.h),
                      Text(
                        _cityController.text.isNotEmpty
                            ? _cityController.text
                            : (_addressLine1Controller.text.isNotEmpty
                                ? _addressLine1Controller.text
                                : 'Selected Location'),
                        style: AppTextStyles.bodyMedium(
                          color: Colors.grey.shade800,
                        ).copyWith(fontWeight: FontWeight.w600),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      Text(
                        _stateController.text.isNotEmpty
                            ? '${_stateController.text}${_pincodeController.text.isNotEmpty ? " - ${_pincodeController.text}" : ""}'
                            : 'Pin placed on map',
                        style: AppTextStyles.bodySmall(
                          color: Colors.grey.shade500,
                        ),
                      ),
                    ],
                  ),
                ),
                // Pin
                Center(
                  child: Icon(
                    Icons.location_pin,
                    size: 40.w,
                    color: theme.colorScheme.primary,
                  ),
                ),
                // Change Location Button
                Positioned(
                  bottom: 16.h,
                  right: 16.w,
                  child: FloatingActionButton.small(
                    onPressed: _getCurrentLocation,
                    child: const Icon(Icons.my_location),
                  ),
                ),
              ],
            ),
          ),

          // Form Section
          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(16.w),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Address Line 1
                    AppTextField(
                      label: 'Address Line 1 *',
                      hint: 'House/Flat/Block No., Building Name',
                      controller: _addressLine1Controller,
                      validator: (value) {
                        if (value == null || value.trim().isEmpty) {
                          return 'Please enter address';
                        }
                        return null;
                      },
                    ),

                    SizedBox(height: 16.h),

                    // Address Line 2
                    AppTextField(
                      label: 'Address Line 2',
                      hint: 'Street, Area, Locality',
                      controller: _addressLine2Controller,
                    ),

                    SizedBox(height: 16.h),

                    // Landmark
                    AppTextField(
                      label: 'Landmark (Optional)',
                      hint: 'Near famous place, shop, etc.',
                      controller: _landmarkController,
                    ),

                    SizedBox(height: 16.h),

                    // City, State, Pincode — auto-filled from GPS, user-editable
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: AppTextField(
                            label: 'City *',
                            hint: 'City',
                            controller: _cityController,
                            validator: (value) {
                              if (value == null || value.trim().isEmpty) {
                                return 'Required';
                              }
                              return null;
                            },
                          ),
                        ),
                        SizedBox(width: 12.w),
                        Expanded(
                          flex: 2,
                          child: AppTextField(
                            label: 'State *',
                            hint: 'State',
                            controller: _stateController,
                            validator: (value) {
                              if (value == null || value.trim().isEmpty) {
                                return 'Required';
                              }
                              return null;
                            },
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 16.h),
                    AppTextField(
                      label: 'Pincode *',
                      hint: 'Postal Code',
                      controller: _pincodeController,
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value == null || value.trim().isEmpty) {
                          return 'Required';
                        }
                        return null;
                      },
                    ),

                    SizedBox(height: 24.h),

                    // Address Type
                    Text(
                      'Save As',
                      style: AppTextStyles.labelMedium(
                        color: theme.colorScheme.onSurface,
                      ),
                    ),
                    SizedBox(height: 8.h),
                    Row(
                      children: [
                        _buildAddressTypeChip('home', Icons.home, 'Home'),
                        SizedBox(width: 12.w),
                        _buildAddressTypeChip('work', Icons.work, 'Work'),
                        SizedBox(width: 12.w),
                        _buildAddressTypeChip('other', Icons.location_on, 'Other'),
                      ],
                    ),

                    SizedBox(height: 24.h),

                    // Receiver Details
                    Text(
                      'Receiver Details',
                      style: AppTextStyles.labelLarge(),
                    ),
                    SizedBox(height: 12.h),

                    AppTextField(
                      label: 'Receiver Name *',
                      hint: 'Enter name',
                      controller: _nameController,
                      prefixIcon: Icon(Icons.person_outline, size: 20.w),
                      validator: (value) {
                        if (value == null || value.trim().isEmpty) {
                          return 'Please enter name';
                        }
                        return null;
                      },
                    ),

                    SizedBox(height: 16.h),

                    AppTextField(
                      label: 'Phone Number *',
                      hint: 'Enter phone number',
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      prefixIcon: Icon(Icons.phone_outlined, size: 20.w),
                      validator: (value) {
                        if (value == null || value.trim().isEmpty) {
                          return 'Please enter phone number';
                        }
                        if (value.length < 10) {
                          return 'Please enter valid phone number';
                        }
                        return null;
                      },
                    ),

                    SizedBox(height: 16.h),

                    // Default Address Toggle
                    SwitchListTile(
                      title: Text(
                        'Set as default address',
                        style: AppTextStyles.bodyMedium(),
                      ),
                      value: _isDefault,
                      onChanged: (value) {
                        setState(() => _isDefault = value);
                      },
                      contentPadding: EdgeInsets.zero,
                    ),

                    SizedBox(height: 24.h),
                  ],
                ),
              ),
            ),
          ),

          // Save Button
          Container(
            padding: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 8,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: SafeArea(
              child: AppButton(
                text: _isEditing ? 'Update Address' : 'Save Address',
                onPressed: _saveAddress,
                isLoading: _isSaving,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAddressTypeChip(String type, IconData icon, String label) {
    final theme = Theme.of(context);
    final isSelected = _addressType == type;

    return GestureDetector(
      onTap: () => setState(() => _addressType = type),
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
        decoration: BoxDecoration(
          color: isSelected 
              ? theme.colorScheme.primary.withValues(alpha: 0.1) 
              : Colors.transparent,
          border: Border.all(
            color: isSelected 
                ? theme.colorScheme.primary 
                : theme.dividerColor,
          ),
          borderRadius: BorderRadius.circular(20.r),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 18.w,
              color: isSelected 
                  ? theme.colorScheme.primary 
                  : theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
            SizedBox(width: 6.w),
            Text(
              label,
              style: AppTextStyles.labelMedium(
                color: isSelected 
                    ? theme.colorScheme.primary 
                    : theme.colorScheme.onSurface.withValues(alpha: 0.6),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _confirmDelete() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete Address'),
        content: const Text('Are you sure you want to delete this address?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () async {
              Navigator.pop(context);
              if (widget.addressId != null) {
                final success = await ref.read(addressesNotifierProvider.notifier)
                    .deleteAddress(widget.addressId!);
                if (context.mounted) {
                  if (success) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Address deleted')),
                    );
                  }
                  context.pop();
                }
              }
            },
            style: TextButton.styleFrom(
              foregroundColor: Theme.of(context).colorScheme.error,
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
  }
}
