import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Deep Link Service Provider
final deepLinkServiceProvider = Provider<DeepLinkService>((ref) {
  return DeepLinkService();
});

/// Deep Link Types
enum DeepLinkType {
  restaurant,
  menuItem,
  order,
  orderTracking,
  profile,
  promotion,
  referral,
  unknown,
}

/// Deep Link Data
class DeepLinkData {
  final DeepLinkType type;
  final String? id;
  final Map<String, String> params;
  final String originalUri;

  const DeepLinkData({
    required this.type,
    this.id,
    this.params = const {},
    required this.originalUri,
  });

  @override
  String toString() => 'DeepLinkData(type: $type, id: $id, params: $params)';
}

/// Deep Link Service - Handles app links and universal links
class DeepLinkService {
  // App scheme for deep links
  static const String appScheme = 'dharfar';

  // Universal link domains
  static const List<String> universalLinkDomains = [
    'dharfar.com',
    'www.dharfar.com',
    'restaurant.dharfar.com',
  ];

  /// Initialize deep link handling
  Future<void> initialize({required Function(DeepLinkData) onDeepLink}) async {
    // TODO: Initialize uni_links or app_links package
    // Handle initial link (app opened from link)
    // await _handleInitialLink(onDeepLink);

    // Listen for incoming links
    // _linkStream = uniLinks.linkStream.listen((String? link) {
    //   if (link != null) {
    //     final data = parseDeepLink(link);
    //     onDeepLink(data);
    //   }
    // });

    debugPrint('DeepLinkService initialized');
  }

  /// Parse deep link URI to DeepLinkData
  DeepLinkData parseDeepLink(String uri) {
    try {
      final parsedUri = Uri.parse(uri);
      final normalizedSegments = <String>[
        if (parsedUri.scheme == appScheme && parsedUri.host.isNotEmpty)
          parsedUri.host,
        ...parsedUri.pathSegments,
      ];
      final queryParams = parsedUri.queryParameters;

      // Handle different URL patterns
      if (normalizedSegments.isEmpty) {
        return DeepLinkData(type: DeepLinkType.unknown, originalUri: uri);
      }

      final firstSegment = normalizedSegments.first.toLowerCase();

      switch (firstSegment) {
        case 'restaurant':
        case 'r':
          return DeepLinkData(
            type: DeepLinkType.restaurant,
            id: normalizedSegments.length > 1 ? normalizedSegments[1] : null,
            params: queryParams,
            originalUri: uri,
          );

        case 'menu':
        case 'item':
        case 'i':
          return DeepLinkData(
            type: DeepLinkType.menuItem,
            id: normalizedSegments.length > 1 ? normalizedSegments[1] : null,
            params: queryParams,
            originalUri: uri,
          );

        case 'order':
        case 'o':
          return DeepLinkData(
            type: DeepLinkType.order,
            id: normalizedSegments.length > 1 ? normalizedSegments[1] : null,
            params: queryParams,
            originalUri: uri,
          );

        case 'track':
        case 'tracking':
          return DeepLinkData(
            type: DeepLinkType.orderTracking,
            id: normalizedSegments.length > 1 ? normalizedSegments[1] : null,
            params: queryParams,
            originalUri: uri,
          );

        case 'profile':
        case 'account':
          return DeepLinkData(
            type: DeepLinkType.profile,
            params: queryParams,
            originalUri: uri,
          );

        case 'promo':
        case 'promotion':
        case 'offer':
          return DeepLinkData(
            type: DeepLinkType.promotion,
            id: normalizedSegments.length > 1
                ? normalizedSegments[1]
                : queryParams['code'],
            params: queryParams,
            originalUri: uri,
          );

        case 'refer':
        case 'referral':
        case 'invite':
          return DeepLinkData(
            type: DeepLinkType.referral,
            id: normalizedSegments.length > 1
                ? normalizedSegments[1]
                : queryParams['code'],
            params: queryParams,
            originalUri: uri,
          );

        default:
          return DeepLinkData(
            type: DeepLinkType.unknown,
            params: queryParams,
            originalUri: uri,
          );
      }
    } catch (e) {
      debugPrint('Error parsing deep link: $e');
      return DeepLinkData(type: DeepLinkType.unknown, originalUri: uri);
    }
  }

  /// Generate a deep link URL
  String generateDeepLink({
    required DeepLinkType type,
    String? id,
    Map<String, String>? params,
    bool useUniversalLink = true,
  }) {
    final baseUrl = useUniversalLink
        ? 'https://${universalLinkDomains.first}'
        : '$appScheme://';

    String path;
    switch (type) {
      case DeepLinkType.restaurant:
        path = 'restaurant${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.menuItem:
        path = 'item${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.order:
        path = 'order${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.orderTracking:
        path = 'track${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.profile:
        path = 'profile';
        break;
      case DeepLinkType.promotion:
        path = 'promo${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.referral:
        path = 'refer${id != null ? '/$id' : ''}';
        break;
      case DeepLinkType.unknown:
        path = '';
        break;
    }

    final uri = Uri.parse('$baseUrl/$path');
    if (params != null && params.isNotEmpty) {
      return uri.replace(queryParameters: params).toString();
    }
    return uri.toString();
  }

  /// Check if a URL is a valid deep link for this app
  bool isValidDeepLink(String url) {
    try {
      final uri = Uri.parse(url);

      // Check app scheme
      if (uri.scheme == appScheme) {
        return true;
      }

      // Check universal link domains
      if (uri.scheme == 'https' && universalLinkDomains.contains(uri.host)) {
        return true;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  /// Handle deep link navigation
  String? getRouteForDeepLink(DeepLinkData data) {
    switch (data.type) {
      case DeepLinkType.restaurant:
        if (data.id != null) {
          return '/restaurant/${data.id}';
        }
        return '/home';

      case DeepLinkType.menuItem:
        if (data.id != null) {
          final restaurantId = data.params['restaurant'];
          if (restaurantId != null) {
            return '/restaurant/$restaurantId?item=${data.id}';
          }
        }
        return '/home';

      case DeepLinkType.order:
        if (data.id != null) {
          return '/orders/${data.id}';
        }
        return '/orders';

      case DeepLinkType.orderTracking:
        if (data.id != null) {
          return '/orders/${data.id}/track';
        }
        return '/orders';

      case DeepLinkType.profile:
        return '/profile';

      case DeepLinkType.promotion:
        // Could navigate to specific promo or apply code
        return '/home?promo=${data.id}';

      case DeepLinkType.referral:
        // Store referral code and navigate
        return '/home?referral=${data.id}';

      case DeepLinkType.unknown:
        return '/home';
    }
  }

  /// Dispose resources
  void dispose() {
    // TODO: Cancel link stream subscription
    // _linkStream?.cancel();
  }
}

/// Deep Link State Provider - For handling pending deep links
final pendingDeepLinkProvider = StateProvider<DeepLinkData?>((ref) => null);
