import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:latlong2/latlong.dart';
import 'package:dio/dio.dart';

import '../theme/app_text_styles.dart';
import '../widgets/common_widgets.dart';

/// Location Picker Widget - For selecting delivery location
class LocationPicker extends ConsumerStatefulWidget {
  final double? initialLatitude;
  final double? initialLongitude;
  final String? initialAddress;
  final ValueChanged<LocationPickerResult>? onLocationSelected;
  final bool showSearchBar;

  const LocationPicker({
    super.key,
    this.initialLatitude,
    this.initialLongitude,
    this.initialAddress,
    this.onLocationSelected,
    this.showSearchBar = true,
  });

  @override
  ConsumerState<LocationPicker> createState() => _LocationPickerState();
}

class _LocationPickerState extends ConsumerState<LocationPicker> {
  final TextEditingController _searchController = TextEditingController();
  double? _latitude;
  double? _longitude;
  String _address = '';
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _latitude = widget.initialLatitude;
    _longitude = widget.initialLongitude;
    _address = widget.initialAddress ?? '';
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _getCurrentLocation() async {
    setState(() => _isLoading = true);
    // TODO: Integrate with location service
    await Future.delayed(const Duration(seconds: 1));
    setState(() {
      _latitude = 23.2322;
      _longitude = 77.4292;
      _address = 'Central service area';
      _isLoading = false;
    });
    _notifySelection();
  }

