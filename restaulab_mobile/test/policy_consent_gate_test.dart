import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:restaulab_mobile/features/auth/presentation/widgets/policy_consent_gate.dart';

void main() {
  testWidgets('Accept stays disabled until the document reaches its end', (
    tester,
  ) async {
    bool? result;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) {
            return Scaffold(
              body: TextButton(
                onPressed: () async {
                  result = await showModalBottomSheet<bool>(
                    context: context,
                    isScrollControlled: true,
                    builder: (_) => SizedBox(
                      height: 400,
                      child: Scaffold(
                        body: PolicyConsentGate(
                          requiresAcceptance: true,
                          child: SingleChildScrollView(
                            primary: true,
                            child: SizedBox(
                              height: 2000,
                              child: const Text('Document'),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                },
                child: const Text('Open policy'),
              ),
            );
          },
        ),
      ),
    );
    await tester.tap(find.text('Open policy'));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsOneWidget);
    final scrollbar = tester.widget<Scrollbar>(find.byType(Scrollbar));
    expect(scrollbar.thumbVisibility, isTrue);
    expect(scrollbar.trackVisibility, isTrue);
    expect(
      tester.widget<ElevatedButton>(find.byType(ElevatedButton)).onPressed,
      isNull,
    );
    await tester.tap(find.text('Accept'));
    await tester.pumpAndSettle();
    expect(result, isNull);
    await tester.drag(
      find.byType(SingleChildScrollView),
      const Offset(0, -2500),
    );
    await tester.pumpAndSettle();
    expect(
      tester.widget<ElevatedButton>(find.byType(ElevatedButton)).onPressed,
      isNotNull,
    );
    await tester.tap(find.text('Accept'));
    await tester.pumpAndSettle();
    expect(result, isTrue);
  });

  testWidgets('Back does not accept the document', (tester) async {
    bool? result;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () async {
                result = await Navigator.of(context).push<bool>(
                  MaterialPageRoute(
                    builder: (_) => Scaffold(
                      appBar: AppBar(title: const Text('Policy')),
                      body: const PolicyConsentGate(
                        requiresAcceptance: true,
                        child: SingleChildScrollView(
                          primary: true,
                          child: SizedBox(height: 2000),
                        ),
                      ),
                    ),
                  ),
                );
              },
              child: const Text('Open policy'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Open policy'));
    await tester.pumpAndSettle();
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(result, isNull);
    expect(find.text('Open policy'), findsOneWidget);
  });
}
