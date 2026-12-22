// ============================================================
// Tenant Provider — InheritedWidget for accessing TenantConfig
// anywhere in the widget tree without passing it manually
// ============================================================

import 'package:flutter/material.dart';
import 'tenant_config.dart';
import 'default_tenant.dart';

/// Provides [TenantConfig] to the entire widget tree.
///
/// Usage:
/// ```dart
/// final tenant = TenantProvider.of(context);
/// Text(tenant.branding.appName);
/// ```
class TenantProvider extends InheritedWidget {
  final TenantConfig tenant;

  const TenantProvider({
    super.key,
    required this.tenant,
    required super.child,
  });

  static TenantConfig of(BuildContext context) {
    final provider = context.dependOnInheritedWidgetOfExactType<TenantProvider>();
    return provider?.tenant ?? defaultTenant;
  }

  @override
  bool updateShouldNotify(TenantProvider oldWidget) {
    return tenant.tenantId != oldWidget.tenant.tenantId;
  }
}
