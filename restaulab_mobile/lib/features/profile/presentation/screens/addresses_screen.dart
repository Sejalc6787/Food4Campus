import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/theme/app_spacing.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/services/location_service.dart';
import '../providers/profile_providers.dart';

/// Addresses Screen
class AddressesScreen extends ConsumerStatefulWidget {
  const AddressesScreen({super.key});

  @override
  ConsumerState<AddressesScreen> createState() => _AddressesScreenState();
}

class _AddressesScreenState extends ConsumerState<AddressesScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(addressesNotifierProvider.notifier).loadAddresses();
    });
  }

  void _deleteAddress(String id) async {
    final success = await ref.read(addressesNotifierProvider.notifier).deleteAddress(id);
    if (mounted && success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Address deleted')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final addrState = ref.watch(addressesNotifierProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Manage Addresses'),
        backgroundColor: isDark ? const Color(0xFF221910).withValues(alpha: 0.8) : const Color(0xFFF8F7F6).withValues(alpha: 0.8),
        surfaceTintColor: Colors.transparent,
      ),
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.all(16.w),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Map Preview
                      GestureDetector(
                        onTap: () async {
                          final selectedLocation = ref.read(selectedLocationProvider);
                          if (selectedLocation != null) {
                             // Use detected location natively
                             _showAddressForm(context, address: Address(
                               id: '',
                               label: 'Current',
                               address: selectedLocation.address ?? '',
                               city: selectedLocation.city ?? '',
                               state: selectedLocation.state ?? '',
                               pincode: selectedLocation.postalCode ?? '',
                               isDefault: true,
                               latitude: selectedLocation.latitude,
                               longitude: selectedLocation.longitude,
                             ));
                          } else {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('No location detected right now')),
                            );
                          }
                        },
                        child: Container(
                          height: 190.h,
                          width: double.infinity,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(16.r),
                            border: Border.all(color: theme.colorScheme.primary.withValues(alpha: 0.1)),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.02),
                                blurRadius: 4,
                              ),
                            ],
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: Stack(
                            children: [
                              Positioned.fill(
                                child: Opacity(
                                  opacity: 0.8,
                                  child: Image.network(
                                    'https://lh3.googleusercontent.com/aida-public/AB6AXuATUeKOB7KsxPBnqTUhUDKfxkulOC5i2OaZfafzYpcYNHkJgzJncv2oZn40qEqUfsLdw7fnoRdVjC-CPdOJSS0ElcYioGANpf01At_a8VZ1-NsbrhmywjhFfJ7vCyRdpZuSuca5m6osc8VP2tisjO6mVBX4582qToxBZgJ2AOAcDX7p7rD7cBRF_uQYyCqWufFJM9a5BlTW7qKtzZDPk8YqkYFnjPCFmyxWLXiV7QYpT7DUcy0ywDL4kd8GEwwWNgsC_HQjjWpRBtg-',
                                    fit: BoxFit.cover,
                                  ),
                                ),
                              ),
                              Positioned.fill(
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      begin: Alignment.bottomCenter,
                                      end: Alignment.topCenter,
                                      colors: [
                                        (isDark ? const Color(0xFF221910) : const Color(0xFFF8F7F6)).withValues(alpha: 0.6),
                                        Colors.transparent,
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                              Positioned(
                                bottom: 16.h,
                                left: 16.w,
                                right: 16.w,
                                child: Consumer(
                                  builder: (context, ref, child) {
                                    final curLoc = ref.watch(selectedLocationProvider);
                                    return Container(
                                      padding: EdgeInsets.all(12.w),
                                      decoration: BoxDecoration(
                                        color: (isDark ? const Color(0xFF221910) : Colors.white).withValues(alpha: 0.9),
                                        borderRadius: BorderRadius.circular(12.r),
                                        border: Border.all(color: theme.colorScheme.primary.withValues(alpha: 0.2)),
                                      ),
                                      child: Row(
                                        children: [
                                          Container(
                                            padding: EdgeInsets.all(8.w),
                                            decoration: BoxDecoration(
                                              color: theme.colorScheme.primary.withValues(alpha: 0.2),
                                              shape: BoxShape.circle,
                                            ),
                                            child: Icon(Icons.my_location, color: theme.colorScheme.primary, size: 20.w),
                                          ),
                                          SizedBox(width: 12.w),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  'USE CURRENT LOCATION',
                                                  style: AppTextStyles.labelSmall(color: theme.colorScheme.primary).copyWith(
                                                    fontWeight: FontWeight.w600,
                                                    letterSpacing: 1,
                                                  ),
                                                ),
                                                Text(
                                                  curLoc?.address ?? 'Detecting...',
                                                  style: AppTextStyles.bodyMedium().copyWith(fontWeight: FontWeight.w500),
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                    );
                                  }
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      
                      SizedBox(height: 24.h),
                      
                      // Title
                      Text('Saved Places', style: AppTextStyles.titleMedium().copyWith(fontWeight: FontWeight.bold)),
                      SizedBox(height: 4.h),
                      Text(
                        'Manage your frequent delivery locations',
                        style: AppTextStyles.bodySmall(
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                        ),
                      ),
                      
                      SizedBox(height: 16.h),
                    ],
                  ),
                ),
              ),

              if (addrState.isLoading)
                const SliverFillRemaining(
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (addrState.addresses.isEmpty)
                SliverFillRemaining(
                  child: Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.location_off_outlined,
                          size: 80.w,
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
                        ),
                        SizedBox(height: 16.h),
                        Text('No saved addresses', style: AppTextStyles.titleLarge()),
                        SizedBox(height: 8.h),
                        Text(
                          'Add an address for faster checkout',
                          style: AppTextStyles.bodyMedium(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: EdgeInsets.symmetric(horizontal: 16.w).copyWith(bottom: 100.h),
                  sliver: SliverList(
                    delegate: SliverChildBuilderDelegate(
                      (context, index) {
                        final address = addrState.addresses[index];
                        return Padding(
                          padding: EdgeInsets.only(bottom: 12.h),
                          child: _AddressCard(
                            address: address,
                            onEdit: () {
                              _showAddressForm(context, address: address);
                            },
                            onDelete: () => _deleteAddress(address.id),
                            onSetDefault: () {
                              ref.read(addressesNotifierProvider.notifier).setDefault(address.id);
                            },
                          ),
                        );
                      },
                      childCount: addrState.addresses.length,
                    ),
                  ),
                ),
            ],
          ),
          
          // Add New CTA Floating Feel
          Positioned(
            left: 16.w,
            right: 16.w,
            bottom: 24.h,
            child: ElevatedButton(
              onPressed: () => _showAddressForm(context),
              style: ElevatedButton.styleFrom(
                backgroundColor: theme.colorScheme.primary,
                foregroundColor: Colors.white,
                padding: EdgeInsets.symmetric(vertical: 16.h),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16.r),
                ),
                elevation: 8,
                shadowColor: theme.colorScheme.primary.withValues(alpha: 0.5),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.add_location_alt, size: 24.w),
                  SizedBox(width: 8.w),
                  Text(
                    'Add New Address',
                    style: AppTextStyles.titleSmall(color: Colors.white).copyWith(fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showAddressForm(BuildContext context, {Address? address}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => AddressFormSheet(
        address: address,
        onSave: (newAddress) async {
          if (address == null || address.id.isEmpty) {
            // Add new address (including from current location card)
            await ref.read(addressesNotifierProvider.notifier).addAddress(
              label: newAddress.label,
              address: newAddress.address,
              city: newAddress.city,
              stateStr: newAddress.state,
              pincode: newAddress.pincode,
              landmark: newAddress.landmark,
              latitude: newAddress.latitude,
              longitude: newAddress.longitude,
            );
          } else {
            // Reload addresses (update via API not implemented yet - just reload)
            await ref.read(addressesNotifierProvider.notifier).loadAddresses();
          }
          if (context.mounted) {
            Navigator.pop(context);
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(address != null ? 'Address updated' : 'Address added')),
            );
          }
        },
      ),
    );
  }
}

class _AddressCard extends StatelessWidget {
  final Address address;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onSetDefault;

  const _AddressCard({
    required this.address,
    required this.onEdit,
    required this.onDelete,
    this.onSetDefault,
  });

  IconData _getIconForLabel(String label) {
    if (label.toLowerCase() == 'home') return Icons.home;
    if (label.toLowerCase() == 'office' || label.toLowerCase() == 'work') return Icons.work;
    return Icons.location_on;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return GestureDetector(
      onTap: () {
        if (onSetDefault != null) {
          onSetDefault!();
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Delivery address selected!')),
          );
        }
      },
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF1E293B).withValues(alpha: 0.5) : Colors.white,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(
            color: theme.colorScheme.primary.withValues(alpha: address.isDefault ? 0.3 : 0.05),
            width: address.isDefault ? 1.5 : 1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 4,
            ),
          ],
        ),
        child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Container(
            width: 48.w,
            height: 48.w,
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Icon(
              _getIconForLabel(address.label),
              color: theme.colorScheme.primary,
              size: 24.w,
            ),
          ),
          SizedBox(width: 16.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      address.label,
                      style: AppTextStyles.titleSmall().copyWith(fontWeight: FontWeight.bold),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (address.isDefault) ...[
                      SizedBox(width: 8.w),
                      Container(
                        padding: EdgeInsets.symmetric(horizontal: 6.w, vertical: 2.h),
                        decoration: BoxDecoration(
                          color: theme.colorScheme.primary.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(4.r),
                        ),
                        child: Text(
                          'DEFAULT',
                          style: AppTextStyles.labelSmall(color: theme.colorScheme.primary).copyWith(
                            fontSize: 10.sp,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                SizedBox(height: 4.h),
                Text(
                  address.fullAddress,
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ).copyWith(height: 1.3),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          SizedBox(width: 8.w),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              IconButton(
                icon: Icon(Icons.edit, size: 20.w, color: theme.colorScheme.onSurface.withValues(alpha: 0.4)),
                onPressed: onEdit,
                constraints: BoxConstraints(minWidth: 32.w, minHeight: 32.h),
                padding: EdgeInsets.zero,
                splashRadius: 20.r,
              ),
              IconButton(
                icon: Icon(Icons.delete, size: 20.w, color: theme.colorScheme.onSurface.withValues(alpha: 0.4)),
                onPressed: onDelete,
                constraints: BoxConstraints(minWidth: 32.w, minHeight: 32.h),
                padding: EdgeInsets.zero,
                splashRadius: 20.r,
              ),
            ],
          ),
        ],
      ),
    ),
  );
}
}

