import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../auth/presentation/providers/auth_providers.dart';

/// App Settings Screen (formerly Notification Settings)
class NotificationSettingsScreen extends ConsumerStatefulWidget {
  const NotificationSettingsScreen({super.key});

  @override
  ConsumerState<NotificationSettingsScreen> createState() =>
      _NotificationSettingsScreenState();
}

class _NotificationSettingsScreenState
    extends ConsumerState<NotificationSettingsScreen> {
  // Existing notification state variables
  bool _pushEnabled = true;
  bool _orderUpdates = true;
  bool _promotions = false;

  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    final prefs = await SharedPreferences.getInstance();
    if (!mounted) return;

    setState(() {
      _pushEnabled = prefs.getBool('push_enabled') ?? true;
      _orderUpdates = prefs.getBool('order_updates') ?? true;
      _promotions = prefs.getBool('promotions') ?? false;
      _isLoading = false;
    });
  }

  Future<void> _saveSetting(String key, bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(key, value);
  }

  void _handleLogout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Logout'),
        content: const Text('Are you sure you want to log out?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Logout'),
          ),
        ],
      ),
    );

    if (confirm == true && mounted) {
      ref.read(authNotifierProvider.notifier).logout();
      context.go(RouteNames.login);
    }
  }

  Widget _buildSectionHeader(String title) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Padding(
      padding: EdgeInsets.only(top: 24.h, bottom: 8.h, left: 16.w, right: 16.w),
      child: Text(
        title,
        style: AppTextStyles.titleMedium(
          color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
        ).copyWith(fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildSettingTile({
    required String title,
    required Widget trailing,
    bool showBorder = true,
  }) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Container(
      decoration: BoxDecoration(
        color: isDark
            ? const Color(0xFF1E293B).withValues(alpha: 0.5)
            : Colors.white,
        border: showBorder
            ? Border(
                bottom: BorderSide(
                  color: isDark ? Colors.grey.shade800 : Colors.grey.shade100,
                ),
              )
            : null,
      ),
      child: ListTile(
        contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 4.h),
        title: Text(
          title,
          style: AppTextStyles.bodyLarge().copyWith(
            fontWeight: FontWeight.w500,
          ),
        ),
        trailing: trailing,
      ),
    );
  }

  Widget _buildActionTile({
    required String title,
    required VoidCallback onTap,
    Color? textColor,
    bool showBorder = true,
  }) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return Container(
      decoration: BoxDecoration(
        color: isDark
            ? const Color(0xFF1E293B).withValues(alpha: 0.5)
            : Colors.white,
        border: showBorder
            ? Border(
                bottom: BorderSide(
                  color: isDark ? Colors.grey.shade800 : Colors.grey.shade100,
                ),
              )
            : null,
      ),
      child: ListTile(
        contentPadding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 4.h),
        title: Text(
          title,
          style: AppTextStyles.bodyLarge(
            color: textColor,
          ).copyWith(fontWeight: FontWeight.w500),
        ),
        onTap: onTap,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final surfaceColor = isDark ? const Color(0xFF221910) : Colors.white;
    final scaffoldBg = isDark
        ? const Color(0xFF221910)
        : const Color(0xFFF8F7F6);

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        title: const Text('App Settings'),
        backgroundColor: surfaceColor,
        surfaceTintColor: Colors.transparent,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: EdgeInsets.only(bottom: 100.h),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildSectionHeader('Notifications'),

                  // Wrap in ClipRRect for rounded corners on the section group
                  Padding(
                    padding: EdgeInsets.symmetric(horizontal: 16.w),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16.r),
                      child: Column(
                        children: [
                          _buildSettingTile(
                            title: 'Push Notifications',
                            trailing: Switch(
                              value: _pushEnabled,
                              onChanged: (val) {
                                setState(() => _pushEnabled = val);
                                _saveSetting('push_enabled', val);
                              },
                              activeThumbColor: theme.colorScheme.primary,
                            ),
                          ),
                          _buildSettingTile(
                            title: 'Order Updates',
                            trailing: Switch(
                              value: _orderUpdates,
                              onChanged: (val) {
                                setState(() => _orderUpdates = val);
                                _saveSetting('order_updates', val);
                              },
                              activeThumbColor: theme.colorScheme.primary,
                            ),
                          ),
                          _buildSettingTile(
                            title: 'Promotions & Offers',
                            trailing: Switch(
                              value: _promotions,
                              onChanged: (val) {
                                setState(() => _promotions = val);
                                _saveSetting('promotions', val);
                              },
                              activeThumbColor: theme.colorScheme.primary,
                            ),
                            showBorder: false,
                          ),
                        ],
                      ),
                    ),
                  ),

                  _buildSectionHeader('Preferences'),

                  Padding(
                    padding: EdgeInsets.symmetric(horizontal: 16.w),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16.r),
                      child: Column(
                        children: [
                          _buildSettingTile(
                            title: 'Language',
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  'English',
                                  style: AppTextStyles.bodyMedium(
                                    color: theme.colorScheme.onSurface
                                        .withValues(alpha: 0.5),
                                  ),
                                ),
                                SizedBox(width: 8.w),
                                Icon(
                                  Icons.chevron_right,
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.4,
                                  ),
                                ),
                              ],
                            ),
                            showBorder: false,
                          ),
                        ],
                      ),
                    ),
                  ),

                  _buildSectionHeader('Account'),

                  Padding(
                    padding: EdgeInsets.symmetric(horizontal: 16.w),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16.r),
                      child: Column(
                        children: [
                          _buildActionTile(
                            title: 'Logout',
                            textColor: Colors.red.shade600,
                            onTap: _handleLogout,
                          ),
                          _buildActionTile(
                            title: 'Delete Account',
                            textColor: Colors.red.shade600,
                            onTap: () {
                              // Delete account flow
                            },
                            showBorder: false,
                          ),
                        ],
                      ),
                    ),
                  ),

                  SizedBox(height: 32.h),
                ],
              ),
            ),
    );
  }
}
