/// Razorpay configuration
class RazorpayConfig {
  RazorpayConfig._();

  static const String keyId = String.fromEnvironment(
    'RAZORPAY_KEY_ID',
    defaultValue: 'rzp_live_SRXm0XYeun4pGn',
  );

  static bool get isLiveKey => keyId.startsWith('rzp_live_');

  // Secret is NEVER used on the client -- only on the backend for order
  // creation, webhook validation, and signature verification.
  // static const String keySecret = '...';

  static const String currency = 'INR';
  static const String themeColor = '#EE8C2B';
}
