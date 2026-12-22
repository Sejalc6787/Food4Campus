import 'package:flutter_screenutil/flutter_screenutil.dart';

/// App Spacing constants
/// Consistent spacing using ScreenUtil
class AppSpacing {
  AppSpacing._();

  // ── Fixed Spacing ─────────────────────────────────────────

  static double get xs => 4.w;
  static double get sm => 8.w;
  static double get md => 12.w;
  static double get lg => 16.w;
  static double get xl => 20.w;
  static double get xxl => 24.w;
  static double get xxxl => 32.w;

  // ── Page Padding ──────────────────────────────────────────

  static double get pagePaddingHorizontal => 16.w;
  static double get pagePaddingVertical => 16.h;

  // ── Card Padding ──────────────────────────────────────────

  static double get cardPadding => 16.w;
  static double get cardPaddingSmall => 12.w;

  // ── Button ────────────────────────────────────────────────

  static double get buttonHeight => 56.h;
  static double get buttonHeightSmall => 44.h;
  static double get buttonRadius => 12.r;

  // ── Input ─────────────────────────────────────────────────

  static double get inputHeight => 56.h;
  static double get inputRadius => 12.r;

  // ── Card ──────────────────────────────────────────────────

  static double get cardRadius => 16.r;
  static double get cardRadiusSmall => 12.r;

  // ── Bottom Sheet ──────────────────────────────────────────

  static double get bottomSheetRadius => 20.r;

  // ── Avatar ────────────────────────────────────────────────

  static double get avatarSmall => 32.w;
  static double get avatarMedium => 48.w;
  static double get avatarLarge => 64.w;

  // ── Icon ──────────────────────────────────────────────────

  static double get iconSmall => 16.w;
  static double get iconMedium => 24.w;
  static double get iconLarge => 32.w;
}
