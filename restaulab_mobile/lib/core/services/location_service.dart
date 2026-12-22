import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';
import '../utils/logger.dart';

/// Location model
class LocationData {
  final double latitude;
  final double longitude;
  final String? address;
  final String? city;
  final String? state;
  final String? country;
  final String? postalCode;

  const LocationData({
    required this.latitude,
    required this.longitude,
    this.address,
    this.city,
    this.state,
    this.country,
    this.postalCode,
  });
  
  String get displayName {
    final cleanAddr = address?.trim();
    if (cleanAddr != null &&
        cleanAddr.isNotEmpty &&
        !cleanAddr.contains(RegExp(r'^\s*[-+]?[0-9]*\.?[0-9]+,\s*[-+]?[0-9]*\.?[0-9]+\s*$'))) {
      return cleanAddr;
    }
    final cityStr = city?.trim();
    final stateStr = state?.trim();
    if (cityStr != null && cityStr.isNotEmpty) {
      if (stateStr != null && stateStr.isNotEmpty) {
        return '$cityStr, $stateStr';
      }
      return cityStr;
    }
    return 'Selected Location';
  }

  LocationData copyWith({
    double? latitude,
    double? longitude,
    String? address,
    String? city,
    String? state,
    String? country,
    String? postalCode,
  }) {
    return LocationData(
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      address: address ?? this.address,
      city: city ?? this.city,
      state: state ?? this.state,
      country: country ?? this.country,
      postalCode: postalCode ?? this.postalCode,
    );
  }
}

/// Location service for GPS and geocoding
/// Note: Add geolocator and geocoding packages for full implementation
class LocationService {
  /// Request just the permission without fetching location
  Future<bool> requestPermissionOnly() async {
    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    return permission == LocationPermission.whileInUse || permission == LocationPermission.always;
  }

  /// Get current location
  Future<LocationData?> getCurrentLocation() async {
    try {
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          throw Exception('Location permissions are denied. Please enable them in settings to use this feature.');
        }
      }
      
      if (permission == LocationPermission.deniedForever) {
        throw Exception('Location permissions are permanently denied. Please enable them in app settings.');
      }

      // Then check if location services are enabled
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        throw Exception('Location services (GPS) are disabled. Please turn on GPS to continue.');
      }

      Position position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
      
      // Reverse geocode to get address details
      final locationData = await reverseGeocode(position.latitude, position.longitude);
      return locationData;
    } catch (e) {
      if (e.toString().contains('GPS') || e.toString().contains('permission')) {
        AppLogger.info(e.toString());
      } else {
        AppLogger.error('Failed to get current location', e);
      }
      rethrow;
    }
  }
  
  /// Reverse geocode coordinates to address
  Future<LocationData?> reverseGeocode(
    double latitude,
    double longitude,
  ) async {
    try {
      List<Placemark> placemarks = await placemarkFromCoordinates(latitude, longitude);
      if (placemarks.isNotEmpty) {
        Placemark place = placemarks[0];
        final parts = <String>[
          if (place.subLocality != null && place.subLocality!.trim().isNotEmpty)
            place.subLocality!.trim(),
          if (place.locality != null && place.locality!.trim().isNotEmpty)
            place.locality!.trim(),
          if (place.administrativeArea != null && place.administrativeArea!.trim().isNotEmpty)
            place.administrativeArea!.trim(),
        ];
        final formattedAddress = parts.isNotEmpty
            ? parts.join(', ')
            : (place.street ?? place.locality ?? 'Selected Location');

        return LocationData(
          latitude: latitude,
          longitude: longitude,
          address: formattedAddress,
          city: place.locality,
          state: place.administrativeArea,
          country: place.country,
          postalCode: place.postalCode,
        );
      }
      return LocationData(
        latitude: latitude,
        longitude: longitude,
        address: 'Current Location',
      );
    } catch (e) {
      AppLogger.error('Failed to reverse geocode', e);
      return LocationData(
        latitude: latitude,
        longitude: longitude,
        address: 'Current Location',
      );
    }
  }
  
  /// Search for places by query
  Future<List<LocationData>> searchPlaces(String query) async {
    try {
      List<Location> locations = await locationFromAddress(query);
      
      List<LocationData> results = [];
      for (var loc in locations) {
        final data = await reverseGeocode(loc.latitude, loc.longitude);
        if (data != null) {
          results.add(data);
        }
      }
      return results;
    } catch (e) {
      AppLogger.error('Failed to search places', e);
      return [];
    }
  }
  
  /// Calculate distance between two points (in km)
  double calculateDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    return Geolocator.distanceBetween(lat1, lon1, lat2, lon2) / 1000;
  }
}

final locationServiceProvider = Provider<LocationService>((ref) {
  return LocationService();
});

/// Current selected location state
final selectedLocationProvider = StateProvider<LocationData?>((ref) => null);
