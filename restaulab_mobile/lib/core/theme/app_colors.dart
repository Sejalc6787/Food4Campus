import 'package:flutter/material.dart';

import '../../features/tenant/domain/models/tenant_config.dart';

/// App colors resolved from TenantConfig
class AppColors {
  final Color primary;
  final Color primaryDark;
  final Color primaryLight;
  final Color secondary;
  final Color accent;
  final Color success;
  final Color danger;
  final Color warning;
  final Color info;
  final Color background;
  final Color surface;
  final Color textPrimary;
  final Color textSecondary;
  final Color border;

  const AppColors({
    required this.primary,
    required this.primaryDark,
    required this.primaryLight,
    required this.secondary,
    required this.accent,
    required this.success,
    required this.danger,
    required this.warning,
    required this.info,
    required this.background,
    required this.surface,
    required this.textPrimary,
    required this.textSecondary,
    required this.border,
  });

  /// Create AppColors from TenantConfig
  factory AppColors.fromTenant(TenantConfig tenant, bool isLight) {
    return AppColors(
      primary: _hexToColor(tenant.colors.primary),
      primaryDark: _hexToColor(tenant.colors.primaryDark),
      primaryLight: _hexToColor(tenant.colors.primaryLight),
      secondary: _hexToColor(tenant.colors.secondary),
      accent: _hexToColor(tenant.colors.accent),
      success: _hexToColor(tenant.colors.success),
      danger: _hexToColor(tenant.colors.danger),
      warning: _hexToColor(tenant.colors.warning),
      info: _hexToColor(tenant.colors.info),
      background: _hexToColor(
        isLight ? tenant.colors.backgroundLight : tenant.colors.backgroundDark,
      ),
      surface: _hexToColor(
        isLight ? tenant.colors.surfaceLight : tenant.colors.surfaceDark,
      ),
      textPrimary: _hexToColor(
        isLight ? tenant.colors.textPrimary : '#ffffff',
      ),
      textSecondary: _hexToColor(tenant.colors.textSecondary),
      border: _hexToColor(
        isLight ? tenant.colors.borderLight : tenant.colors.borderDark,
      ),
    );
  }

  /// Default colors (fallback)
  static const AppColors defaultLight = AppColors(
    primary: Color(0xFFEE8C2B),
    primaryDark: Color(0xFFD97A1F),
    primaryLight: Color(0xFFFFF5EB),
    secondary: Color(0xFF221910),
    accent: Color(0xFFE67E22),
    success: Color(0xFF22C55E),
    danger: Color(0xFFEF4444),
    warning: Color(0xFFF59E0B),
    info: Color(0xFF2563EB),
    background: Color(0xFFF8F7F6),
    surface: Color(0xFFFFFFFF),
    textPrimary: Color(0xFF181411),
    textSecondary: Color(0xFF897561),
    border: Color(0xFFE6E0DB),
  );

  static Color _hexToColor(String hex) {
    hex = hex.replaceFirst('#', '');
    if (hex.length == 6) hex = 'FF$hex';
    return Color(int.parse(hex, radix: 16));
  }
}
