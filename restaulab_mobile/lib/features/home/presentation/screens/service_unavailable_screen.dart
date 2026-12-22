import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class ServiceUnavailableScreen extends ConsumerWidget {
  final VoidCallback? onChangeLocation;
  final VoidCallback? onTryAgain;
  final bool isEmbedded;

  const ServiceUnavailableScreen({
    super.key,
    this.onChangeLocation,
    this.onTryAgain,
    this.isEmbedded = false,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final content = LayoutBuilder(
      builder: (context, constraints) {
        return Stack(
          fit: StackFit.expand,
          children: [
            Image.asset(
              'assets/service_not_available/service_not.jpeg',
              width: double.infinity,
              height: double.infinity,
              fit: BoxFit.fill,
            ),
            if (onTryAgain != null)
              Positioned(
                left: constraints.maxWidth * 0.26,
                right: constraints.maxWidth * 0.26,
                top: constraints.maxHeight * 0.55,
                height: constraints.maxHeight * 0.07,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: onTryAgain,
                  ),
                ),
              ),
          ],
        );
      },
    );

    if (isEmbedded) {
      return SizedBox.expand(child: content);
    }

    return Scaffold(
      body: SizedBox.expand(child: content),
    );
  }
}
