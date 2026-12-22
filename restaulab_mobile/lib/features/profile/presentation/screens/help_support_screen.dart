import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../features/tenant/domain/models/tenant_config.dart';
import '../../../../features/tenant/presentation/providers/tenant_providers.dart';
import '../../../../core/theme/app_text_styles.dart';
// import '../../../../core/theme/app_spacing.dart';
// import '../../../../core/widgets/common_widgets.dart';

class _SupportFaq {
  final String category;
  final String question;
  final String answer;

  const _SupportFaq({
    required this.category,
    required this.question,
    required this.answer,
  });
}

/// Help and Support Screen
class HelpSupportScreen extends ConsumerStatefulWidget {
  const HelpSupportScreen({super.key});

  @override
  ConsumerState<HelpSupportScreen> createState() => _HelpSupportScreenState();
}

class _HelpSupportScreenState extends ConsumerState<HelpSupportScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _searchQuery = '';

  static const List<_SupportFaq> _faqs = [
    _SupportFaq(
      category: 'Order Issues',
      question: 'How do I cancel my order?',
      answer:
          'Open Orders, select the active order, and tap Cancel Order. If the restaurant has already accepted or prepared the order, please contact support so we can help you with the next step.',
    ),
    _SupportFaq(
      category: 'Delivery',
      question: 'Can I change my delivery address?',
      answer:
          'You can update the delivery address before placing the order. For an active order, contact support immediately and we will check whether the restaurant or delivery partner can still accommodate the change.',
    ),
    _SupportFaq(
      category: 'Payments',
      question: 'Where is my refund?',
      answer:
          'Refunds are usually initiated after cancellation or payment failure review. The amount can take 5-7 business days to reflect depending on your bank or payment provider.',
    ),
    _SupportFaq(
      category: 'Payments',
      question: 'My payment failed but money was deducted. What should I do?',
      answer:
          'Please wait a few minutes and check your order status. Failed payment deductions are normally reversed automatically. If it is not reversed, email support with your payment reference.',
    ),
    _SupportFaq(
      category: 'Order Issues',
      question: 'I received the wrong item.',
      answer:
          'Go to the order details screen and contact support with a short description and photo if available. We will coordinate with the restaurant to resolve it.',
    ),
    _SupportFaq(
      category: 'Account',
      question: 'How do I update my profile details?',
      answer:
          'Open Profile, tap Edit Profile, update your name or email, and save the changes.',
    ),
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _unfocusSearch() {
    FocusScope.of(context).unfocus();
  }

  List<_SupportFaq> get _filteredFaqs {
    final query = _searchQuery.trim().toLowerCase();
    if (query.isEmpty) return _faqs.take(3).toList();

    return _faqs.where((faq) {
      return faq.question.toLowerCase().contains(query) ||
          faq.answer.toLowerCase().contains(query) ||
          faq.category.toLowerCase().contains(query);
    }).toList();
  }

  Future<void> _launchSupportUri(Uri uri, String errorMessage) async {
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (!mounted || launched) return;
      _showSnackBar(errorMessage);
    } catch (_) {
      if (!mounted) return;
      _showSnackBar(errorMessage);
    }
  }

  Future<void> _emailSupport(
    String email, {
    String subject = 'Food4Campus support request',
  }) {
    return _launchSupportUri(
      Uri(scheme: 'mailto', path: email, queryParameters: {'subject': subject}),
      'No email app found. Please email us at $email.',
    );
  }

  Future<void> _callSupport(String phone) {
    final normalizedPhone = phone.replaceAll(RegExp(r'[^0-9+]'), '');
    return _launchSupportUri(
      Uri(scheme: 'tel', path: normalizedPhone),
      'No phone app found. Please call us at $phone.',
    );
  }

  void _showSnackBar(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  void _showFaqAnswer(_SupportFaq faq) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) {
        final theme = Theme.of(context);

        return Padding(
          padding: EdgeInsets.fromLTRB(20.w, 8.h, 20.w, 32.h),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                faq.category,
                style: AppTextStyles.labelLarge(
                  color: theme.colorScheme.primary,
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                faq.question,
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 12.h),
              Text(
                faq.answer,
                style: AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showFaqList(String title, List<_SupportFaq> faqs) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) {
        final theme = Theme.of(context);
        final isDark = theme.brightness == Brightness.dark;

        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.65,
          minChildSize: 0.35,
          maxChildSize: 0.9,
          builder: (context, scrollController) {
            return ListView.separated(
              controller: scrollController,
              padding: EdgeInsets.fromLTRB(20.w, 8.h, 20.w, 32.h),
              itemCount: faqs.length + 1,
              separatorBuilder: (_, index) =>
                  index == 0 ? SizedBox(height: 12.h) : SizedBox(height: 10.h),
              itemBuilder: (context, index) {
                if (index == 0) {
                  return Text(
                    title,
                    style: AppTextStyles.titleLarge().copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  );
                }

                final faq = faqs[index - 1];
                return ListTile(
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 12.w,
                    vertical: 4.h,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12.r),
                    side: BorderSide(
                      color: isDark
                          ? Colors.grey.shade800
                          : Colors.grey.shade200,
                    ),
                  ),
                  title: Text(
                    faq.question,
                    style: AppTextStyles.bodyMedium().copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  subtitle: Padding(
                    padding: EdgeInsets.only(top: 4.h),
                    child: Text(
                      faq.category,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.primary,
                      ),
                    ),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {
                    Navigator.pop(context);
                    _showFaqAnswer(faq);
                  },
                );
              },
            );
          },
        );
      },
    );
  }

  Widget _buildCategoryCard(
    String title,
    IconData icon,
    Color baseColor,
    BuildContext context,
  ) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return InkWell(
      onTap: () {
        final faqs = _faqs.where((faq) => faq.category == title).toList();
        _showFaqList(title, faqs);
      },
      borderRadius: BorderRadius.circular(16.r),
      child: Container(
        padding: EdgeInsets.symmetric(vertical: 20.h, horizontal: 16.w),
        decoration: BoxDecoration(
          color: isDark
              ? const Color(0xFF1E293B).withValues(alpha: 0.5)
              : Colors.white,
          borderRadius: BorderRadius.circular(16.r),
          border: Border.all(
            color: isDark ? Colors.grey.shade800 : Colors.grey.shade100,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          children: [
            Container(
              padding: EdgeInsets.all(12.w),
              decoration: BoxDecoration(
                color: baseColor.withValues(alpha: 0.15),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: baseColor, size: 28.w),
            ),
            SizedBox(height: 12.h),
            Text(
              title,
              style: AppTextStyles.titleSmall().copyWith(
                fontWeight: FontWeight.bold,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFaqItem(_SupportFaq faq, BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return InkWell(
      onTap: () {
        _showFaqAnswer(faq);
      },
      borderRadius: BorderRadius.circular(12.r),
      child: Container(
        padding: EdgeInsets.all(16.w),
        decoration: BoxDecoration(
          color: isDark
              ? const Color(0xFF1E293B).withValues(alpha: 0.3)
              : Colors.white,
          borderRadius: BorderRadius.circular(12.r),
          border: Border.all(
            color: isDark ? Colors.grey.shade800 : Colors.grey.shade200,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(
                faq.question,
                style: AppTextStyles.bodyLarge().copyWith(
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            Icon(
              Icons.chevron_right,
              color: isDark ? Colors.grey.shade400 : Colors.grey.shade500,
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _buildFaqItems(List<_SupportFaq> faqs, BuildContext context) {
    return [
      for (var index = 0; index < faqs.length; index++) ...[
        _buildFaqItem(faqs[index], context),
        if (index != faqs.length - 1) SizedBox(height: 12.h),
      ],
    ];
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final surfaceColor = isDark ? const Color(0xFF221910) : Colors.white;
    final scaffoldBg = isDark
        ? const Color(0xFF221910)
        : const Color(0xFFF8F7F6);
    final tenant =
        ref.watch(tenantConfigProvider).valueOrNull ??
        TenantConfig.defaultTenant;
    final supportEmail = tenant.businessInfo.email.isNotEmpty
        ? tenant.businessInfo.email
        : 'support@dharfar.com';
    final supportPhone = tenant.businessInfo.phone.isNotEmpty
        ? tenant.businessInfo.phone
        : '+91 1234567890';
    final visibleFaqs = _filteredFaqs;

    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: AppBar(
        title: const Text('Help & Support'),
        backgroundColor: surfaceColor,
        surfaceTintColor: Colors.transparent,
      ),
      body: GestureDetector(
        onTap: _unfocusSearch,
        child: SingleChildScrollView(
          padding: EdgeInsets.symmetric(
            horizontal: 20.w,
            vertical: 24.h,
          ).copyWith(bottom: 100.h),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'How can we help you?',
                style: AppTextStyles.headlineMedium().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),

              SizedBox(height: 20.h),

              // Search Input
              Container(
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF1E293B).withValues(alpha: 0.8)
                      : Colors.white,
                  borderRadius: BorderRadius.circular(16.r),
                  border: Border.all(
                    color: isDark ? Colors.grey.shade800 : Colors.grey.shade200,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(
                        alpha: isDark ? 0.2 : 0.03,
                      ),
                      blurRadius: 10,
                    ),
                  ],
                ),
                child: TextField(
                  controller: _searchController,
                  onChanged: (value) => setState(() => _searchQuery = value),
                  decoration: InputDecoration(
                    hintText: 'Search for topics or questions...',
                    hintStyle: AppTextStyles.bodyLarge(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                    ),
                    prefixIcon: Icon(
                      Icons.search,
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                    ),
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.symmetric(vertical: 16.h),
                  ),
                ),
              ),

              SizedBox(height: 32.h),

              // Categories Grid
              Text(
                'Top Categories',
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 16.h),
              Row(
                children: [
                  Expanded(
                    child: _buildCategoryCard(
                      'Order Issues',
                      Icons.receipt_long,
                      Colors.orange,
                      context,
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: _buildCategoryCard(
                      'Payments',
                      Icons.payment,
                      Colors.blue,
                      context,
                    ),
                  ),
                ],
              ),
              SizedBox(height: 16.h),
              Row(
                children: [
                  Expanded(
                    child: _buildCategoryCard(
                      'Delivery',
                      Icons.moped,
                      Colors.green,
                      context,
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: _buildCategoryCard(
                      'Account',
                      Icons.person,
                      Colors.purple,
                      context,
                    ),
                  ),
                ],
              ),

              SizedBox(height: 32.h),

              // Top FAQs
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Top FAQs',
                    style: AppTextStyles.titleLarge().copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  TextButton(
                    onPressed: () => _showFaqList('All FAQs', _faqs),
                    style: TextButton.styleFrom(
                      padding: EdgeInsets.zero,
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: Text(
                      'View All',
                      style: AppTextStyles.bodyMedium(
                        color: theme.colorScheme.primary,
                      ).copyWith(fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
              SizedBox(height: 16.h),
              if (visibleFaqs.isEmpty)
                Container(
                  width: double.infinity,
                  padding: EdgeInsets.all(16.w),
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF1E293B).withValues(alpha: 0.3)
                        : Colors.white,
                    borderRadius: BorderRadius.circular(12.r),
                    border: Border.all(
                      color: isDark
                          ? Colors.grey.shade800
                          : Colors.grey.shade200,
                    ),
                  ),
                  child: Text(
                    'No matching FAQs found. Try Email Us or Call Us for help.',
                    style: AppTextStyles.bodyMedium(
                      color: theme.colorScheme.onSurface.withValues(
                        alpha: 0.65,
                      ),
                    ),
                  ),
                )
              else
                ..._buildFaqItems(visibleFaqs, context),

              SizedBox(height: 32.h),

              // Live Chat Banner
              Container(
                padding: EdgeInsets.all(20.w),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      theme.colorScheme.primary.withValues(alpha: 0.1),
                      theme.colorScheme.primary.withValues(alpha: 0.05),
                    ],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20.r),
                  border: Border.all(
                    color: theme.colorScheme.primary.withValues(alpha: 0.2),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: EdgeInsets.all(12.w),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.primary.withValues(
                              alpha: 0.2,
                            ),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.support_agent,
                            color: theme.colorScheme.primary,
                            size: 32.w,
                          ),
                        ),
                        SizedBox(width: 16.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Need immediate help?',
                                style: AppTextStyles.titleMedium().copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              SizedBox(height: 4.h),
                              Text(
                                'Start a live chat with our support team.',
                                style: AppTextStyles.bodySmall(
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.7,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 20.h),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () => _emailSupport(
                          supportEmail,
                          subject: 'Urgent Food4Campus support request',
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: theme.colorScheme.primary,
                          foregroundColor: Colors.white,
                          padding: EdgeInsets.symmetric(vertical: 14.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                          elevation: 0,
                        ),
                        child: Text(
                          'Start Chat',
                          style: AppTextStyles.titleSmall().copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              SizedBox(height: 32.h),

              // More Contact Options
              Text(
                'More Contact Options',
                style: AppTextStyles.titleLarge().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 16.h),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _emailSupport(supportEmail),
                      icon: Icon(
                        Icons.email_outlined,
                        color: theme.colorScheme.onSurface,
                      ),
                      label: Text(
                        'Email Us',
                        style: AppTextStyles.titleSmall(
                          color: theme.colorScheme.onSurface,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        padding: EdgeInsets.symmetric(vertical: 14.h),
                        side: BorderSide(
                          color: isDark
                              ? Colors.grey.shade800
                              : Colors.grey.shade300,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12.r),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _callSupport(supportPhone),
                      icon: Icon(
                        Icons.phone_outlined,
                        color: theme.colorScheme.onSurface,
                      ),
                      label: Text(
                        'Call Us',
                        style: AppTextStyles.titleSmall(
                          color: theme.colorScheme.onSurface,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        padding: EdgeInsets.symmetric(vertical: 14.h),
                        side: BorderSide(
                          color: isDark
                              ? Colors.grey.shade800
                              : Colors.grey.shade300,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12.r),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
