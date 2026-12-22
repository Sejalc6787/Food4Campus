import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../auth/presentation/widgets/policy_consent_gate.dart';
import '../widgets/legal_company_notice.dart';

/// Terms of Service Screen
class TermsScreen extends StatelessWidget {
  final bool requiresAcceptance;
  const TermsScreen({super.key, this.requiresAcceptance = false});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Terms of Service')),
      body: PolicyConsentGate(
        requiresAcceptance: requiresAcceptance,
        child: SingleChildScrollView(
          primary: true,
          padding: EdgeInsets.all(20.w),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Terms of Service',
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
                '1. Acceptance of Terms',
                'By accessing and using Food4Campus, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the application.',
              ),
              _buildSection(
                '2. Service Description',
                'Food4Campus provides a platform for users to browse restaurant menus, place orders, and arrange for delivery or pickup of food items.',
              ),
              _buildSection(
                '3. User Accounts',
                'To use certain features, you must register for an account. You are responsible for maintaining the confidentiality of your account credentials.',
              ),
              _buildSection(
                '4. Ordering and Payment',
                'All orders are subject to availability and acceptance by the restaurant. Prices are subject to change without notice. Payment must be made through our authorized payment gateways.',
              ),
              _buildSection(
                '5. Delivery',
                'Delivery times are estimates and may vary due to traffic, weather, or restaurant delays. We are not liable for delayed deliveries.',
              ),
              _buildSection(
                '6. Cancellations and Refunds',
                'Cancellations are only permitted before the restaurant begins preparing the food. Refunds are processed according to our refund policy.',
              ),
              _buildSection(
                '7. Intellectual Property',
                'All content on Food4Campus, including text, graphics, logos, and software, is the property of Food4Campus or its licensors.',
              ),
              _buildSection(
                '8. Limitation of Liability',
                'Food4Campus is not liable for any indirect, incidental, or consequential damages arising from your use of the service.',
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
