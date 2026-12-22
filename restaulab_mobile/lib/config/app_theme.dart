// ============================================================
// App Theme — Generates MaterialApp ThemeData from TenantConfig
// ============================================================

import 'package:flutter/material.dart';
import 'tenant_config.dart';

/// Parses a hex color string (e.g., "#ee8c2b") into a Flutter Color.
Color hexToColor(String hex) {
  hex = hex.replaceFirst('#', '');
  if (hex.length == 6) hex = 'FF$hex';
  return Color(int.parse(hex, radix: 16));
}

/// Generates a full MaterialApp [ThemeData] from a [TenantConfig].
/// This ensures every white-label client gets a consistent, branded theme.
ThemeData buildAppTheme(TenantConfig tenant, {Brightness brightness = Brightness.light}) {
  final isLight = brightness == Brightness.light;
  final primary = hexToColor(tenant.colors.primary);
  final background = hexToColor(
    isLight ? tenant.colors.backgroundLight : tenant.colors.backgroundDark,
  );
  final surface = hexToColor(
    isLight ? tenant.colors.surfaceLight : tenant.colors.surfaceDark,
  );
  final textPrimary = hexToColor(
    isLight ? tenant.colors.textPrimary : '#ffffff',
  );
  final textSecondary = hexToColor(tenant.colors.textSecondary);

  final colorScheme = ColorScheme(
    brightness: brightness,
    primary: primary,
    onPrimary: Colors.white,
    primaryContainer: hexToColor(tenant.colors.primaryLight),
    secondary: hexToColor(tenant.colors.secondary),
    onSecondary: Colors.white,
    error: hexToColor(tenant.colors.danger),
    onError: Colors.white,
    surface: surface,
    onSurface: textPrimary,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: colorScheme,
    fontFamily: 'PlusJakartaSans',
    scaffoldBackgroundColor: background,
    appBarTheme: AppBarTheme(
      backgroundColor: background,
      foregroundColor: textPrimary,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: textPrimary,
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: primary,
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        minimumSize: const Size(double.infinity, 56),
        textStyle: const TextStyle(
          fontFamily: 'PlusJakartaSans',
          fontSize: 16,
          fontWeight: FontWeight.w700,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: primary,
        side: BorderSide(color: hexToColor(tenant.colors.borderLight)),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        minimumSize: const Size(double.infinity, 56),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: isLight ? Colors.grey.shade50 : surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: hexToColor(tenant.colors.borderLight)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: hexToColor(tenant.colors.borderLight)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: primary, width: 2),
      ),
      hintStyle: TextStyle(color: textSecondary),
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      color: surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: hexToColor(tenant.colors.borderLight)),
      ),
    ),
    bottomNavigationBarTheme: BottomNavigationBarThemeData(
      backgroundColor: surface,
      selectedItemColor: primary,
      unselectedItemColor: textSecondary,
      type: BottomNavigationBarType.fixed,
      selectedLabelStyle: const TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 10,
        fontWeight: FontWeight.w700,
      ),
      unselectedLabelStyle: const TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 10,
        fontWeight: FontWeight.w500,
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: surface,
      selectedColor: primary.withValues(alpha: 0.15),
      labelStyle: TextStyle(
        fontFamily: 'PlusJakartaSans',
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: textPrimary,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: hexToColor(tenant.colors.borderLight)),
      ),
    ),
    dividerTheme: DividerThemeData(
      color: hexToColor(tenant.colors.borderLight),
      thickness: 1,
    ),
    textTheme: TextTheme(
      headlineLarge: TextStyle(fontWeight: FontWeight.w800, color: textPrimary),
      headlineMedium: TextStyle(fontWeight: FontWeight.w700, color: textPrimary),
      headlineSmall: TextStyle(fontWeight: FontWeight.w700, color: textPrimary),
      titleLarge: TextStyle(fontWeight: FontWeight.w700, color: textPrimary),
      titleMedium: TextStyle(fontWeight: FontWeight.w600, color: textPrimary),
      titleSmall: TextStyle(fontWeight: FontWeight.w600, color: textPrimary),
      bodyLarge: TextStyle(fontWeight: FontWeight.w400, color: textPrimary),
      bodyMedium: TextStyle(fontWeight: FontWeight.w400, color: textSecondary),
      bodySmall: TextStyle(fontWeight: FontWeight.w400, color: textSecondary),
      labelLarge: TextStyle(fontWeight: FontWeight.w700, color: textPrimary),
      labelMedium: TextStyle(fontWeight: FontWeight.w500, color: textSecondary),
      labelSmall: TextStyle(fontWeight: FontWeight.w500, color: textSecondary),
    ),
  );
}
