import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:image_picker/image_picker.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../auth/data/models/user_model.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../../data/repositories/profile_repository.dart';

/// Edit Profile Screen
class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  late final TextEditingController _emailController;
  late final TextEditingController _phoneController;
  String? _selectedGender = 'Male';
  String? _localAvatarPath;
  bool _isLoading = false;
  bool _isPhotoUploading = false;
  final ImagePicker _imagePicker = ImagePicker();

  @override
  void initState() {
    super.initState();
    final user = ref.read(authNotifierProvider).user;
    _nameController = TextEditingController(text: user?.name ?? '');
    _emailController = TextEditingController(text: user?.email ?? '');
    // In actual implementation this might need cleaning up of +91, just using dummy value for now to match UI or actual data
    _phoneController = TextEditingController(
      text: user?.phone ?? '98765 43210',
    );
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoading = true);

    try {
      final didUpdateProfile = await ref
          .read(authNotifierProvider.notifier)
          .updateProfile(
            name: _nameController.text.trim(),
            email: _emailController.text.trim().isNotEmpty
                ? _emailController.text.trim()
                : null,
          );
      if (!didUpdateProfile) {
        final error =
            ref.read(authNotifierProvider).error ?? 'Could not save profile';
        throw Exception(error);
      }

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile updated successfully')),
      );
      Navigator.pop(context);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Failed to update profile: $e')));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _changePhoto() async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      backgroundColor: Theme.of(context).colorScheme.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20.r)),
      ),
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(vertical: 8.h),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ListTile(
                  leading: const Icon(Icons.photo_library_outlined),
                  title: const Text('Choose from gallery'),
                  onTap: () => Navigator.pop(context, ImageSource.gallery),
                ),
                ListTile(
                  leading: const Icon(Icons.photo_camera_outlined),
                  title: const Text('Take a photo'),
                  onTap: () => Navigator.pop(context, ImageSource.camera),
                ),
              ],
            ),
          ),
        );
      },
    );

    if (source == null) return;

    try {
      final pickedImage = await _imagePicker.pickImage(
        source: source,
        maxWidth: 900,
        maxHeight: 900,
        imageQuality: 80,
      );
      if (pickedImage == null) return;

      setState(() {
        _localAvatarPath = pickedImage.path;
        _isPhotoUploading = true;
      });

      final avatarUrl = await ref
          .read(profileRepositoryProvider)
          .uploadAvatar(pickedImage.path);

      final didUpdateProfile = await ref
          .read(authNotifierProvider.notifier)
          .updateProfile(avatar: avatarUrl);
      if (!didUpdateProfile) {
        final error =
            ref.read(authNotifierProvider).error ?? 'Could not save avatar';
        throw Exception(error);
      }
      await ref.read(authNotifierProvider.notifier).refreshProfile();

      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Profile photo updated')));
    } catch (e) {
      if (!mounted) return;
      setState(() => _localAvatarPath = null);
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Failed to update photo: $e')));
    } finally {
      if (mounted) {
        setState(() => _isPhotoUploading = false);
      }
    }
  }

  Widget _buildAvatarImage(UserProfile? user, bool isDark) {
    if (_localAvatarPath != null) {
      return Image.file(File(_localAvatarPath!), fit: BoxFit.cover);
    }

    if (user?.avatar != null && user!.avatar!.isNotEmpty) {
      return Image.network(user.avatar!, fit: BoxFit.cover);
    }

    return Container(
      color: isDark ? Colors.grey.shade800 : Colors.grey.shade200,
      child: Icon(
        Icons.person,
        size: 60.w,
        color: isDark ? Colors.grey.shade500 : Colors.grey.shade400,
      ),
    );
  }

  Widget _buildGenderButton(String gender, BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final isSelected = _selectedGender == gender;

    return Expanded(
      child: GestureDetector(
        onTap: () {
          setState(() {
            _selectedGender = gender;
          });
        },
        child: Container(
          padding: EdgeInsets.symmetric(vertical: 12.h, horizontal: 16.w),
          decoration: BoxDecoration(
            color: isSelected
                ? theme.colorScheme.primary.withValues(alpha: 0.05)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(12.r),
            border: Border.all(
              color: isSelected
                  ? theme.colorScheme.primary
                  : (isDark ? Colors.grey.shade800 : Colors.grey.shade200),
              width: isSelected ? 2 : 1,
            ),
          ),
          child: Center(
            child: Text(
              gender,
              style:
                  AppTextStyles.labelLarge(
                    color: isSelected
                        ? theme.colorScheme.primary
                        : (isDark
                              ? Colors.grey.shade400
                              : Colors.grey.shade600),
                  ).copyWith(
                    fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                  ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final user = ref.watch(authNotifierProvider).user;
    final surfaceColor = isDark
        ? const Color(0xFF221910)
        : Colors.white; // Background dark from HTML
    final scaffoldBg = isDark
        ? const Color(0xFF221910)
        : const Color(0xFFF8F7F6);

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        title: const Text('Edit Profile'),
        backgroundColor: surfaceColor,
        surfaceTintColor: Colors.transparent,
      ),
      body: Stack(
        children: [
          SingleChildScrollView(
            padding: EdgeInsets.only(bottom: 100.h),
            child: Column(
              children: [
                // Profile Picture Section
                Container(
                  width: double.infinity,
                  color: surfaceColor,
                  padding: EdgeInsets.symmetric(
                    vertical: 24.h,
                    horizontal: 24.w,
                  ),
                  child: Column(
                    children: [
                      // Avatar and Info
                      GestureDetector(
                        onTap: _isPhotoUploading ? null : _changePhoto,
                        child: Container(
                          width: 128.w,
                          height: 128.w,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: theme.colorScheme.primary.withValues(
                                alpha: 0.2,
                              ),
                              width: 4,
                            ),
                          ),
                          child: Stack(
                            children: [
                              Positioned.fill(
                                child: ClipOval(
                                  child: _buildAvatarImage(user, isDark),
                                ),
                              ),
                              if (_isPhotoUploading)
                                Positioned.fill(
                                  child: ClipOval(
                                    child: Container(
                                      color: Colors.black.withValues(
                                        alpha: 0.35,
                                      ),
                                      child: Center(
                                        child: SizedBox(
                                          width: 28.w,
                                          height: 28.w,
                                          child:
                                              const CircularProgressIndicator(
                                                strokeWidth: 2.5,
                                                color: Colors.white,
                                              ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              Positioned(
                                bottom: 4,
                                right: 4,
                                child: Container(
                                  padding: EdgeInsets.all(8.w),
                                  decoration: BoxDecoration(
                                    color: theme.colorScheme.primary,
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 2,
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withValues(
                                          alpha: 0.1,
                                        ),
                                        blurRadius: 8,
                                      ),
                                    ],
                                  ),
                                  child: Icon(
                                    Icons.photo_camera,
                                    size: 16.w,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),

                      SizedBox(height: 16.h),

                      Text(
                        (user?.name?.trim().isNotEmpty ?? false)
                            ? user!.name!.trim()
                            : 'Unknown',
                        style: AppTextStyles.headlineSmall().copyWith(
                          fontWeight: FontWeight.bold,
                          height: 1.2,
                        ),
                      ),
                      SizedBox(height: 4.h),
                      Text(
                        'Service Area, India',
                        style: AppTextStyles.bodyMedium(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),

                      SizedBox(height: 24.h),

                      // Change Photo Button
                      InkWell(
                        onTap: _isPhotoUploading ? null : _changePhoto,
                        borderRadius: BorderRadius.circular(12.r),
                        child: Container(
                          padding: EdgeInsets.symmetric(
                            horizontal: 24.w,
                            vertical: 10.h,
                          ),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary.withValues(
                              alpha: 0.1,
                            ),
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                          child: Text(
                            _isPhotoUploading ? 'Uploading...' : 'Change Photo',
                            style: AppTextStyles.labelLarge(
                              color: theme.colorScheme.primary,
                            ).copyWith(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // Form Fields
                Padding(
                  padding: EdgeInsets.all(16.w),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Full Name
                        Padding(
                          padding: EdgeInsets.symmetric(vertical: 12.h),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(
                                  bottom: 8.h,
                                  left: 4.w,
                                ),
                                child: Text(
                                  'Full Name',
                                  style: AppTextStyles.titleSmall().copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              AppTextField(
                                controller: _nameController,
                                hint: 'Enter your name',
                                validator: (value) {
                                  if (value?.isEmpty ?? true) {
                                    return 'Please enter your name';
                                  }
                                  return null;
                                },
                              ),
                            ],
                          ),
                        ),

                        // Email
                        Padding(
                          padding: EdgeInsets.symmetric(vertical: 12.h),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(
                                  bottom: 8.h,
                                  left: 4.w,
                                ),
                                child: Text(
                                  'Email Address',
                                  style: AppTextStyles.titleSmall().copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              AppTextField(
                                controller: _emailController,
                                hint: 'Enter your email',
                                keyboardType: TextInputType.emailAddress,
                              ),
                            ],
                          ),
                        ),

                        // Phone Number
                        Padding(
                          padding: EdgeInsets.symmetric(vertical: 12.h),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(
                                  bottom: 8.h,
                                  left: 4.w,
                                ),
                                child: Text(
                                  'Phone Number',
                                  style: AppTextStyles.titleSmall().copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Container(
                                decoration: BoxDecoration(
                                  border: Border.all(
                                    color: isDark
                                        ? Colors.grey.shade800
                                        : Colors.grey.shade200,
                                  ),
                                  borderRadius: BorderRadius.circular(16.r),
                                  color: isDark
                                      ? const Color(
                                          0xFF0F172A,
                                        ).withValues(alpha: 0.5)
                                      : Colors.grey.shade50,
                                ),
                                child: Row(
                                  children: [
                                    Container(
                                      padding: EdgeInsets.symmetric(
                                        horizontal: 16.w,
                                      ),
                                      decoration: BoxDecoration(
                                        border: Border(
                                          right: BorderSide(
                                            color: isDark
                                                ? Colors.grey.shade800
                                                : Colors.grey.shade200,
                                          ),
                                        ),
                                      ),
                                      child: Text(
                                        '+91',
                                        style: AppTextStyles.bodyLarge(
                                          color: theme.colorScheme.onSurface
                                              .withValues(alpha: 0.5),
                                        ).copyWith(fontWeight: FontWeight.w500),
                                      ),
                                    ),
                                    Expanded(
                                      child: TextFormField(
                                        controller: _phoneController,
                                        readOnly: true,
                                        style: AppTextStyles.bodyLarge(
                                          color: theme.colorScheme.onSurface
                                              .withValues(alpha: 0.5),
                                        ),
                                        decoration: const InputDecoration(
                                          border: InputBorder.none,
                                          enabledBorder: InputBorder.none,
                                          focusedBorder: InputBorder.none,
                                          contentPadding: EdgeInsets.symmetric(
                                            horizontal: 16,
                                            vertical: 15,
                                          ),
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: EdgeInsets.only(right: 16.w),
                                      child: Icon(
                                        Icons.verified,
                                        color: Colors.green.shade600,
                                        size: 24.w,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(height: 4.h),
                              Padding(
                                padding: EdgeInsets.only(left: 4.w),
                                child: Row(
                                  children: [
                                    Icon(
                                      Icons.check_circle,
                                      color: Colors.green.shade600,
                                      size: 14.w,
                                    ),
                                    SizedBox(width: 4.w),
                                    Text(
                                      'Phone number is OTP verified',
                                      style: AppTextStyles.labelSmall(
                                        color: theme.colorScheme.onSurface
                                            .withValues(alpha: 0.5),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),

                        // Gender
                        Padding(
                          padding: EdgeInsets.symmetric(vertical: 12.h),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: EdgeInsets.only(
                                  bottom: 8.h,
                                  left: 4.w,
                                ),
                                child: Text(
                                  'Gender',
                                  style: AppTextStyles.titleSmall().copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Row(
                                children: [
                                  _buildGenderButton('Male', context),
                                  SizedBox(width: 12.w),
                                  _buildGenderButton('Female', context),
                                  SizedBox(width: 12.w),
                                  _buildGenderButton('Other', context),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Fixed Bottom Button
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: surfaceColor.withValues(alpha: 0.9),
                border: Border(
                  top: BorderSide(
                    color: isDark ? Colors.grey.shade800 : Colors.grey.shade200,
                  ),
                ),
              ),
              child: AppButton(
                text: 'Save Changes',
                onPressed: _saveProfile,
                isLoading: _isLoading,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
