import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_delivery_app/src/shared/widgets/section_card.dart';

void main() {
  testWidgets('renders shared section card', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: SectionCard(child: Text('Delivery smoke'))),
      ),
    );

    expect(find.text('Delivery smoke'), findsOneWidget);
  });
}