  void _notifySelection() {
    if (_latitude != null && _longitude != null) {
      widget.onLocationSelected?.call(
        LocationPickerResult(
          latitude: _latitude!,
          longitude: _longitude!,
          address: _address,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      children: [
        // Search Bar
        if (widget.showSearchBar)
          Container(
            margin: EdgeInsets.all(16.w),
            decoration: BoxDecoration(
              color: theme.colorScheme.surface,
              borderRadius: BorderRadius.circular(12.r),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.1),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search for area, street name...',
                prefixIcon: const Icon(Icons.search),
                border: InputBorder.none,
                isDense: true,
                contentPadding: EdgeInsets.symmetric(
                  horizontal: 16.w,
                  vertical: 10.h,
                ),
              ),
              onSubmitted: (value) {
                // TODO: Search places
              },
            ),
          ),

        // Map Placeholder
        Expanded(
          child: Stack(
            children: [
              // Map View (placeholder)
              Container(
                color: theme.colorScheme.surfaceContainerHighest,
                child: Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.map,
                        size: 64.w,
                        color: theme.colorScheme.onSurface.withValues(
                          alpha: 0.3,
                        ),
                      ),
                      SizedBox(height: 16.h),
                      Text(
                        'Map View',
                        style: AppTextStyles.bodyMedium(
                          color: theme.colorScheme.onSurface.withValues(
                            alpha: 0.5,
                          ),
                        ),
                      ),
                      if (_address.isNotEmpty) ...[
                        SizedBox(height: 8.h),
                        Text(
                          _address,
                          style: AppTextStyles.bodySmall(
                            color: theme.colorScheme.onSurface.withValues(
                              alpha: 0.7,
                            ),
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ],
                  ),
                ),
              ),

              // Center Pin
              Center(
                child: Icon(
                  Icons.location_pin,
                  size: 40.w,
                  color: theme.colorScheme.primary,
                ),
              ),

              // Current Location Button
              Positioned(
                right: 16.w,
                bottom: 100.h,
                child: FloatingActionButton(
                  mini: true,
                  onPressed: _getCurrentLocation,
                  child: _isLoading
                      ? SizedBox(
                          width: 20.w,
                          height: 20.w,
                          child: const CircularProgressIndicator(
                            strokeWidth: 2,
                          ),
                        )
                      : const Icon(Icons.my_location),
                ),
              ),
            ],
          ),
        ),

        // Selected Address
        Container(
          padding: EdgeInsets.all(16.w),
          decoration: BoxDecoration(
            color: theme.colorScheme.surface,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.1),
                blurRadius: 8,
                offset: const Offset(0, -2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.location_on,
                    color: theme.colorScheme.primary,
                    size: 24.w,
                  ),
                  SizedBox(width: 12.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _address.isEmpty ? 'Select a location' : _address,
                          style: AppTextStyles.bodyMedium(),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: 16.h),
              AppButton(
                text: 'Confirm Location',
                onPressed: _latitude != null ? _notifySelection : null,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class LocationPickerResult {
  final double latitude;
  final double longitude;
  final String address;

  const LocationPickerResult({
    required this.latitude,
    required this.longitude,
    required this.address,
  });
}

/// Static Map Widget - Shows a non-interactive map preview
class StaticMap extends StatelessWidget {
  final double latitude;
  final double longitude;
  final double height;
  final double? width;
  final bool showMarker;
  final VoidCallback? onTap;

  const StaticMap({
    super.key,
    required this.latitude,
    required this.longitude,
    this.height = 200,
    this.width,
    this.showMarker = true,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: width?.w,
        height: height.h,
        decoration: BoxDecoration(
          color: theme.colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(12.r),
        ),
        child: Stack(
          children: [
            // Map placeholder
            Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.map_outlined,
                    size: 48.w,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.3),
                  ),
                  SizedBox(height: 8.h),
                  Text(
                    'Selected location',
                    style: AppTextStyles.bodySmall(
                      color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                    ),
                  ),
                ],
              ),
            ),
            // Marker
            if (showMarker)
              Center(
                child: Icon(
                  Icons.location_pin,
                  size: 32.w,
                  color: theme.colorScheme.primary,
                ),
              ),
            // Tap indicator
            if (onTap != null)
              Positioned(
                right: 8.w,
                top: 8.h,
                child: Container(
                  padding: EdgeInsets.all(8.w),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surface,
                    borderRadius: BorderRadius.circular(8.r),
                  ),
                  child: Icon(
                    Icons.open_in_new,
                    size: 16.w,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Delivery Map Widget - Shows delivery route with driver location
class DeliveryMap extends StatefulWidget {
  final double pickupLatitude;
  final double pickupLongitude;
  final double deliveryLatitude;
  final double deliveryLongitude;
  final double? driverLatitude;
  final double? driverLongitude;
  final String? driverName;
  final double height;

  const DeliveryMap({
    super.key,
    required this.pickupLatitude,
    required this.pickupLongitude,
    required this.deliveryLatitude,
    required this.deliveryLongitude,
    this.driverLatitude,
    this.driverLongitude,
    this.driverName,
    this.height = 300,
  });

  @override
  State<DeliveryMap> createState() => _DeliveryMapState();
}

class _DeliveryMapState extends State<DeliveryMap> {
  late Future<List<LatLng>> _roadRouteFuture;

  @override
  void initState() {
    super.initState();
    _roadRouteFuture = _loadRoadRoute();
  }

  @override
  void didUpdateWidget(covariant DeliveryMap oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pickupLatitude != widget.pickupLatitude ||
        oldWidget.pickupLongitude != widget.pickupLongitude ||
        oldWidget.deliveryLatitude != widget.deliveryLatitude ||
        oldWidget.deliveryLongitude != widget.deliveryLongitude ||
        oldWidget.driverLatitude != widget.driverLatitude ||
        oldWidget.driverLongitude != widget.driverLongitude) {
      _roadRouteFuture = _loadRoadRoute();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final pickup = LatLng(widget.pickupLatitude, widget.pickupLongitude);
    final drop = LatLng(widget.deliveryLatitude, widget.deliveryLongitude);
    final driver =
        widget.driverLatitude != null && widget.driverLongitude != null
        ? LatLng(widget.driverLatitude!, widget.driverLongitude!)
        : null;
    final routePoints = [pickup, if (driver != null) driver, drop];
    final routeBounds = _paddedBounds(routePoints);

    return Container(
      height: widget.height.h,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Stack(
        children: [
          FutureBuilder<List<LatLng>>(
            future: _roadRouteFuture,
            builder: (context, snapshot) {
              final roadPoints = snapshot.data;
              final polylinePoints =
                  roadPoints != null && roadPoints.length >= 2
                  ? roadPoints
                  : routePoints;
              return FlutterMap(
                options: MapOptions(
                  initialCenter: driver ?? pickup,
                  initialZoom: 14,
                  minZoom: 12,
                  maxZoom: 17,
                  cameraConstraint: CameraConstraint.containCenter(
                    bounds: routeBounds,
                  ),
                  initialCameraFit: CameraFit.bounds(
                    bounds: LatLngBounds.fromPoints(routePoints),
                    padding: EdgeInsets.all(40.w),
                    maxZoom: 15.5,
                  ),
                  interactionOptions: const InteractionOptions(
                    flags:
                        InteractiveFlag.drag |
                        InteractiveFlag.pinchZoom |
                        InteractiveFlag.doubleTapZoom,
                  ),
                ),
                children: [
                  TileLayer(
                    urlTemplate:
                        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                    userAgentPackageName: 'com.dharfar.customer',
                    maxZoom: 19,
                  ),
                  PolylineLayer(
                    polylines: [
                      Polyline(
                        points: polylinePoints,
                        strokeWidth: 6,
                        color: theme.colorScheme.primary,
                        borderStrokeWidth: 3,
                        borderColor: Colors.white,
                      ),
                    ],
                  ),
                  MarkerLayer(
                    markers: [
                      _mapMarker(
                        point: pickup,
                        icon: Icons.storefront,
                        color: Colors.orange,
                        semanticLabel: 'Outlet',
                        size: 24,
                      ),
                      _mapMarker(
                        point: drop,
                        icon: Icons.home_rounded,
                        color: Colors.green,
                        semanticLabel: 'Drop',
                        size: 24,
                      ),
                      if (driver != null)
                        _mapMarker(
                          point: driver,
                          icon: Icons.delivery_dining,
                          color: theme.colorScheme.primary,
                          semanticLabel: widget.driverName ?? 'Rider',
                          size: 28,
                        ),
                    ],
                  ),
                ],
              );
            },
          ),
          Positioned(
            left: 12.w,
            top: 12.h,
            child: Container(
              padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 7.h),
              decoration: BoxDecoration(
                color: theme.colorScheme.surface.withValues(alpha: .9),
                borderRadius: BorderRadius.circular(999.r),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: .08),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Icon(
                Icons.navigation_rounded,
                color: theme.colorScheme.primary,
                size: 18.w,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Marker _mapMarker({
    required LatLng point,
    required IconData icon,
    required Color color,
    required String semanticLabel,
    double size = 32,
  }) {
    return Marker(
      point: point,
      width: (size + 10).w,
      height: (size + 10).w,
      alignment: Alignment.center,
      child: Semantics(
        label: semanticLabel,
        child: Container(
          width: size.w,
          height: size.w,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2.5),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: .22),
                blurRadius: 7,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Icon(icon, color: Colors.white, size: (size * .52).w),
        ),
      ),
    );
  }

  Future<List<LatLng>> _loadRoadRoute() async {
    final pickup = LatLng(widget.pickupLatitude, widget.pickupLongitude);
    final drop = LatLng(widget.deliveryLatitude, widget.deliveryLongitude);
    final driver =
        widget.driverLatitude != null && widget.driverLongitude != null
        ? LatLng(widget.driverLatitude!, widget.driverLongitude!)
        : null;
    final points = [pickup, if (driver != null) driver, drop];
    if (points.length < 2) return points;

    final coordinates = points
        .map(
          (p) =>
              '${p.longitude.toStringAsFixed(6)},${p.latitude.toStringAsFixed(6)}',
        )
        .join(';');
    final url =
        'https://router.project-osrm.org/route/v1/driving/$coordinates?overview=full&geometries=geojson';

    try {
      final response = await Dio(
        BaseOptions(
          connectTimeout: const Duration(seconds: 4),
          receiveTimeout: const Duration(seconds: 4),
        ),
      ).get(url);
      final routes = response.data is Map
          ? response.data['routes'] as List?
          : null;
      final geometry = routes?.isNotEmpty == true
          ? routes!.first['geometry']
          : null;
      final rawCoordinates = geometry is Map
          ? geometry['coordinates'] as List?
          : null;
      if (rawCoordinates == null) return points;
      final decoded = rawCoordinates
          .whereType<List>()
          .where((c) => c.length >= 2)
          .map(
            (c) => LatLng((c[1] as num).toDouble(), (c[0] as num).toDouble()),
          )
          .toList();
      return decoded.length >= 2 ? decoded : points;
    } catch (_) {
      return points;
    }
  }

  LatLngBounds _paddedBounds(List<LatLng> points) {
    final bounds = LatLngBounds.fromPoints(points);
    const pad = 0.035;
    return LatLngBounds(
      LatLng(bounds.south - pad, bounds.west - pad),
      LatLng(bounds.north + pad, bounds.east + pad),
    );
  }
}
