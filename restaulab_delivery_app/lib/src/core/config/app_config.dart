class AppConfig {
  const AppConfig._();

  static const _dharfarApiBaseUrl = String.fromEnvironment(
    'DHARFAR_DELIVERY_API_BASE_URL',
    defaultValue: '',
  );

  static const _deliveryApiBaseUrl = String.fromEnvironment(
    'DELIVERY_API_BASE_URL',
    defaultValue: '',
  );

  static const _apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  static const baseUrl = _dharfarApiBaseUrl != ''
      ? _dharfarApiBaseUrl
      : _deliveryApiBaseUrl != ''
      ? _deliveryApiBaseUrl
      : _apiBaseUrl != ''
      ? _apiBaseUrl
      : 'https://api.dharfar.com/api/v1';

  static const _tenantId = String.fromEnvironment(
    'TENANT_ID',
    defaultValue: '',
  );

  static const tenantId = _tenantId != ''
      ? _tenantId
      : String.fromEnvironment('DELIVERY_TENANT_ID', defaultValue: 'dharfar');
}
