# Elato Mobile

Customer mobile app for Elato.

## Production Build

```sh
flutter build apk --release \
  --dart-define=API_BASE_URL=https://admin.elato.in/api/v1 \
  --dart-define=ADMIN_PANEL_URL=https://adminpanel.elato.in
```

The default release configuration already points to the production backend and
admin panel URLs above, so the `--dart-define` values are explicit safeguards
for CI/CD and store builds.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Lab: Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Cookbook: Useful Flutter samples](https://docs.flutter.dev/cookbook)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
# restaurant-mobile-isl
