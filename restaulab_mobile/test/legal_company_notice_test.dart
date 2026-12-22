import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_mobile/features/profile/presentation/screens/privacy_policy_screen.dart';
import 'package:restaulab_mobile/features/profile/presentation/screens/terms_screen.dart';

void main() {
  for (final entry in <String, Widget>{
    'Terms': const TermsScreen(),
    'Privacy': const PrivacyPolicyScreen(),
  }.entries) {
    testWidgets('${entry.key} highlights company on a narrow screen', (
      tester,
    ) async {
      await tester.binding.setSurfaceSize(const Size(320, 800));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(
        ScreenUtilInit(
          designSize: const Size(375, 812),
          builder: (_, _) => MaterialApp(home: entry.value),
        ),
      );
      await tester.pumpAndSettle();
      final company = find.text('Launchly Software Pvt Ltd');
      expect(company, findsOneWidget);
      expect(tester.widget<Text>(company).style?.fontWeight, FontWeight.w800);
      expect(tester.takeException(), isNull);
    });
  }
}
