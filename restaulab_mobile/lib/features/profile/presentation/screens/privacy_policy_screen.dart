import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../auth/presentation/widgets/policy_consent_gate.dart';
import '../widgets/legal_company_notice.dart';

/// Privacy Policy Screen
class PrivacyPolicyScreen extends StatelessWidget {
  final bool requiresAcceptance;
  const PrivacyPolicyScreen({super.key, this.requiresAcceptance = false});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Privacy Policy')),
      body: PolicyConsentGate(
        requiresAcceptance: requiresAcceptance,
        child: SingleChildScrollView(
          primary: true,
          padding: EdgeInsets.all(20.w),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Privacy Policy',
                style: AppTextStyles.headlineSmall().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                'Last Updated: April 2026',
                style: AppTextStyles.bodySmall(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
              SizedBox(height: 24.h),
              const LegalCompanyNotice(),
              SizedBox(height: 24.h),
              _buildSection(
                '1. Information We Collect',
                'We collect information you provide directly to us, such as when you create an account, place an order, or contact customer support. This may include your name, email address, phone number, and delivery address.',
              ),
              _buildSection(
                '2. How We Use Your Information',
                'We use your information to process orders, communicate with you, improve our services, and personalize your experience. We also use location data to show you nearby restaurants and track deliveries.',
              ),
              _buildSection(
                '3. Information Sharing',
                'We share your information with restaurants and delivery partners to fulfill your orders. We do not sell your personal information to third parties.',
              ),
              _buildSection(
                '4. Data Security',
                'We implement industry-standard security measures to protect your data from unauthorized access, alteration, or disclosure.',
              ),
              _buildSection(
                '5. Your Choices',
                'You can update your account information at any time through the profile settings. You can also opt-out of marketing communications.',
              ),
              _buildSection(
                '6. Cookies',
                'We use cookies and similar technologies to enhance your browsing experience and analyze app usage.',
              ),
              _buildSection(
                '7. Changes to This Policy',
                'We may update this Privacy Policy from time to time. We will notify you of any significant changes by posting the new policy on the app.',
              ),
              _buildSection(
                '8. Contact Us',
                'If you have any questions about this Privacy Policy, please contact us at privacy@dharfar.com.',
              ),
              SizedBox(height: 40.h),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSection(String title, String content) {
    return Padding(
      padding: EdgeInsets.only(bottom: 24.h),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: AppTextStyles.titleMedium().copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            content,
            style: AppTextStyles.bodyMedium(
              color: Colors.grey.shade700,
            ).copyWith(height: 1.5),
          ),
        ],
      ),
    );
  }
}
