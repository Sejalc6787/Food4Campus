import 'dart:async';

import 'package:flutter/services.dart';

class NewOrderAlertService {
  const NewOrderAlertService._();

  static Future<void> play() async {
    try {
      for (var index = 0; index < 3; index += 1) {
        await HapticFeedback.heavyImpact();
        await SystemSound.play(SystemSoundType.alert);
        await Future<void>.delayed(const Duration(milliseconds: 350));
      }
    } catch (_) {
      // Alert failure must never block order refresh.
    }
  }
}
