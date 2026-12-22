import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/services/deep_link_service.dart';
import '../../../../core/theme/app_text_styles.dart';
import '../../data/models/promotion_model.dart';
import '../providers/home_providers.dart';
import '../../../../features/restaurant/presentation/providers/restaurant_providers.dart';
import '../../../cart/presentation/utils/add_menu_item_directly.dart';

/// Banner Carousel Widget
class BannerCarousel extends ConsumerStatefulWidget {
  const BannerCarousel({super.key});

  @override
  ConsumerState<BannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends ConsumerState<BannerCarousel> {
  final _pageController = PageController(viewportFraction: 0.9);
  Timer? _autoSlideTimer;
  final Map<String, Uint8List> _decodedDataUriCache = {};
  final Set<String> _precachedImageUrls = {};
  int _currentPage = 0;
  String? _autoSlideKey;
  String? _promotionCacheSignature;

  @override
  void dispose() {
    _autoSlideTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  void _restartAutoSlide(List<Promotion> promotions) {
    _autoSlideTimer?.cancel();

    if (promotions.length <= 1 || !_pageController.hasClients) {
      return;
    }

    final safeIndex = _currentPage.clamp(0, promotions.length - 1);
    final durationSeconds = promotions[safeIndex].displayDurationSeconds < 1
        ? 4
        : promotions[safeIndex].displayDurationSeconds > 30
        ? 30
        : promotions[safeIndex].displayDurationSeconds;
    final nextKey = '${promotions.length}-$safeIndex-$durationSeconds';

    if (_autoSlideKey == nextKey) {
      return;
    }

    _autoSlideKey = nextKey;
    _autoSlideTimer = Timer(Duration(seconds: durationSeconds), () {
      if (!mounted || !_pageController.hasClients) return;

      final nextPage = (safeIndex + 1) % promotions.length;
      _pageController
          .animateToPage(
            nextPage,
            duration: const Duration(milliseconds: 420),
            curve: Curves.easeInOut,
          )
          .catchError((_) {});
    });
  }

  Future<void> _preparePromotions(List<Promotion> promotions) async {
    final signature = promotions
        .map((promo) => '${promo.id}:${promo.imageUrl.hashCode}')
        .join('|');
    if (_promotionCacheSignature == signature) {
      return;
    }

    _promotionCacheSignature = signature;

    for (final promo in promotions) {
      if (promo.imageUrl.isEmpty) {
        continue;
      }

      if (promo.imageUrl.startsWith('data:image')) {
        _decodeDataUri(promo.imageUrl);
        continue;
      }

      if (_precachedImageUrls.add(promo.imageUrl)) {
        unawaited(
          precacheImage(
            CachedNetworkImageProvider(promo.imageUrl),
            context,
          ).catchError((_) {}),
        );
      }
    }
  }

  Future<void> _handlePromotionTap(Promotion promo) async {
    final rawAction = promo.actionUrl?.trim();
    if (rawAction == null || rawAction.isEmpty) {
      return;
    }

    final deepLinkService = ref.read(deepLinkServiceProvider);
    if (deepLinkService.isValidDeepLink(rawAction)) {
      final data = deepLinkService.parseDeepLink(rawAction);

      switch (data.type) {
        case DeepLinkType.restaurant:
          if (data.id != null) {
            context.pushNamed(
              RouteNames.restaurant,
              pathParameters: {'id': data.id!},
            );
            return;
          }
          break;
        case DeepLinkType.menuItem:
          final restaurantId = data.params['restaurant'];
          final menuItemId = data.id;

          if (restaurantId != null &&
              restaurantId.isNotEmpty &&
              menuItemId != null &&
              menuItemId.isNotEmpty) {
            try {
              // Show loading
              showDialog(
                context: context,
                barrierDismissible: false,
                builder: (_) =>
                    const Center(child: CircularProgressIndicator()),
              );

              final restaurant = await ref.read(
                restaurantDetailProvider(restaurantId).future,
              );
              final items = await ref.read(
                menuItemsProvider(restaurantId).future,
              );
              final menuItem = items.firstWhere((i) => i.id == menuItemId);

              // Hide loading
              if (mounted && context.canPop()) context.pop();

              if (!mounted || restaurant == null) return;

              addMenuItemDirectlyToCart(
                context: context,
                ref: ref,
                item: menuItem,
                restaurantId: restaurant.id,
                restaurantName: restaurant.name,
              );
              return;
            } catch (e) {
              // Hide loading on error
              if (mounted && context.canPop()) context.pop();

              // Fallback to navigating to restaurant screen
              if (mounted) {
                context.pushNamed(
                  RouteNames.restaurant,
                  pathParameters: {'id': restaurantId},
                );
              }
              return;
            }
          }
          break;
        case DeepLinkType.order:
          if (data.id != null) {
            context.pushNamed(
              RouteNames.orderDetails,
              pathParameters: {'orderId': data.id!},
            );
            return;
          }
          break;
        case DeepLinkType.orderTracking:
          if (data.id != null) {
            context.pushNamed(
              RouteNames.orderTracking,
              pathParameters: {'orderId': data.id!},
            );
            return;
          }
          break;
        case DeepLinkType.profile:
          context.goNamed(RouteNames.profile);
          return;
        case DeepLinkType.promotion:
        case DeepLinkType.referral:
        case DeepLinkType.unknown:
          break;
      }
    }

    final uri = Uri.tryParse(rawAction);
    if (uri != null &&
        (uri.scheme == 'http' || uri.scheme == 'https') &&
        await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
      return;
    }

    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('This banner link is not available yet')),
    );
  }

