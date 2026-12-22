import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import 'package:go_router/go_router.dart';

/// About Screen - App information
class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('About'),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16.w),
        child: Column(
          children: [
            SizedBox(height: 32.h),

            // App Logo
            Container(
              width: 100.w,
              height: 100.w,
              decoration: BoxDecoration(
                color: theme.colorScheme.primary,
                borderRadius: BorderRadius.circular(20.r),
              ),
              child: Icon(
                Icons.restaurant_menu,
                size: 48.w,
                color: Colors.white,
              ),
            ),

            SizedBox(height: 24.h),

            Text(
              'Food4Campus',
              style: AppTextStyles.headlineMedium(),
            ),

            SizedBox(height: 8.h),

            // Version
            Text(
              'Version 1.0.0',
              style: AppTextStyles.bodyMedium(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
              ),
            ),

            SizedBox(height: 32.h),

            // Description
            Container(
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Text(
                'Food4Campus is a restaurant ordering platform that connects customers with their favorite restaurants. Order delicious food from local restaurants and get it delivered right to your doorstep.',
                style: AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.8),
                ),
                textAlign: TextAlign.center,
              ),
            ),

            SizedBox(height: 32.h),

            // Links
            _buildLinkTile(
              context,
              icon: Icons.gavel_outlined,
              title: 'Terms of Service',
              onTap: () => context.pushNamed(RouteNames.terms),
            ),
            _buildLinkTile(
              context,
              icon: Icons.privacy_tip_outlined,
              title: 'Privacy Policy',
              onTap: () => context.pushNamed(RouteNames.privacy),
            ),
            _buildLinkTile(
              context,
              icon: Icons.source_outlined,
              title: 'Open Source Licenses',
              onTap: () {
                showLicensePage(
                  context: context,
                  applicationName: 'Food4Campus',
                  applicationVersion: '1.0.0',
                  applicationLegalese: '© 2026 Food4Campus. All rights reserved.',
                );
              },
            ),
            _buildLinkTile(
              context,
              icon: Icons.star_outline,
              title: 'Rate Us',
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Opening app store...')),
                );
              },
            ),
            _buildLinkTile(
              context,
              icon: Icons.share_outlined,
              title: 'Share App',
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Sharing app link...')),
                );
              },
            ),

            SizedBox(height: 32.h),

            // Social Links
            Text(
              'Follow Us',
              style: AppTextStyles.labelLarge(),
            ),
            SizedBox(height: 16.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                _buildSocialButton(
                  icon: Icons.language,
                  onTap: () {},
                ),
                SizedBox(width: 16.w),
                _buildSocialButton(
                  icon: Icons.facebook,
                  onTap: () {},
                ),
                SizedBox(width: 16.w),
                _buildSocialButton(
                  icon: Icons.photo_camera,
                  onTap: () {},
                ),
                SizedBox(width: 16.w),
                _buildSocialButton(
                  icon: Icons.chat,
                  onTap: () {},
                ),
              ],
            ),

            SizedBox(height: 32.h),

            // Copyright
            Text(
              '© 2026 Food4Campus. All rights reserved.',
              style: AppTextStyles.bodySmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
              ),
            ),

            SizedBox(height: 16.h),

            Text(
              'Made with ❤️ in India',
              style: AppTextStyles.bodySmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
              ),
            ),

            SizedBox(height: 32.h),
          ],
        ),
      ),
    );
  }

  Widget _buildLinkTile(
    BuildContext context, {
    required IconData icon,
    required String title,
    required VoidCallback onTap,
  }) {
    final theme = Theme.of(context);

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: EdgeInsets.symmetric(vertical: 16.h),
        child: Row(
          children: [
            Icon(
              icon,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
            SizedBox(width: 16.w),
            Expanded(child: Text(title, style: AppTextStyles.bodyMedium())),
            Icon(
              Icons.chevron_right,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSocialButton({
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12.r),
      child: Container(
        width: 48.w,
        height: 48.w,
        decoration: BoxDecoration(
          border: Border.all(color: Colors.grey.shade300),
          borderRadius: BorderRadius.circular(12.r),
        ),
        child: Icon(icon, size: 24.w),
      ),
    );
  }
}
