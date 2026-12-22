import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';

/// App Text Styles
/// Unified text styling with ScreenUtil support
class AppTextStyles {
  AppTextStyles._();

  // ── Display ───────────────────────────────────────────────

  static TextStyle displayLarge({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 57.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
        letterSpacing: -0.25,
      );

  static TextStyle displayMedium({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 45.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
      );

  static TextStyle displaySmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 36.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
      );

  // ── Headline ──────────────────────────────────────────────

  static TextStyle headlineLarge({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 32.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
      );

  static TextStyle headlineMedium({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 28.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
      );

  static TextStyle headlineSmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 24.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
      );

  // ── Title ─────────────────────────────────────────────────

  static TextStyle titleLarge({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 22.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
      );

  static TextStyle titleMedium({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 16.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
        letterSpacing: 0.15,
      );

  static TextStyle titleSmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 14.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
        letterSpacing: 0.1,
      );

  // ── Body ──────────────────────────────────────────────────

  static TextStyle bodyLarge({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 16.sp,
        fontWeight: fontWeight ?? FontWeight.w400,
        color: color,
        letterSpacing: 0.5,
      );

  static TextStyle bodyMedium({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 14.sp,
        fontWeight: fontWeight ?? FontWeight.w400,
        color: color,
        letterSpacing: 0.25,
      );

  static TextStyle bodySmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 12.sp,
        fontWeight: fontWeight ?? FontWeight.w400,
        color: color,
        letterSpacing: 0.4,
      );

  // ── Label ─────────────────────────────────────────────────

  static TextStyle labelLarge({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 14.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
        letterSpacing: 0.1,
      );

  static TextStyle labelMedium({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 12.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
        letterSpacing: 0.5,
      );

  static TextStyle labelSmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 11.sp,
        fontWeight: fontWeight ?? FontWeight.w500,
        color: color,
        letterSpacing: 0.5,
      );

  // ── Custom ────────────────────────────────────────────────

  static TextStyle button({Color? color}) => TextStyle(
        fontSize: 16.sp,
        fontWeight: FontWeight.w700,
        color: color,
      );

  static TextStyle caption({Color? color}) => TextStyle(
        fontSize: 12.sp,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle overline({Color? color}) => TextStyle(
        fontSize: 10.sp,
        fontWeight: FontWeight.w500,
        color: color,
        letterSpacing: 1.5,
      );

  static TextStyle price({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 18.sp,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
      );

  static TextStyle priceSmall({Color? color, FontWeight? fontWeight}) => TextStyle(
        fontSize: 14.sp,
        fontWeight: fontWeight ?? FontWeight.w600,
        color: color,
      );
}
