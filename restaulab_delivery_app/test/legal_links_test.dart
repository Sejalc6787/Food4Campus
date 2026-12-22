import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_delivery_app/src/shared/widgets/legal_links.dart';

void main() {
  testWidgets('Legal links and highlighted company fit a narrow screen', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Padding(padding: EdgeInsets.all(20), child: LegalLinks()),
        ),
      ),
    );
    expect(find.text('Terms & Conditions'), findsOneWidget);
    expect(find.text('Privacy Policy'), findsOneWidget);
    final company = find.text('Launchly Software Pvt Ltd');
    expect(company, findsOneWidget);
    expect(tester.widget<Text>(company).style?.fontWeight, FontWeight.w800);
    expect(tester.takeException(), isNull);
  });
}
