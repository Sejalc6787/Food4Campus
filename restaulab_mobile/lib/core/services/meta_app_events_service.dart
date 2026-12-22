import 'package:facebook_app_events/facebook_app_events.dart';

import '../utils/logger.dart';

class MetaAppEventsService {
  MetaAppEventsService._();

  static const String _currency = 'INR';
  static const String _foodItemType = 'food_item';
  static const String _foodOrderType = 'food_order';

  static final FacebookAppEvents _events = FacebookAppEvents();
  static bool _initialized = false;

  static Future<void> init() async {
    if (_initialized) return;

    try {
      await _events.activateApp(applicationId: '1746886483224508');
      _initialized = true;
      AppLogger.info('Meta App Events initialized');
    } catch (error, stackTrace) {
      AppLogger.error(
        'Failed to initialize Meta App Events',
        error,
        stackTrace,
      );
    }
  }

  static Future<void> logEvent({
    required String name,
    Map<String, dynamic>? parameters,
    double? valueToSum,
  }) async {
    try {
      await _events.logEvent(
        name: name,
        parameters: parameters,
        valueToSum: valueToSum,
      );
    } catch (error, stackTrace) {
      AppLogger.error('Failed to log Meta event: $name', error, stackTrace);
    }
  }

  static Future<void> logPurchase({
    required double amount,
    String currency = 'INR',
    Map<String, dynamic>? parameters,
  }) async {
    try {
      await _events.logPurchase(
        amount: amount,
        currency: currency,
        parameters: parameters,
      );
    } catch (error, stackTrace) {
      AppLogger.error('Failed to log Meta purchase', error, stackTrace);
    }
  }

  static Future<void> logSearch(String query) {
    final normalized = query.trim();
    if (normalized.isEmpty) return Future.value();

    return logEvent(
      name: FacebookAppEvents.eventNameSearched,
      parameters: {
        FacebookAppEvents.paramNameContentId: normalized,
        FacebookAppEvents.paramNameContentType: _foodItemType,
        FacebookAppEvents.paramNameCurrency: _currency,
        FacebookAppEvents.paramNameSearchString: normalized,
      },
      valueToSum: 0,
    );
  }

  static Future<void> logViewContent({
    required String contentId,
    required double valueToSum,
    String contentType = _foodItemType,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameViewedContent,
      parameters: {
        FacebookAppEvents.paramNameContentId: contentId,
        FacebookAppEvents.paramNameContentType: contentType,
        FacebookAppEvents.paramNameCurrency: _currency,
      },
      valueToSum: valueToSum,
    );
  }

  static Future<void> logAddToCart({
    required String contentId,
    required double valueToSum,
    String contentType = _foodItemType,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameAddedToCart,
      parameters: {
        FacebookAppEvents.paramNameContentId: contentId,
        FacebookAppEvents.paramNameContentType: contentType,
        FacebookAppEvents.paramNameCurrency: _currency,
      },
      valueToSum: valueToSum,
    );
  }

  static Future<void> logInitiateCheckout({
    required String contentId,
    required double valueToSum,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameInitiatedCheckout,
      parameters: {
        FacebookAppEvents.paramNameContentId: contentId,
        FacebookAppEvents.paramNameContentType: _foodOrderType,
        FacebookAppEvents.paramNameCurrency: _currency,
      },
      valueToSum: valueToSum,
    );
  }

  static Future<void> logAddPaymentInfo({required bool success}) {
    return logEvent(
      name: FacebookAppEvents.eventNameAddedPaymentInfo,
      parameters: {
        FacebookAppEvents.paramNamePaymentInfoAvailable: success ? '1' : '0',
        'success': success ? '1' : '0',
      },
    );
  }

  static Future<void> logFoodPurchase({
    required String orderId,
    required String contentId,
    required double valueToSum,
    String? paymentMethod,
  }) {
    return logPurchase(
      amount: valueToSum,
      currency: _currency,
      parameters: {
        FacebookAppEvents.paramNameOrderId: orderId,
        FacebookAppEvents.paramNameContentId: contentId,
        FacebookAppEvents.paramNameContentType: _foodOrderType,
        if (paymentMethod != null) 'payment_method': paymentMethod,
      },
    );
  }

  static Future<void> logRating({
    required String contentId,
    required double valueToSum,
    double maxRating = 5,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameRated,
      parameters: {
        FacebookAppEvents.paramNameContentId: contentId,
        FacebookAppEvents.paramNameContentType: _foodOrderType,
        'fb_max_rating_value': maxRating,
      },
      valueToSum: valueToSum,
    );
  }

  static Future<void> logStartTrial({
    required String orderId,
    double valueToSum = 0,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameStartTrial,
      parameters: {
        FacebookAppEvents.paramNameOrderId: orderId,
        FacebookAppEvents.paramNameContentType: 'dharfar_gold',
        FacebookAppEvents.paramNameCurrency: _currency,
      },
      valueToSum: valueToSum,
    );
  }

  static Future<void> logSubscribe({
    required String orderId,
    required double valueToSum,
  }) {
    return logEvent(
      name: FacebookAppEvents.eventNameSubscribe,
      parameters: {
        FacebookAppEvents.paramNameOrderId: orderId,
        FacebookAppEvents.paramNameContentType: 'dharfar_gold',
        FacebookAppEvents.paramNameCurrency: _currency,
      },
      valueToSum: valueToSum,
    );
  }
}
