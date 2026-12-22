/// Environment Configuration
/// Manages app environment settings for dev/staging/prod
library;

enum Environment { dev, staging, prod }

class EnvConfig {
  static const String _productionApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://api.dharfar.com/api/v1',
  );

  static const String _productionAdminPanelUrl = String.fromEnvironment(
    'ADMIN_PANEL_URL',
    defaultValue: 'https://restaurant.dharfar.com',
  );

  static Environment _environment = Environment.prod;

  static Environment get environment => _environment;

  static void setEnvironment(Environment env) {
    _environment = env;
  }

  static String get apiBaseUrl {
    switch (_environment) {
      case Environment.dev:
        return _productionApiBaseUrl;
      case Environment.staging:
        return _productionApiBaseUrl;
      case Environment.prod:
        return _productionApiBaseUrl;
    }
  }

  static String get adminPanelUrl => _productionAdminPanelUrl;

  static String get wsBaseUrl {
    switch (_environment) {
      case Environment.dev:
        return apiBaseUrl
            .replaceFirst('/api/v1', '')
            .replaceFirst('https://', 'wss://')
            .replaceFirst('http://', 'ws://');
      case Environment.staging:
        return apiBaseUrl
            .replaceFirst('/api/v1', '')
            .replaceFirst('https://', 'wss://')
            .replaceFirst('http://', 'ws://');
      case Environment.prod:
        return apiBaseUrl
            .replaceFirst('/api/v1', '')
            .replaceFirst('https://', 'wss://')
            .replaceFirst('http://', 'ws://');
    }
  }

  static bool get enableLogging {
    switch (_environment) {
      case Environment.dev:
        return true;
      case Environment.staging:
        return true;
      case Environment.prod:
        return false;
    }
  }

  static bool get enableCrashlytics {
    switch (_environment) {
      case Environment.dev:
        return false;
      case Environment.staging:
        return true;
      case Environment.prod:
        return true;
    }
  }

  static String get mapApiKey {
    switch (_environment) {
      case Environment.dev:
        return const String.fromEnvironment('MAPS_API_KEY', defaultValue: '');
      case Environment.staging:
        return const String.fromEnvironment('MAPS_API_KEY', defaultValue: '');
      case Environment.prod:
        return const String.fromEnvironment('MAPS_API_KEY', defaultValue: '');
    }
  }
}
