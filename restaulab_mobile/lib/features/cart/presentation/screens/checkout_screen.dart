import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import 'package:flutter_cashfree_pg_sdk/api/cferrorresponse/cferrorresponse.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpayment/cfupi.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpayment/cfupipayment.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpayment/cfwebcheckoutpayment.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfpaymentgateway/cfpaymentgatewayservice.dart';
import 'package:flutter_cashfree_pg_sdk/api/cfsession/cfsession.dart';
import 'package:flutter_cashfree_pg_sdk/utils/cfenums.dart';
import 'package:flutter_cashfree_pg_sdk/utils/cfexceptions.dart';

import '../../../../core/theme/app_text_styles.dart';
import '../../../../core/router/app_router.dart';
import '../../../../core/services/meta_app_events_service.dart';
import '../../../../config/razorpay_config.dart';
import '../../../../core/services/location_service.dart';
import '../../../auth/presentation/providers/auth_providers.dart';
import '../../../profile/presentation/providers/gold_membership_provider.dart';
import '../../../profile/presentation/providers/profile_providers.dart';
import '../providers/cart_providers.dart';
import '../../data/repositories/cart_repository.dart';

// ─── Payment option model ─────────────────────────────────────────────────────

class _PaymentOption {
  final String id;
  final String name;
  final IconData icon;
  final String description;
  final Color accentColor;
  const _PaymentOption({
    required this.id,
    required this.name,
    required this.icon,
    required this.description,
    required this.accentColor,
  });
}

// ─── CheckoutScreen ───────────────────────────────────────────────────────────