  Widget _buildPromotionImage(Promotion promo) {
    if (promo.imageUrl.startsWith('data:image')) {
      final bytes = _decodeDataUri(promo.imageUrl);
      if (bytes != null) {
        return Image.memory(
          bytes,
          fit: BoxFit.cover,
          width: double.infinity,
          height: double.infinity,
          gaplessPlayback: true,
          filterQuality: FilterQuality.medium,
        );
      }
    }

    if (promo.imageUrl.isEmpty) {
      return Container(color: _hexToColor(promo.color));
    }

    return CachedNetworkImage(
      key: ValueKey('promo-image-${promo.id}'),
      imageUrl: promo.imageUrl,
      fit: BoxFit.cover,
      fadeInDuration: Duration.zero,
      fadeOutDuration: Duration.zero,
      placeholder: (context, url) => Container(color: Colors.grey.shade200),
      errorWidget: (context, url, error) =>
          Container(color: _hexToColor(promo.color)),
    );
  }

  Uint8List? _decodeDataUri(String dataUri) {
    final cached = _decodedDataUriCache[dataUri];
    if (cached != null) {
      return cached;
    }

    try {
      Uint8List bytes;
      try {
        bytes = UriData.parse(dataUri).contentAsBytes();
      } catch (_) {
        bytes = base64Decode(dataUri.substring(dataUri.indexOf(',') + 1));
      }
      _decodedDataUriCache[dataUri] = bytes;
      return bytes;
    } catch (_) {
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final promotions = ref.watch(promotionsProvider);

    return promotions.when(
      data: (list) {
        if (list.isEmpty) return const SizedBox();

        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) {
            unawaited(_preparePromotions(list));
            _restartAutoSlide(list);
          }
        });

        return Column(
          children: [
            SizedBox(
              height: 160.h,
              child: PageView.builder(
                controller: _pageController,
                itemCount: list.length,
                onPageChanged: (index) {
                  setState(() => _currentPage = index);
                  _autoSlideKey = null;
                  _restartAutoSlide(list);
                },
                itemBuilder: (context, index) {
                  final promo = list[index];
                  return Padding(
                    padding: EdgeInsets.symmetric(horizontal: 4.w),
                    child: GestureDetector(
                      onTap: () => _handlePromotionTap(promo),
                      child: Container(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(16.r),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.1),
                              blurRadius: 8,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            _buildPromotionImage(promo),
                            Container(
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [
                                    Colors.transparent,
                                    Colors.black.withValues(alpha: 0.7),
                                  ],
                                ),
                              ),
                            ),
                            Positioned(
                              left: 16.w,
                              bottom: 16.h,
                              right: 16.w,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    padding: EdgeInsets.symmetric(
                                      horizontal: 8.w,
                                      vertical: 4.h,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.orange.shade400,
                                      borderRadius: BorderRadius.circular(4.r),
                                    ),
                                    child: Text(
                                      'PROMO',
                                      style:
                                          AppTextStyles.labelSmall(
                                            color: Colors.white,
                                          ).copyWith(
                                            fontWeight: FontWeight.bold,
                                            fontSize: 10.sp,
                                          ),
                                    ),
                                  ),
                                  SizedBox(height: 8.h),
                                  Text(
                                    promo.title,
                                    style: AppTextStyles.titleLarge(
                                      color: Colors.white,
                                    ).copyWith(fontWeight: FontWeight.bold),
                                  ),
                                  SizedBox(height: 4.h),
                                  Text(
                                    promo.subtitle,
                                    style: AppTextStyles.bodyMedium(
                                      color: Colors.white70,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            SizedBox(height: 12.h),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                list.length,
                (index) => Container(
                  margin: EdgeInsets.symmetric(horizontal: 3.w),
                  width: _currentPage == index ? 20.w : 6.w,
                  height: 6.w,
                  decoration: BoxDecoration(
                    color: _currentPage == index
                        ? Theme.of(context).colorScheme.primary
                        : Theme.of(
                            context,
                          ).colorScheme.primary.withValues(alpha: 0.3),
                    borderRadius: BorderRadius.circular(3.r),
                  ),
                ),
              ),
            ),
            SizedBox(height: 16.h),
          ],
        );
      },
      loading: () => SizedBox(
        height: 160.h,
        child: const Center(child: CircularProgressIndicator()),
      ),
      error: (_, __) => const SizedBox(),
    );
  }

  Color _hexToColor(String hex) {
    hex = hex.replaceFirst('#', '');
    if (hex.length == 6) hex = 'FF$hex';
    return Color(int.parse(hex, radix: 16));
  }
}
