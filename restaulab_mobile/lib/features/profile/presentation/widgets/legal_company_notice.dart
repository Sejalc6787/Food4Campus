import 'package:flutter/material.dart';

class LegalCompanyNotice extends StatelessWidget {
  const LegalCompanyNotice({super.key});

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: colors.primaryContainer,
        border: Border(left: BorderSide(color: colors.primary, width: 3)),
      ),
      child: Text(
        'Launchly Software Pvt Ltd',
        style: Theme.of(context).textTheme.titleSmall?.copyWith(
          color: colors.onPrimaryContainer,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }
}
