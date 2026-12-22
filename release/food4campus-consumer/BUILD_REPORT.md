# Food4Campus Consumer App — Build Report

- **Application**: Food4Campus (Consumer App)
- **Package / Application ID**: `com.dharfar.customer` (preserved for signing/release continuity)
- **Version**: `0.0.52+62` (`pubspec.yaml`)
- **Artifact**: `release/food4campus-consumer/Food4Campus-Consumer-Release.apk`
- **Flutter Static Analysis**: `flutter analyze` → `No issues found!`
- **Build Command**:
  ```bash
  flutter build apk --release \
    --dart-define=API_BASE_URL=https://food4campus-backend.onrender.com/api/v1 \
    --dart-define=ADMIN_PANEL_URL=https://food4campus.in \
    --dart-define=TENANT_ID=dharfar
  ```
- **Signing**: Signed with dedicated release keystore (`CN=Food4Campus`, PKCS12, RSA 2048). Keystore and `key.properties` are excluded from Git and this release folder.