class AddressFormSheet extends StatefulWidget {
  final Address? address;
  final Function(Address) onSave;

  const AddressFormSheet({
    super.key,
    this.address,
    required this.onSave,
  });

  @override
  State<AddressFormSheet> createState() => _AddressFormSheetState();
}

class _AddressFormSheetState extends State<AddressFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _addressController;
  late final TextEditingController _cityController;
  late final TextEditingController _stateController;
  late final TextEditingController _pincodeController;
  late final TextEditingController _landmarkController;
  String _selectedLabel = 'Home';
  bool _isDefault = false;

  @override
  void initState() {
    super.initState();
    _addressController = TextEditingController(text: widget.address?.address);
    _cityController = TextEditingController(text: widget.address?.city);
    _stateController = TextEditingController(text: widget.address?.state);
    _pincodeController = TextEditingController(text: widget.address?.pincode);
    _landmarkController = TextEditingController(text: widget.address?.landmark);
    _selectedLabel = widget.address?.label ?? 'Home';
    _isDefault = widget.address?.isDefault ?? false;
  }

  @override
  void dispose() {
    _addressController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _pincodeController.dispose();
    _landmarkController.dispose();
    super.dispose();
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;

    final newAddress = Address(
      id: (widget.address?.id != null && widget.address!.id.isNotEmpty) 
          ? widget.address!.id 
          : DateTime.now().millisecondsSinceEpoch.toString(),
      label: _selectedLabel,
      address: _addressController.text,
      city: _cityController.text,
      state: _stateController.text,
      pincode: _pincodeController.text,
      landmark: _landmarkController.text.isNotEmpty ? _landmarkController.text : null,
      isDefault: _isDefault,
      latitude: widget.address?.latitude,
      longitude: widget.address?.longitude,
    );

    widget.onSave(newAddress);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      padding: EdgeInsets.all(AppSpacing.pagePaddingHorizontal),
      decoration: BoxDecoration(
        color: theme.scaffoldBackgroundColor,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20.r)),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Handle
            Center(
              child: Container(
                margin: EdgeInsets.only(bottom: 16.h),
                width: 40.w,
                height: 4.h,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2.r),
                ),
              ),
            ),

            Text(
              widget.address != null ? 'Edit Address' : 'Add New Address',
              style: AppTextStyles.titleLarge(),
            ),

            SizedBox(height: 24.h),

            // Label Selection
            Row(
              children: ['Home', 'Work', 'Other'].map((label) {
                final isSelected = _selectedLabel == label;
                return Padding(
                  padding: EdgeInsets.only(right: 12.w),
                  child: ChoiceChip(
                    label: Text(label),
                    selected: isSelected,
                    onSelected: (selected) {
                      if (selected) setState(() => _selectedLabel = label);
                    },
                  ),
                );
              }).toList(),
            ),

            SizedBox(height: 16.h),

            AppTextField(
              controller: _addressController,
              label: 'Address',
              hint: 'House no., Building, Street',
              maxLines: 2,
              validator: (v) => v?.isEmpty ?? true ? 'Required' : null,
            ),

            SizedBox(height: 12.h),

            Row(
              children: [
                Expanded(
                  child: AppTextField(
                    controller: _cityController,
                    label: 'City',
                    validator: (v) => v?.isEmpty ?? true ? 'Required' : null,
                  ),
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: AppTextField(
                    controller: _stateController,
                    label: 'State',
                    validator: (v) => v?.isEmpty ?? true ? 'Required' : null,
                  ),
                ),
              ],
            ),

            SizedBox(height: 12.h),

            Row(
              children: [
                Expanded(
                  child: AppTextField(
                    controller: _pincodeController,
                    label: 'Pincode',
                    keyboardType: TextInputType.number,
                    validator: (v) => v?.isEmpty ?? true ? 'Required' : null,
                  ),
                ),
                SizedBox(width: 12.w),
                Expanded(
                  child: AppTextField(
                    controller: _landmarkController,
                    label: 'Landmark (Optional)',
                  ),
                ),
              ],
            ),

            SizedBox(height: 12.h),

            CheckboxListTile(
              value: _isDefault,
              onChanged: (v) => setState(() => _isDefault = v ?? false),
              title: const Text('Set as default address'),
              controlAffinity: ListTileControlAffinity.leading,
              contentPadding: EdgeInsets.zero,
            ),

            SizedBox(height: 16.h),

            AppButton(
              text: 'Save Address',
              onPressed: _save,
            ),

            SizedBox(height: MediaQuery.of(context).viewInsets.bottom + 16.h),
          ],
        ),
      ),
    );
  }
}
