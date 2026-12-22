import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

class LegalLinks extends StatelessWidget {
  const LegalLinks({super.key});

  Future<void> _open(BuildContext context, String path) async {
    try {
      final opened = await launchUrl(
        Uri.https('restaurant.dharfar.com', path),
        mode: LaunchMode.inAppBrowserView,
      );
      if (opened) return;
    } catch (_) {
      // Keep legal links recoverable when no browser is available.
    }
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Unable to open policy. Please try again.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          alignment: WrapAlignment.center,
          spacing: 8,
          children: [
            TextButton(
              onPressed: () => _open(context, '/terms'),
              child: const Text('Terms & Conditions'),
            ),
            TextButton(
              onPressed: () => _open(context, '/privacy-policy'),
              child: const Text('Privacy Policy'),
            ),
          ],
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: colors.primaryContainer,
            border: Border(left: BorderSide(color: colors.primary, width: 3)),
          ),
          child: Text(
            'Launchly Software Pvt Ltd',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
              color: colors.onPrimaryContainer,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
      ],
    );
  }
}
