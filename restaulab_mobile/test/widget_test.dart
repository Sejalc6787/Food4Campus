// Basic smoke test for DharfarApp

import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_mobile/main.dart';

void main() {
  testWidgets('App renders brand name', (WidgetTester tester) async {
    await tester.pumpWidget(const DharfarApp());
    // Verify the default tenant brand name is rendered
    expect(find.text('Food4Campus'), findsOneWidget);
  });
}
