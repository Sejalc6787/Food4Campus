import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:dio/dio.dart';

class LiveOrderMap extends StatefulWidget {
  const LiveOrderMap({
    super.key,
    required this.pickupLatitude,
    required this.pickupLongitude,
    required this.dropLatitude,
    required this.dropLongitude,
    this.riderLatitude,
    this.riderLongitude,
    this.riderName,
    this.height = 280,
  });

  final double pickupLatitude;
  final double pickupLongitude;
  final double dropLatitude;
  final double dropLongitude;
  final double? riderLatitude;
  final double? riderLongitude;
  final String? riderName;
  final double height;

  @override
  State<LiveOrderMap> createState() => _LiveOrderMapState();
}

class _LiveOrderMapState extends State<LiveOrderMap> {
  late Future<List<LatLng>> _roadRouteFuture;

  @override
  void initState() {
    super.initState();
    _roadRouteFuture = _loadRoadRoute();
  }

  @override
  void didUpdateWidget(covariant LiveOrderMap oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pickupLatitude != widget.pickupLatitude ||
        oldWidget.pickupLongitude != widget.pickupLongitude ||
        oldWidget.dropLatitude != widget.dropLatitude ||
        oldWidget.dropLongitude != widget.dropLongitude ||
        oldWidget.riderLatitude != widget.riderLatitude ||
        oldWidget.riderLongitude != widget.riderLongitude) {
      _roadRouteFuture = _loadRoadRoute();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final pickup = LatLng(widget.pickupLatitude, widget.pickupLongitude);
    final drop = LatLng(widget.dropLatitude, widget.dropLongitude);
    final rider = widget.riderLatitude != null && widget.riderLongitude != null
        ? LatLng(widget.riderLatitude!, widget.riderLongitude!)
        : null;
    final points = [pickup, if (rider != null) rider, drop];
    final routeBounds = _paddedBounds(points);

    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        height: widget.height,
        child: Stack(
          children: [
            FutureBuilder<List<LatLng>>(
              future: _roadRouteFuture,
              builder: (context, snapshot) {
                final roadPoints = snapshot.data;
                final polylinePoints =
                    roadPoints != null && roadPoints.length >= 2
                    ? roadPoints
                    : points;
                return FlutterMap(
                  options: MapOptions(
                    initialCenter: rider ?? pickup,
                    initialZoom: 14,
                    minZoom: 12,
                    maxZoom: 17,
                    cameraConstraint: CameraConstraint.containCenter(
                      bounds: routeBounds,
                    ),
                    initialCameraFit: CameraFit.bounds(
                      bounds: LatLngBounds.fromPoints(points),
                      padding: const EdgeInsets.all(40),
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
                      userAgentPackageName: 'com.dharfar.delivery',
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
                        _marker(
                          point: pickup,
                          icon: Icons.storefront,
                          color: Colors.orange,
                          semanticLabel: 'Outlet',
                          size: 24,
                        ),
                        _marker(
                          point: drop,
                          icon: Icons.home_rounded,
                          color: Colors.green,
                          semanticLabel: 'Drop',
                          size: 24,
                        ),
                        if (rider != null)
                          _marker(
                            point: rider,
                            icon: Icons.delivery_dining,
                            color: theme.colorScheme.primary,
                            semanticLabel: widget.riderName ?? 'You',
                            size: 28,
                          ),
                      ],
                    ),
                  ],
                );
              },
            ),
            Positioned(
              left: 12,
              right: 12,
              top: 12,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: .94),
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: .08),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  child: Row(
                    children: [
                      Icon(
                        Icons.route,
                        color: theme.colorScheme.primary,
                        size: 18,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          rider == null
                              ? 'Pickup to drop route'
                              : '${widget.riderName ?? 'You'} on live route',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontWeight: FontWeight.w800),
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
    );
  }

  Marker _marker({
    required LatLng point,
    required IconData icon,
    required Color color,
    required String semanticLabel,
    double size = 32,
  }) {
    return Marker(
      point: point,
      width: size + 10,
      height: size + 10,
      alignment: Alignment.center,
      child: Semantics(
        label: semanticLabel,
        child: Container(
          width: size,
          height: size,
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
          child: Icon(icon, color: Colors.white, size: size * .52),
        ),
      ),
    );
  }

  Future<List<LatLng>> _loadRoadRoute() async {
    final pickup = LatLng(widget.pickupLatitude, widget.pickupLongitude);
    final drop = LatLng(widget.dropLatitude, widget.dropLongitude);
    final rider = widget.riderLatitude != null && widget.riderLongitude != null
        ? LatLng(widget.riderLatitude!, widget.riderLongitude!)
        : null;
    final points = [pickup, if (rider != null) rider, drop];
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

Future<Position?> currentRiderPosition() async {
  final enabled = await Geolocator.isLocationServiceEnabled();
  if (!enabled) return null;
  var permission = await Geolocator.checkPermission();
  if (permission == LocationPermission.denied) {
    permission = await Geolocator.requestPermission();
  }
  if (permission == LocationPermission.denied ||
      permission == LocationPermission.deniedForever) {
    return null;
  }
  return Geolocator.getCurrentPosition(
    locationSettings: const LocationSettings(accuracy: LocationAccuracy.high),
  );
}

Stream<Position?> riderPositionStream() async* {
  final initial = await currentRiderPosition();
  yield initial;

  await for (final position in Geolocator.getPositionStream(
    locationSettings: const LocationSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: 5,
    ),
  )) {
    yield position;
  }
}