class CheckoutScreen extends ConsumerStatefulWidget {
  final String initialPaymentMethod;
  const CheckoutScreen({super.key, this.initialPaymentMethod = 'UPI'});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen>
    with SingleTickerProviderStateMixin {
  // Checkout currently offers UPI only.
  List<_PaymentOption> get _availablePaymentOptions {
    return const [
      _PaymentOption(
        id: 'UPI',
        name: 'UPI Payment',
        icon: Icons.account_balance_outlined,
        description: 'GPay, PhonePe, Paytm & more',
        accentColor: Color(0xFF6366F1),
      ),
    ];
  }

  int _selectedPaymentIndex = 0;
  bool _isProcessing = false;
  bool _isSyncingCheckout = false;
  bool _hasSyncedCheckout = false;
  bool _orderSummaryExpanded = false;

  // Coupon
  final _couponController = TextEditingController();
  bool _isCouponLoading = false;
  String? _couponError;
  String? _appliedCouponCode;
  String? _checkoutNotice;

  // Razorpay
  Razorpay? _razorpay;
  String? _currentOrderId;
  String? _currentCashfreeOrderId;
  String? _currentOrderItemsLabel;
  String? _currentRestaurantName;
  String? _currentOrderContentId;
  double? _currentOrderTotal;
  String? _currentPaymentMethod;
  bool _paymentAttempted = false; // true once Razorpay sheet has been opened
  final CFPaymentGatewayService _cashfree = CFPaymentGatewayService();

  // Animation
  late AnimationController _animController;

  // ─── Lifecycle ──────────────────────────────────────────────────────────────

  @override
  void initState() {
    super.initState();

    // Animation controller
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _animController.forward();

    // Set up Razorpay
    try {
      _razorpay = Razorpay();
      _razorpay?.on(Razorpay.EVENT_PAYMENT_SUCCESS, _handlePaymentSuccess);
      _razorpay?.on(Razorpay.EVENT_PAYMENT_ERROR, _handlePaymentError);
      _razorpay?.on(Razorpay.EVENT_EXTERNAL_WALLET, _handleExternalWallet);
    } catch (e) {
      debugPrint('Razorpay init error: $e');
    }

    _cashfree.setCallback(_handleCashfreeVerify, _handleCashfreeError);

    // Sync coupon from cart state
    final cartState = ref.read(cartProvider);
    if (cartState.couponCode != null) {
      _appliedCouponCode = cartState.couponCode;
    }

    // Load addresses — deferred to avoid layout assertion
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _prepareCheckoutAddressAndTotals();
    });
  }

  @override
  void dispose() {
    _razorpay?.clear();
    _couponController.dispose();
    _animController.dispose();
    super.dispose();
  }

  String _formatRupees(num amount) {
    final value = amount.toDouble();
    if (value == value.roundToDouble()) {
      return '₹${value.toStringAsFixed(0)}';
    }
    return '₹${value.toStringAsFixed(2)}';
  }

  Future<void> _syncCheckoutCalculation() async {
    final cart = ref.read(cartProvider);
    final gold = ref.read(goldMembershipProvider);
    if (cart.items.isEmpty) return;

    final addr = await _getCheckoutSafeAddress();
    if (mounted) {
      setState(() => _isSyncingCheckout = true);
    }

    try {
      final repo = ref.read(cartRepositoryProvider);
      late CheckoutCalculation calculation;
      try {
        calculation = await repo.calculateCheckout(
          items: cart.items,
          addressId: addr?.id,
          couponCode: cart.couponCode,
          isGoldMember: gold.isActive,
          goldDiscountPercent: gold.benefits.extraDiscountPercent,
          goldMaxDiscount: gold.benefits.maxExtraDiscount,
          goldFreeDelivery: gold.benefits.freeDelivery,
        );
      } catch (e) {
        rethrow;
      }
      if (!mounted) return;

      ref.read(cartProvider.notifier).applyCheckoutCalculation(calculation);
      if (cart.couponCode != calculation.couponCode) {
        setState(() {
          _appliedCouponCode = calculation.couponCode;
          _couponController.text = calculation.couponCode ?? '';
          _couponError = null;
        });
      }
      if (mounted) {
        setState(() => _hasSyncedCheckout = true);
      }
    } catch (e) {
      debugPrint('Checkout calculation sync failed: $e');
      if (mounted) {
        setState(() {
          _checkoutNotice = _friendlyCheckoutError(e);
        });
      }
    } finally {
      if (mounted) {
        setState(() => _isSyncingCheckout = false);
      }
    }
  }

  Future<void> _prepareCheckoutAddressAndTotals() async {
    final addrState = ref.read(addressesNotifierProvider);
    if (addrState.addresses.isEmpty && !addrState.isLoading) {
      await ref.read(addressesNotifierProvider.notifier).loadAddresses();
    }
    await _ensureSelectedLocationSavedAsAddress();
    if (mounted) {
      await _syncCheckoutCalculation();
    }
  }

  Future<void> _ensureSelectedLocationSavedAsAddress() async {
    if (!ref.read(authNotifierProvider).isAuthenticated) return;

    final location = ref.read(selectedLocationProvider);
    if (location == null) return;

    final notifier = ref.read(addressesNotifierProvider.notifier);
    var addresses = ref.read(addressesNotifierProvider).addresses;
    final existing = _findAddressForLocation(addresses, location);

    if (existing != null) {
      if (!existing.isDefault) {
        await notifier.setDefault(existing.id);
      }
      return;
    }

    final addressText = _locationAddressLine(location);
    final city = _nonEmpty(location.city) ?? 'Service Area';
    final state = _nonEmpty(location.state) ?? 'Madhya Pradesh';
    final pincode = _validPostalCode(location.postalCode) ?? '462001';

    await notifier.addAddress(
      label: 'Current Location',
      address: addressText,
      city: city,
      stateStr: state,
      pincode: pincode,
      latitude: location.latitude,
      longitude: location.longitude,
      isDefault: true,
    );

    addresses = ref.read(addressesNotifierProvider).addresses;
    final created = _findAddressForLocation(addresses, location);
    if (created != null && !created.isDefault) {
      await notifier.setDefault(created.id);
    }
  }

  Address? _findAddressForLocation(
    List<Address> addresses,
    LocationData location,
  ) {
    final selectedAddress = _nonEmpty(location.address);
    for (final address in addresses) {
      if (address.latitude != null &&
          address.longitude != null &&
          (address.latitude! - location.latitude).abs() < 0.0002 &&
          (address.longitude! - location.longitude).abs() < 0.0002) {
        return address;
      }
      if (selectedAddress != null &&
          address.address.trim().toLowerCase() ==
              selectedAddress.trim().toLowerCase()) {
        return address;
      }
    }
    return null;
  }

  Future<Address?> _getCheckoutSafeAddress() async {
    final addrState = ref.read(addressesNotifierProvider);
    final selected =
        addrState.addresses.where((a) => a.isDefault).firstOrNull ??
        addrState.addresses.firstOrNull;
    if (selected == null) return null;
    return selected;
  }

  String _locationAddressLine(LocationData location) {
    final parts = [
      _nonEmpty(location.address),
      _nonEmpty(location.city),
    ].whereType<String>().toList();
    if (parts.isNotEmpty) return parts.join(', ');
    return 'Selected delivery location';
  }

  String? _nonEmpty(String? value) {
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }

  String? _validPostalCode(String? value) {
    final trimmed = _nonEmpty(value);
    if (trimmed == null) return null;
    if (trimmed.length < 3 || trimmed.length > 10) return null;
    return trimmed;
  }

  // ─── Razorpay handlers ──────────────────────────────────────────────────────

  void _handlePaymentSuccess(PaymentSuccessResponse response) async {
    if (_currentOrderId == null) return;
    try {
      final repo = ref.read(cartRepositoryProvider);
      await repo.verifyPayment(
        orderId: _currentOrderId!,
        razorpayPaymentId: response.paymentId ?? '',
        razorpayOrderId: response.orderId ?? '',
        razorpaySignature: response.signature ?? '',
      );
      debugPrint('RAZORPAY_FLOW: Payment verification succeeded on backend');
      if (!mounted) return;
      setState(() => _isProcessing = false);
      await _logMetaPurchase(
        orderId: _currentOrderId!,
        amount: _currentOrderTotal ?? ref.read(cartProvider).total,
        contentId: _currentOrderContentId ?? _currentOrderId!,
        paymentMethod: _currentPaymentMethod,
      );
      if (!mounted) return;
      ref.read(cartProvider.notifier).clearCart();
      context.goNamed(
        RouteNames.orderSuccess,
        pathParameters: {'orderId': _currentOrderId!},
        extra: {
          'orderItemsLabel': _currentOrderItemsLabel,
          'restaurantName': _currentRestaurantName,
        },
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _isProcessing = false);
      final cart = ref.read(cartProvider);
      context.pushNamed(
        RouteNames.paymentFailed,
        extra: {'amount': cart.total, 'orderId': _currentOrderId ?? ''},
      );
    }
  }

  void _handlePaymentError(PaymentFailureResponse response) {
    debugPrint(
      'RAZORPAY_FLOW: Payment error received - Code: ${response.code}, Message: ${response.message}',
    );
    if (!mounted) return;
    setState(() => _isProcessing = false);

    if (response.code == Razorpay.PAYMENT_CANCELLED) {
      // User dismissed the sheet — show alert and block further attempts
      _paymentAttempted =
          false; // reset so they can retry after seeing the dialog
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          title: const Text('Payment Cancelled'),
          content: const Text(
            'You cancelled the payment. Your order has not been placed.\n\nWould you like to try again or go back to your cart?',
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(ctx);
                // Go back to cart — order was not confirmed
                context.goNamed(RouteNames.cart);
              },
              child: const Text('Back to Cart'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Try Again'),
            ),
          ],
        ),
      );
      return;
    }

    // Actual payment failure
    final cart = ref.read(cartProvider);
    context.pushNamed(
      RouteNames.paymentFailed,
      extra: {'amount': cart.total, 'orderId': _currentOrderId ?? ''},
    );
  }

  void _handleExternalWallet(ExternalWalletResponse response) {
    if (!mounted) return;
    setState(() => _isProcessing = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('External wallet: ${response.walletName}')),
    );
  }

  void _handleCashfreeVerify(String cashfreeOrderId) async {
    final orderId = _currentOrderId;
    if (orderId == null) return;
    try {
      final repo = ref.read(cartRepositoryProvider);
      await repo.verifyPayment(
        orderId: orderId,
        cashfreeOrderId: cashfreeOrderId.isNotEmpty
            ? cashfreeOrderId
            : _currentCashfreeOrderId,
      );
      debugPrint('CASHFREE_FLOW: Payment verification succeeded on backend');
      if (!mounted) return;
      setState(() => _isProcessing = false);
      await _logMetaPurchase(
        orderId: orderId,
        amount: _currentOrderTotal ?? ref.read(cartProvider).total,
        contentId: _currentOrderContentId ?? orderId,
        paymentMethod: _currentPaymentMethod,
      );
      if (!mounted) return;
      ref.read(cartProvider.notifier).clearCart();
      context.goNamed(
        RouteNames.orderSuccess,
        pathParameters: {'orderId': orderId},
        extra: {
          'orderItemsLabel': _currentOrderItemsLabel,
          'restaurantName': _currentRestaurantName,
        },
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _isProcessing = false);
      final cart = ref.read(cartProvider);
      context.pushNamed(
        RouteNames.paymentFailed,
        extra: {'amount': cart.total, 'orderId': orderId},
      );
    }
  }

  void _handleCashfreeError(CFErrorResponse errorResponse, String orderId) {
    final message = errorResponse.getMessage();
    debugPrint('CASHFREE_FLOW: Payment error for $orderId - $message');
    if (!mounted) return;
    setState(() => _isProcessing = false);
    final cart = ref.read(cartProvider);
    context.pushNamed(
      RouteNames.paymentFailed,
      extra: {
        'amount': cart.total,
        'orderId': _currentOrderId ?? '',
        'reason': message?.isNotEmpty == true
            ? message
            : 'Cashfree could not start the selected UPI app. Please try another UPI app or payment method.',
      },
    );
  }

  // ─── Coupon logic ───────────────────────────────────────────────────────────

  Future<void> _applyCoupon() async {
    final code = _couponController.text.trim().toUpperCase();
    if (code.isEmpty) return;
    setState(() {
      _isCouponLoading = true;
      _couponError = null;
    });
    try {
      final cart = ref.read(cartProvider);
      final repo = ref.read(cartRepositoryProvider);
      final discount = await repo.applyCoupon(
        couponCode: code,
        subtotal: cart.subtotal,
      );
      ref
          .read(cartProvider.notifier)
          .applyCoupon(code, discountAmount: discount);
      setState(() {
        _appliedCouponCode = code;
        _isCouponLoading = false;
      });
      await _syncCheckoutCalculation();
    } catch (e) {
      setState(() {
        _couponError = e.toString().replaceFirst('Exception: ', '');
        _isCouponLoading = false;
      });
    }
  }

  void _removeCoupon() {
    ref.read(cartProvider.notifier).removeCoupon();
    setState(() {
      _appliedCouponCode = null;
      _couponError = null;
      _couponController.clear();
    });
  }

  String _friendlyCheckoutError(Object error) {
    final message = error.toString().replaceFirst('Exception: ', '');
    final lower = message.toLowerCase();
    if (lower.contains('delivery is available within')) {
      return '😔 Sorry, delivery is not available at this address yet. Please choose an address within 12 km.';
    }
    if (lower.contains('restaurant location is not configured')) {
      return '📍 Sorry, restaurant location is pending. Please ask admin to save outlet location.';
    }
    if (lower.contains('out of stock')) {
      return '😕 Some items are unavailable now. Please update cart and try again.';
    }
    if (lower.contains('cart is empty')) {
      return '🛒 Cart is empty. Please add items first.';
    }
    return '😔 Something went wrong while preparing checkout. Please try again.';
  }

  String _orderItemsLabel(CartState cart) {
    final names = cart.items
        .map((item) => item.item.name.trim())
        .where((name) => name.isNotEmpty)
        .toList();
    if (names.isEmpty) return cart.restaurantName ?? 'Your order';
    if (names.length == 1) return names.first;
    final visible = names.take(2).join(', ');
    final extraCount = names.length - 2;
    return extraCount > 0 ? '$visible +$extraCount more' : visible;
  }

  String _cartContentId(CartState cart) {
    final ids = cart.items
        .map((item) => item.item.id.trim())
        .where((id) => id.isNotEmpty)
        .toList();
    if (ids.isEmpty) return cart.restaurantId ?? 'food_order';
    return ids.join(',');
  }

  Future<void> _logMetaPurchase({
    required String orderId,
    required double amount,
    required String contentId,
    String? paymentMethod,
  }) {
    return MetaAppEventsService.logFoodPurchase(
      orderId: orderId,
      contentId: contentId.isEmpty ? orderId : contentId,
      valueToSum: amount,
      paymentMethod: paymentMethod,
    );
  }

  // ─── Place order ────────────────────────────────────────────────────────────

  Future<void> _placeOrder() async {
    if (!ref.read(authNotifierProvider).isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('You need to login to the app first')),
      );
      context.goNamed(RouteNames.login);
      return;
    }

    final addr = await _getCheckoutSafeAddress();
    if (!mounted) return;

    if (addr == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('Please add a delivery address to proceed'),
          action: SnackBarAction(
            label: 'Add',
            onPressed: () => context.pushNamed(RouteNames.addresses),
          ),
        ),
      );
      return;
    }

    setState(() => _isProcessing = true);
    try {
      final cart = ref.read(cartProvider);
      final gold = ref.read(goldMembershipProvider);
      final repo = ref.read(cartRepositoryProvider);
      final orderItemsLabel = _orderItemsLabel(cart);
      _currentOrderItemsLabel = orderItemsLabel;
      _currentRestaurantName = cart.restaurantName;
      var checkoutAddressId = addr.id;
      late CheckoutCalculation syncedCalculation;

      try {
        syncedCalculation = await repo.calculateCheckout(
          items: cart.items,
          addressId: checkoutAddressId,
          couponCode: cart.couponCode,
          isGoldMember: gold.isActive,
          goldDiscountPercent: gold.benefits.extraDiscountPercent,
          goldMaxDiscount: gold.benefits.maxExtraDiscount,
          goldFreeDelivery: gold.benefits.freeDelivery,
        );
      } catch (e) {
        rethrow;
      }
      ref
          .read(cartProvider.notifier)
          .applyCheckoutCalculation(syncedCalculation);
      final contentId = _cartContentId(cart);
      await MetaAppEventsService.logInitiateCheckout(
        contentId: contentId,
        valueToSum: syncedCalculation.total,
      );
      if (!mounted) return;
      if (cart.couponCode != syncedCalculation.couponCode) {
        setState(() {
          _appliedCouponCode = syncedCalculation.couponCode;
          _couponController.text = syncedCalculation.couponCode ?? '';
        });
      }
      final result = await repo.createOrder(
        restaurantId: cart.restaurantId ?? '',
        items: cart.items,
        addressId: checkoutAddressId.isEmpty ? null : checkoutAddressId,
        paymentMethod: _availablePaymentOptions[_selectedPaymentIndex].id,
        couponCode: syncedCalculation.couponCode,
        isGoldMember: gold.isActive,
        goldDiscountPercent: gold.benefits.extraDiscountPercent,
        goldMaxDiscount: gold.benefits.maxExtraDiscount,
        goldFreeDelivery: gold.benefits.freeDelivery,
      );
      if (!mounted) return;

      final orderId =
          result['id']?.toString() ?? result['orderId']?.toString() ?? '';
      final orderNumber = result['orderNumber']?.toString();

      final selectedMethod = _availablePaymentOptions[_selectedPaymentIndex].id;
      _currentOrderId = orderId;
      _currentOrderContentId = contentId;
      _currentPaymentMethod = selectedMethod;
      final isOnlinePayment =
          selectedMethod == 'UPI' || selectedMethod == 'CARD';
      final backendTotal =
          (result['total'] as num?)?.toDouble() ?? syncedCalculation.total;
      _currentOrderTotal = backendTotal;
      await MetaAppEventsService.logAddPaymentInfo(success: true);
      if (!mounted) return;
      final razorpayAmount =
          (result['razorpayAmount'] as num?)?.toInt() ??
          (backendTotal * 100).round();

      final cashfreeSessionId = result['cashfreePaymentSessionId']?.toString();
      final cashfreeOrderId = result['cashfreeOrderId']?.toString() ?? orderId;
      if (isOnlinePayment &&
          cashfreeSessionId != null &&
          cashfreeSessionId.isNotEmpty) {
        _currentCashfreeOrderId = cashfreeOrderId;
        final environment =
            result['cashfreeEnvironment']?.toString() == 'sandbox'
            ? CFEnvironment.SANDBOX
            : CFEnvironment.PRODUCTION;
        try {
          final session = CFSessionBuilder()
              .setEnvironment(environment)
              .setOrderId(cashfreeOrderId)
              .setPaymentSessionId(cashfreeSessionId)
              .build();
          final payment = selectedMethod == 'UPI'
              ? CFUPIPaymentBuilder()
                    .setSession(session)
                    .setUPI(
                      CFUPIBuilder()
                          .setChannel(CFUPIChannel.INTENT_WITH_UI)
                          .build(),
                    )
                    .build()
              : CFWebCheckoutPaymentBuilder().setSession(session).build();
          debugPrint(
            'CASHFREE_FLOW: Opening Cashfree ${selectedMethod == 'UPI' ? 'UPI intent' : 'web'} checkout for Order #${orderNumber ?? orderId}',
          );
          _cashfree.doPayment(payment);
          _paymentAttempted = true;
        } on CFException catch (e) {
          throw Exception(e.message);
        }
      } else if (isOnlinePayment && _razorpay != null) {
        // Open Razorpay checkout for UPI / Card
        final profile = ref.read(userProfileDisplayProvider);
        final keyId =
            result['razorpayKeyId']?.toString() ?? RazorpayConfig.keyId;
        if (keyId.isEmpty) {
          throw Exception(
            'Payment gateway configuration is missing. Please contact support.',
          );
        }
        if (!keyId.startsWith('rzp_live_')) {
          throw Exception(
            'Live Razorpay key is not configured. Please contact support.',
          );
        }

        final options = <String, dynamic>{
          'key': keyId,
          'amount': razorpayAmount,
          'currency':
              result['razorpayCurrency']?.toString() ?? RazorpayConfig.currency,
          'name': cart.restaurantName ?? 'Food4Campus Restaurant',
          'description': 'Food Order #${orderNumber ?? orderId}',
          if (result['razorpayOrderId'] != null)
            'order_id': result['razorpayOrderId'],
          'prefill': {
            'contact': (profile?.phone ?? '').isNotEmpty
                ? profile!.phone
                : '9999999999',
            'email': (profile?.email ?? '').isNotEmpty
                ? profile!.email!
                : 'test@example.com',
          },
          'theme': {'color': RazorpayConfig.themeColor},
          'retry': {'enabled': true, 'max_count': 2},
          'notes': {
            'order_id': orderId,
            if (orderNumber != null) 'order_number': orderNumber,
            'amount_rupees': backendTotal.toStringAsFixed(2),
            'merchant_name': 'Food4Campus Restaurant',
            'customer_id': profile?.id ?? 'guest',
            'type': 'food_order',
            'app_name': 'Food4Campus',
          },
        };
        debugPrint(
          'RAZORPAY_FLOW: Opening Razorpay sheet for Order #${orderNumber ?? orderId}',
        );
        _razorpay!.open(options);
        _paymentAttempted = true;
      } else if (!isOnlinePayment) {
        // Cash on Delivery — only proceed if NOT an online payment method
        await _logMetaPurchase(
          orderId: orderId,
          amount: backendTotal,
          contentId: contentId,
          paymentMethod: selectedMethod,
        );
        if (!mounted) return;
        ref.read(cartProvider.notifier).clearCart();
        setState(() => _isProcessing = false);
        context.goNamed(
          RouteNames.orderSuccess,
          pathParameters: {'orderId': orderId},
          extra: {
            'orderNumber': orderNumber,
            'restaurantName': cart.restaurantName,
            'orderItemsLabel': orderItemsLabel,
          },
        );
      } else {
        // Online payment selected but gateway could not be opened
        setState(() => _isProcessing = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'Could not initiate payment gateway. Please try again.',
            ),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _isProcessing = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Error: ${e.toString().replaceFirst("Exception: ", "")}',
          ),
          backgroundColor: Colors.red,
          duration: const Duration(seconds: 4),
        ),
      );
    }
  }

  // ─── Build ──────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final cart = ref.watch(cartProvider);
    final goldMembership = ref.watch(goldMembershipProvider);
    final addrState = ref.watch(addressesNotifierProvider);
    final selectedAddr =
        addrState.addresses.where((a) => a.isDefault).firstOrNull ??
        addrState.addresses.firstOrNull;

    final isDark = theme.brightness == Brightness.dark;
    final scaffoldBg = isDark
        ? const Color(0xFF0F0F0F)
        : const Color(0xFFF5F5F7);
    final cardBg = isDark ? const Color(0xFF1A1A1A) : Colors.white;
    final accentGreen = const Color(0xFF22C55E);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(cartProvider.notifier).syncGoldMembership(goldMembership);
    });

    // ── Empty cart guard ────────────────────────────────────────────────────
    if (cart.isEmpty) {
      return Scaffold(
        backgroundColor: scaffoldBg,
        appBar: _buildAppBar(cardBg, theme),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 100.w,
                height: 100.w,
                decoration: BoxDecoration(
                  color: isDark
                      ? Colors.white.withValues(alpha: 0.04)
                      : Colors.grey.shade100,
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.shopping_cart_outlined,
                  size: 48.w,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.2),
                ),
              ),
              SizedBox(height: 20.h),
              Text(
                'Your cart is empty',
                style: AppTextStyles.titleMedium().copyWith(
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 8.h),
              Text(
                'Go back to add some delicious items!',
                style: AppTextStyles.bodyMedium(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
              SizedBox(height: 24.h),
              ElevatedButton.icon(
                onPressed: () => context.pop(),
                icon: const Icon(Icons.arrow_back),
                label: const Text('Back to Menu'),
                style: ElevatedButton.styleFrom(
                  padding: EdgeInsets.symmetric(
                    horizontal: 24.w,
                    vertical: 12.h,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12.r),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    // ── Main checkout scaffold ──────────────────────────────────────────────
    return Scaffold(
      backgroundColor: scaffoldBg,
      appBar: _buildAppBar(cardBg, theme),
      bottomNavigationBar: _buildBottomBar(
        cart,
        theme,
        cardBg,
        isDark,
        accentGreen,
        _isSyncingCheckout || !_hasSyncedCheckout,
      ),
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          SliverPadding(
            padding: EdgeInsets.fromLTRB(16.w, 20.h, 16.w, 32.h),
            sliver: SliverList(
              delegate: SliverChildListDelegate.fixed([
                // ── Step 1: Delivery Address ──────────────────────────────
                _stepHeader(
                  1,
                  'Delivery Address',
                  Icons.location_on_outlined,
                  theme,
                ),
                SizedBox(height: 10.h),
                _addressCard(
                  selectedAddr,
                  addrState.isLoading,
                  theme,
                  cardBg,
                  isDark,
                ),
                if (_checkoutNotice != null) ...[
                  SizedBox(height: 12.h),
                  _checkoutNoticeCard(theme, isDark),
                ],
                SizedBox(height: 28.h),

                // ── Step 2: Order Summary ─────────────────────────────────
                _stepHeader(
                  2,
                  'Order Summary',
                  Icons.receipt_long_outlined,
                  theme,
                ),
                SizedBox(height: 10.h),
                _orderSummaryCard(cart, theme, cardBg, isDark),
                SizedBox(height: 28.h),

                // ── Step 3: Offers & Coupons ──────────────────────────────
                _stepHeader(
                  3,
                  'Offers & Benefits',
                  Icons.local_offer_outlined,
                  theme,
                ),
                SizedBox(height: 10.h),
                _couponCard(cart, theme, cardBg, isDark),
                SizedBox(height: 28.h),

                // ── Step 4: Payment Method ────────────────────────────────
                _stepHeader(4, 'Payment Method', Icons.payment_outlined, theme),
                SizedBox(height: 10.h),
                _paymentCard(theme, cardBg, isDark),
                SizedBox(height: 28.h),

                // ── Step 5: Bill Details ──────────────────────────────────
                _stepHeader(5, 'Bill Details', Icons.receipt_outlined, theme),
                SizedBox(height: 10.h),
                _billCard(cart, theme, cardBg, isDark, accentGreen),

                // ── Cancellation policy ───────────────────────────────────
                Padding(
                  padding: EdgeInsets.symmetric(
                    vertical: 24.h,
                    horizontal: 8.w,
                  ),
                  child: Text(
                    'Review your order and address details to avoid cancellations. '
                    'If you cancel within 60 seconds of placing your order, a 100% refund will be issued. '
                    'No refund for cancellations made after 60 seconds.',
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  // ─── AppBar ──────────────────────────────────────────────────────────────

  PreferredSizeWidget _buildAppBar(Color cardBg, ThemeData theme) {
    return AppBar(
      title: Text(
        'Checkout',
        style: AppTextStyles.titleLarge().copyWith(fontWeight: FontWeight.bold),
      ),
      backgroundColor: cardBg,
      elevation: 0,
      surfaceTintColor: Colors.transparent,
      centerTitle: true,
    );
  }

  // ─── Bottom bar ──────────────────────────────────────────────────────────

  Widget _buildBottomBar(
    dynamic cart,
    ThemeData theme,
    Color cardBg,
    bool isDark,
    Color accentGreen,
    bool isCalculatingTotal,
  ) {
    return Container(
      decoration: BoxDecoration(
        color: cardBg,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.08),
            blurRadius: 24,
            offset: const Offset(0, -6),
          ),
        ],
      ),
      child: SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: 20.w, vertical: 14.h),
          child: Row(
            children: [
              // Price display
              Expanded(
                flex: 2,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isCalculatingTotal
                          ? 'Calculating'
                          : _formatRupees(cart.total),
                      style: AppTextStyles.titleLarge().copyWith(
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      'TOTAL',
                      style: AppTextStyles.labelSmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.4,
                        ),
                      ).copyWith(letterSpacing: 1.2),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 12.w),
              // Place order button
              Expanded(
                flex: 3,
                child: SizedBox(
                  height: 54.h,
                  child: ElevatedButton(
                    onPressed:
                        _isProcessing || _paymentAttempted || isCalculatingTotal
                        ? null
                        : _placeOrder,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: accentGreen,
                      foregroundColor: Colors.white,
                      disabledBackgroundColor: accentGreen.withValues(
                        alpha: 0.5,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16.r),
                      ),
                      elevation: 0,
                    ),
                    child: _isProcessing
                        ? SizedBox(
                            width: 22.w,
                            height: 22.w,
                            child: const CircularProgressIndicator(
                              color: Colors.white,
                              strokeWidth: 2.5,
                            ),
                          )
                        : Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                isCalculatingTotal
                                    ? 'Calculating bill'
                                    : 'Place Order',
                                style: AppTextStyles.titleMedium().copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                ),
                              ),
                              SizedBox(width: 8.w),
                              Container(
                                padding: EdgeInsets.all(4.w),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.2),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.arrow_forward_rounded,
                                  color: Colors.white,
                                  size: 16.w,
                                ),
                              ),
                            ],
                          ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ─── Step header ─────────────────────────────────────────────────────────

  Widget _stepHeader(int step, String title, IconData icon, ThemeData theme) {
    return Row(
      children: [
        Container(
          width: 28.w,
          height: 28.w,
          decoration: BoxDecoration(
            color: theme.primaryColor,
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Text(
              '$step',
              style: TextStyle(
                fontSize: 13.sp,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
          ),
        ),
        SizedBox(width: 10.w),
        Icon(
          icon,
          size: 20.w,
          color: theme.colorScheme.onSurface.withValues(alpha: 0.7),
        ),
        SizedBox(width: 8.w),
        Text(
          title,
          style: AppTextStyles.titleMedium().copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: 0.3,
          ),
        ),
      ],
    );
  }

  // ─── Card wrapper ─────────────────────────────────────────────────────────

  Widget _card({
    required Widget child,
    required Color cardBg,
    required bool isDark,
  }) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: cardBg,
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(
          color: isDark
              ? Colors.white.withValues(alpha: 0.06)
              : Colors.grey.shade200,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.15 : 0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: child,
    );
  }

  // ─── Address card ────────────────────────────────────────────────────────

  Widget _addressCard(
    dynamic addr,
    bool isLoading,
    ThemeData theme,
    Color cardBg,
    bool isDark,
  ) {
    return _card(
      cardBg: cardBg,
      isDark: isDark,
      child: Padding(
        padding: EdgeInsets.all(16.w),
        child: isLoading
            ? const Center(
                child: Padding(
                  padding: EdgeInsets.all(12),
                  child: CircularProgressIndicator(strokeWidth: 2.5),
                ),
              )
            : addr != null
            ? Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(11.w),
                    decoration: BoxDecoration(
                      color: theme.primaryColor.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      (addr.label as String).toLowerCase() == 'home'
                          ? Icons.home_rounded
                          : (addr.label as String).toLowerCase() == 'work'
                          ? Icons.business_rounded
                          : Icons.location_on_rounded,
                      color: theme.primaryColor,
                      size: 22.w,
                    ),
                  ),
                  SizedBox(width: 14.w),
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              addr.label as String,
                              style: AppTextStyles.titleSmall().copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            if (addr.isDefault as bool) ...[
                              SizedBox(width: 8.w),
                              Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 8.w,
                                  vertical: 2.h,
                                ),
                                decoration: BoxDecoration(
                                  color: theme.primaryColor.withValues(
                                    alpha: 0.1,
                                  ),
                                  borderRadius: BorderRadius.circular(6.r),
                                ),
                                child: Text(
                                  'Default',
                                  style: AppTextStyles.overline(
                                    color: theme.primaryColor,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        SizedBox(height: 4.h),
                        Text(
                          addr.fullAddress as String,
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.55,
                            ),
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: () => context.pushNamed(RouteNames.addresses),
                      borderRadius: BorderRadius.circular(8.r),
                      child: Padding(
                        padding: EdgeInsets.all(8.w),
                        child: Text(
                          'Change',
                          style: AppTextStyles.labelMedium(
                            color: theme.primaryColor,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              )
            : SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () => context.pushNamed(RouteNames.addresses),
                  icon: const Icon(Icons.add_location_alt_rounded),
                  label: const Text('Add Delivery Address'),
                  style: OutlinedButton.styleFrom(
                    padding: EdgeInsets.symmetric(vertical: 14.h),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12.r),
                    ),
                  ),
                ),
              ),
      ),
    );
  }

  // ─── Order summary card (collapsible) ────────────────────────────────────

  Widget _orderSummaryCard(
    dynamic cart,
    ThemeData theme,
    Color cardBg,
    bool isDark,
  ) {
    final items = cart.items as List;
    final itemCount = items.fold<int>(0, (s, i) => s + (i.quantity as int));

    return _card(
      cardBg: cardBg,
      isDark: isDark,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Header — tap to expand/collapse
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () => setState(
                () => _orderSummaryExpanded = !_orderSummaryExpanded,
              ),
              borderRadius: BorderRadius.circular(20.r),
              child: Padding(
                padding: EdgeInsets.all(16.w),
                child: Row(
                  children: [
                    Icon(
                      Icons.storefront_rounded,
                      color: theme.primaryColor,
                      size: 20.w,
                    ),
                    SizedBox(width: 10.w),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            cart.restaurantName ?? 'Restaurant',
                            style: AppTextStyles.titleSmall().copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          SizedBox(height: 2.h),
                          Text(
                            '$itemCount ${itemCount == 1 ? 'item' : 'items'} • ₹${cart.subtotal.toInt()}',
                            style: AppTextStyles.bodySmall(
                              color: theme.colorScheme.onSurface.withValues(
                                alpha: 0.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    AnimatedRotation(
                      duration: const Duration(milliseconds: 200),
                      turns: _orderSummaryExpanded ? 0.5 : 0,
                      child: Icon(
                        Icons.keyboard_arrow_down_rounded,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.4,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Expanded items list
          AnimatedCrossFade(
            duration: const Duration(milliseconds: 250),
            crossFadeState: _orderSummaryExpanded
                ? CrossFadeState.showSecond
                : CrossFadeState.showFirst,
            firstChild: const SizedBox.shrink(),
            secondChild: Column(
              children: [
                Divider(
                  height: 1,
                  indent: 16.w,
                  endIndent: 16.w,
                  color: theme.dividerColor.withValues(alpha: 0.3),
                ),
                Padding(
                  padding: EdgeInsets.fromLTRB(16.w, 12.h, 16.w, 16.h),
                  child: Column(
                    children: [
                      for (final item in items)
                        Padding(
                          padding: EdgeInsets.only(bottom: 10.h),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Veg/Non-veg
                              Container(
                                width: 14.w,
                                height: 14.w,
                                decoration: BoxDecoration(
                                  border: Border.all(
                                    color: item.item.isVeg
                                        ? const Color(0xFF22C55E)
                                        : const Color(0xFFEF4444),
                                    width: 1.5,
                                  ),
                                  borderRadius: BorderRadius.circular(3.r),
                                ),
                                child: Center(
                                  child: Container(
                                    width: 6.w,
                                    height: 6.w,
                                    decoration: BoxDecoration(
                                      color: item.item.isVeg
                                          ? const Color(0xFF22C55E)
                                          : const Color(0xFFEF4444),
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(width: 10.w),
                              Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 7.w,
                                  vertical: 3.h,
                                ),
                                decoration: BoxDecoration(
                                  color: theme.primaryColor.withValues(
                                    alpha: 0.1,
                                  ),
                                  borderRadius: BorderRadius.circular(6.r),
                                ),
                                child: Text(
                                  '${item.quantity}x',
                                  style: AppTextStyles.labelSmall(
                                    color: theme.primaryColor,
                                  ).copyWith(fontWeight: FontWeight.bold),
                                ),
                              ),
                              SizedBox(width: 10.w),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.item.name,
                                      style: AppTextStyles.bodyMedium(),
                                    ),
                                    if ((item.addons as List).isNotEmpty) ...[
                                      SizedBox(height: 4.h),
                                      Text(
                                        'Add-ons: ${item.addons.map((addon) => addon.name).join(', ')}',
                                        style: AppTextStyles.bodySmall(
                                          color: theme.colorScheme.onSurface
                                              .withValues(alpha: 0.55),
                                        ),
                                      ),
                                    ],
                                    if ((item.specialInstructions as String?)
                                            ?.isNotEmpty ==
                                        true) ...[
                                      SizedBox(height: 4.h),
                                      Text(
                                        item.specialInstructions as String,
                                        style: AppTextStyles.bodySmall(
                                          color: theme.colorScheme.onSurface
                                              .withValues(alpha: 0.45),
                                        ).copyWith(fontStyle: FontStyle.italic),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                              Text(
                                '₹${item.totalPrice.toInt()}',
                                style: AppTextStyles.bodyMedium().copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ─── Coupon card ─────────────────────────────────────────────────────────

  Widget _couponCard(dynamic cart, ThemeData theme, Color cardBg, bool isDark) {
    final couponsAsync = ref.watch(availableCouponsProvider);

    return _card(
      cardBg: cardBg,
      isDark: isDark,
      child: Padding(
        padding: EdgeInsets.all(16.w),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _goldBenefitsTile(theme, isDark),
            SizedBox(height: 12.h),
            if (_appliedCouponCode != null)
              Container(
                padding: EdgeInsets.all(14.w),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      const Color(0xFF22C55E).withValues(alpha: 0.08),
                      const Color(0xFF22C55E).withValues(alpha: 0.03),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(14.r),
                  border: Border.all(
                    color: const Color(0xFF22C55E).withValues(alpha: 0.25),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: EdgeInsets.all(8.w),
                      decoration: BoxDecoration(
                        color: const Color(0xFF22C55E).withValues(alpha: 0.15),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.check_rounded,
                        color: Colors.green.shade700,
                        size: 18.w,
                      ),
                    ),
                    SizedBox(width: 12.w),
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$_appliedCouponCode applied!',
                            style: AppTextStyles.titleSmall().copyWith(
                              fontWeight: FontWeight.bold,
                              color: Colors.green.shade700,
                            ),
                          ),
                          SizedBox(height: 2.h),
                          Text(
                            'You saved ₹${cart.discount.toInt()} on this order',
                            style: AppTextStyles.bodySmall(
                              color: Colors.green.shade600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Material(
                      color: Colors.transparent,
                      child: InkWell(
                        onTap: _removeCoupon,
                        borderRadius: BorderRadius.circular(20.r),
                        child: Padding(
                          padding: EdgeInsets.all(8.w),
                          child: Icon(
                            Icons.close_rounded,
                            color: Colors.green.shade700,
                            size: 20.w,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              )
            else
              Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _availableCouponsTile(theme, isDark, couponsAsync),
                  SizedBox(height: 12.h),
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          decoration: BoxDecoration(
                            color: isDark
                                ? Colors.white.withValues(alpha: 0.04)
                                : Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(14.r),
                            border: Border.all(
                              color: isDark
                                  ? Colors.white.withValues(alpha: 0.08)
                                  : Colors.grey.shade300,
                            ),
                          ),
                          child: TextField(
                            controller: _couponController,
                            textCapitalization: TextCapitalization.characters,
                            decoration: InputDecoration(
                              hintText: 'Enter coupon code',
                              hintStyle: AppTextStyles.bodyMedium(
                                color: theme.colorScheme.onSurface.withValues(
                                  alpha: 0.35,
                                ),
                              ),
                              prefixIcon: Icon(
                                Icons.local_offer_outlined,
                                color: theme.primaryColor,
                                size: 20.w,
                              ),
                              contentPadding: EdgeInsets.symmetric(
                                horizontal: 16.w,
                                vertical: 10.h,
                              ),
                              border: InputBorder.none,
                            ),
                            style: AppTextStyles.bodyMedium().copyWith(
                              fontWeight: FontWeight.bold,
                              letterSpacing: 1.2,
                            ),
                            onSubmitted: (_) => _applyCoupon(),
                          ),
                        ),
                      ),
                      SizedBox(width: 10.w),
                      ElevatedButton(
                        onPressed: _isCouponLoading ? null : _applyCoupon,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: theme.primaryColor,
                          foregroundColor: Colors.white,
                          minimumSize: Size(72.w, 44.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14.r),
                          ),
                          elevation: 0,
                        ),
                        child: _isCouponLoading
                            ? SizedBox(
                                width: 18.w,
                                height: 18.w,
                                child: const CircularProgressIndicator(
                                  color: Colors.white,
                                  strokeWidth: 2,
                                ),
                              )
                            : Text(
                                'APPLY',
                                style: AppTextStyles.labelLarge().copyWith(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.8,
                                ),
                              ),
                      ),
                    ],
                  ),
                ],
              ),
            if (_couponError != null) ...[
              SizedBox(height: 10.h),
              Container(
                padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 8.h),
                decoration: BoxDecoration(
                  color: Colors.red.withValues(alpha: 0.06),
                  borderRadius: BorderRadius.circular(10.r),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.error_outline_rounded,
                      color: Colors.red.shade400,
                      size: 16.w,
                    ),
                    SizedBox(width: 8.w),
                    Expanded(
                      child: Text(
                        _couponError!,
                        style: AppTextStyles.bodySmall(
                          color: Colors.red.shade600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _availableCouponsTile(
    ThemeData theme,
    bool isDark,
    AsyncValue<List<Coupon>> couponsAsync,
  ) {
    final cart = ref.watch(cartProvider);
    final coupons = couponsAsync.valueOrNull ?? const <Coupon>[];
    final applicableCoupons = coupons.where((coupon) => coupon.isApplicable);
    final bestCoupon = applicableCoupons.isNotEmpty
        ? applicableCoupons.reduce((best, coupon) {
            final bestDiscount = _estimatedCouponDiscount(best, cart.subtotal);
            final currentDiscount = _estimatedCouponDiscount(
              coupon,
              cart.subtotal,
            );
            return currentDiscount > bestDiscount ? coupon : best;
          })
        : coupons.firstOrNull;

    String subtitle;
    if (couponsAsync.isLoading && coupons.isEmpty) {
      subtitle = 'Finding offers for your cart...';
    } else if (bestCoupon == null) {
      subtitle = 'Tap to check active restaurant offers';
    } else if (bestCoupon.isApplicable) {
      final saving = _estimatedCouponDiscount(bestCoupon, cart.subtotal);
      subtitle = saving > 0
          ? 'Save ₹${saving.toStringAsFixed(0)} with ${bestCoupon.code}'
          : 'Apply ${bestCoupon.code} on this order';
    } else if (bestCoupon.remainingAmount > 0) {
      subtitle =
          'Add ₹${bestCoupon.remainingAmount.toStringAsFixed(0)} more to unlock';
    } else {
      subtitle =
          'View ${coupons.length} restaurant coupon${coupons.length == 1 ? '' : 's'}';
    }

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () async {
          await context.pushNamed(RouteNames.coupons);
          if (!mounted) return;
          await _syncCheckoutCalculation();
          if (!mounted) return;
          final updatedCart = ref.read(cartProvider);
          setState(() {
            _appliedCouponCode = updatedCart.couponCode;
            _couponError = null;
            _couponController.text = updatedCart.couponCode ?? '';
          });
        },
        borderRadius: BorderRadius.circular(14.r),
        child: Container(
          padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 11.h),
          decoration: BoxDecoration(
            color: isDark
                ? Colors.white.withValues(alpha: 0.04)
                : const Color(0xFFFFF7ED),
            borderRadius: BorderRadius.circular(14.r),
            border: Border.all(
              color: theme.primaryColor.withValues(alpha: 0.18),
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 34.w,
                height: 34.w,
                decoration: BoxDecoration(
                  color: theme.primaryColor.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.local_offer_rounded,
                  color: theme.primaryColor,
                  size: 18.sp,
                ),
              ),
              SizedBox(width: 10.w),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Available coupons',
                      style: AppTextStyles.titleSmall().copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    SizedBox(height: 2.h),
                    Text(
                      subtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.bodySmall(
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.6,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: 8.w),
              Text(
                'VIEW',
                style: AppTextStyles.labelMedium(
                  color: theme.primaryColor,
                ).copyWith(fontWeight: FontWeight.w800),
              ),
              SizedBox(width: 4.w),
              Icon(
                Icons.chevron_right_rounded,
                color: theme.primaryColor,
                size: 20.sp,
              ),
            ],
          ),
        ),
      ),
    );
  }

  double _estimatedCouponDiscount(Coupon coupon, double cartTotal) {
    if (coupon.type == 'percentage') {
      final discount = (cartTotal * coupon.value) / 100;
      return coupon.maxDiscount != null && discount > coupon.maxDiscount!
          ? coupon.maxDiscount!
          : discount;
    }

    return coupon.value > cartTotal ? cartTotal : coupon.value;
  }

  Widget _checkoutNoticeCard(ThemeData theme, bool isDark) {
    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: Colors.orange.withValues(alpha: isDark ? 0.14 : 0.10),
        borderRadius: BorderRadius.circular(16.r),
        border: Border.all(color: Colors.orange.withValues(alpha: 0.28)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            Icons.info_outline_rounded,
            color: Colors.orange.shade700,
            size: 20.w,
          ),
          SizedBox(width: 10.w),
          Expanded(
            child: Text(
              _checkoutNotice!,
              style: AppTextStyles.bodySmall(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.76),
              ).copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _goldBenefitsTile(ThemeData theme, bool isDark) {
    final gold = ref.watch(goldMembershipProvider);
    final cart = ref.watch(cartProvider);

    return Container(
      padding: EdgeInsets.all(14.w),
      decoration: BoxDecoration(
        color: gold.isActive
            ? const Color(0xFFFFD700).withValues(alpha: isDark ? 0.12 : 0.18)
            : isDark
            ? Colors.white.withValues(alpha: 0.04)
            : Colors.grey.shade50,
        borderRadius: BorderRadius.circular(14.r),
        border: Border.all(
          color: gold.isActive
              ? const Color(0xFFF59E0B).withValues(alpha: 0.35)
              : isDark
              ? Colors.white.withValues(alpha: 0.08)
              : Colors.grey.shade200,
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(9.w),
            decoration: BoxDecoration(
              color: Colors.black.withValues(alpha: 0.85),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.workspace_premium,
              color: const Color(0xFFFFD700),
              size: 18.w,
            ),
          ),
          SizedBox(width: 12.w),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  gold.isActive ? 'Food4Campus Gold applied' : 'Food4Campus Gold',
                  style: AppTextStyles.titleSmall().copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                SizedBox(height: 2.h),
                Text(
                  gold.isActive
                      ? 'Saved ₹${cart.goldDiscount.toInt()} extra + ₹${cart.goldDeliveryFeeWaiver.toInt()} delivery'
                      : '${gold.benefits.extraDiscountPercent.toInt()}% extra discount up to ₹${gold.benefits.maxExtraDiscount.toInt()} + free delivery',
                  style: AppTextStyles.bodySmall(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.58),
                  ),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: () => context.goNamed(RouteNames.profile),
            child: Text(gold.isActive ? 'Manage' : 'Account'),
          ),
        ],
      ),
    );
  }

  // ─── Payment card ────────────────────────────────────────────────────────

  Widget _paymentCard(ThemeData theme, Color cardBg, bool isDark) {
    final options = _availablePaymentOptions;
    return _card(
      cardBg: cardBg,
      isDark: isDark,
      child: Padding(
        padding: EdgeInsets.all(12.w),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: List.generate(options.length, (i) {
            final opt = options[i];
            final sel = _selectedPaymentIndex == i;
            return Padding(
              padding: EdgeInsets.only(
                bottom: i < options.length - 1 ? 8.h : 0,
              ),
              child: Material(
                color: sel
                    ? opt.accentColor.withValues(alpha: isDark ? 0.08 : 0.04)
                    : Colors.transparent,
                borderRadius: BorderRadius.circular(14.r),
                child: InkWell(
                  onTap: () => setState(() => _selectedPaymentIndex = 0),
                  borderRadius: BorderRadius.circular(14.r),
                  child: Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 14.w,
                      vertical: 14.h,
                    ),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14.r),
                      border: Border.all(
                        color: sel
                            ? opt.accentColor.withValues(alpha: 0.4)
                            : isDark
                            ? Colors.white.withValues(alpha: 0.06)
                            : Colors.grey.shade200,
                        width: sel ? 1.5 : 1,
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: EdgeInsets.all(10.w),
                          decoration: BoxDecoration(
                            color: sel
                                ? opt.accentColor.withValues(alpha: 0.15)
                                : isDark
                                ? Colors.white.withValues(alpha: 0.05)
                                : Colors.grey.shade100,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            opt.icon,
                            color: sel
                                ? opt.accentColor
                                : theme.colorScheme.onSurface.withValues(
                                    alpha: 0.5,
                                  ),
                            size: 22.w,
                          ),
                        ),
                        SizedBox(width: 14.w),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                opt.name,
                                style: AppTextStyles.titleSmall().copyWith(
                                  fontWeight: sel
                                      ? FontWeight.bold
                                      : FontWeight.w500,
                                ),
                              ),
                              SizedBox(height: 2.h),
                              Text(
                                opt.description,
                                style: AppTextStyles.bodySmall(
                                  color: theme.colorScheme.onSurface.withValues(
                                    alpha: 0.5,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          width: 22.w,
                          height: 22.w,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: sel ? opt.accentColor : Colors.transparent,
                            border: Border.all(
                              color: sel
                                  ? opt.accentColor
                                  : theme.colorScheme.onSurface.withValues(
                                      alpha: 0.2,
                                    ),
                              width: sel ? 2 : 1.5,
                            ),
                          ),
                          child: sel
                              ? Icon(
                                  Icons.check_rounded,
                                  color: Colors.white,
                                  size: 14.w,
                                )
                              : null,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    );
  }

  // ─── Bill card ───────────────────────────────────────────────────────────

  Widget _billCard(
    dynamic cart,
    ThemeData theme,
    Color cardBg,
    bool isDark,
    Color accentGreen,
  ) {
    return _card(
      cardBg: cardBg,
      isDark: isDark,
      child: Padding(
        padding: EdgeInsets.all(20.w),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _billRow('Item Total', _formatRupees(cart.subtotal), theme),
            if (cart.deliveryFee > 0)
              _billRow('Delivery Fee', _formatRupees(cart.deliveryFee), theme),
            if (cart.packagingFee > 0)
              _billRow(
                'Packaging Fee',
                _formatRupees(cart.packagingFee),
                theme,
              ),
            if (cart.discount > 0)
              _billRow(
                'Coupon Discount',
                '-${_formatRupees(cart.discount)}',
                theme,
                valueColor: accentGreen,
              ),
            if (cart.goldDiscount > 0)
              _billRow(
                'Food4Campus Gold Extra Discount',
                '-${_formatRupees(cart.goldDiscount)}',
                theme,
                valueColor: accentGreen,
              ),
            if (cart.goldDeliveryFeeWaiver > 0)
              _billRow(
                'Food4Campus Gold Free Delivery',
                '-${_formatRupees(cart.goldDeliveryFeeWaiver)}',
                theme,
                valueColor: accentGreen,
              ),
            if (cart.tax > 0)
              _billRow('Taxes & Charges', _formatRupees(cart.tax), theme),
            Padding(
              padding: EdgeInsets.symmetric(vertical: 14.h),
              child: Container(
                height: 1,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.transparent,
                      theme.dividerColor.withValues(alpha: 0.5),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'To Pay',
                  style: AppTextStyles.titleMedium().copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Container(
                  padding: EdgeInsets.symmetric(
                    horizontal: 14.w,
                    vertical: 6.h,
                  ),
                  decoration: BoxDecoration(
                    color: accentGreen.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10.r),
                  ),
                  child: Text(
                    _formatRupees(cart.total),
                    style: AppTextStyles.titleLarge().copyWith(
                      fontWeight: FontWeight.w900,
                      color: accentGreen,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _billRow(
    String label,
    String value,
    ThemeData theme, {
    Color? valueColor,
  }) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 6.h),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: AppTextStyles.bodyMedium(
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          Text(
            value,
            style: AppTextStyles.bodyMedium(
              color: valueColor ?? theme.colorScheme.onSurface,
            ).copyWith(fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }
}
