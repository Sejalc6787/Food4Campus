# Elato Delivery App

Flutter app for Elato delivery partners using the same core stack as the customer app: Flutter, Riverpod, GoRouter, Dio, secure storage, and Material 3.

## Run

```bash
cd restaulab_delivery_app
flutter pub get
flutter run
```

Local defaults and backend overrides:

- Android emulator default: `http://10.0.2.2:3001/api/v1`
- iOS simulator: pass `http://localhost:3001/api/v1`
- Physical phone: pass your Mac's LAN IP, not `localhost`

```bash
flutter run --dart-define=DELIVERY_API_BASE_URL=http://192.168.1.10:3001/api/v1
flutter run --dart-define=DELIVERY_API_BASE_URL=https://your-domain.com/api/v1
```

`ELATO_API_BASE_URL` is still accepted for older scripts, but new scripts should
use `DELIVERY_API_BASE_URL`.

## Structure

```text
lib/src
  app/
  core/
    config/
    network/
    router/
    storage/
    theme/
  shared/widgets/
  features/
    auth/
    dashboard/
    orders/
    earnings/
    profile/
```

## Backend Contract

The app uses real OTP authentication and requires the logged-in user to have the `DELIVERY_PARTNER` role. Delivery partner approval, active/blocked state, verification, documents, vehicle, zone, wallet, and withdraw controls live in the admin panel.

The app calls these delivery APIs:

- `POST /auth/send-otp`
- `POST /auth/verify-otp`
- `GET /delivery/profile`
- `POST /delivery/status`
- `GET /delivery/orders?scope=available|active|history`
- `POST /delivery/orders/:id/accept`
- `POST /delivery/orders/:id/reject`
- `PATCH /delivery/orders/:id/status`
- `GET /delivery/earnings`
- `POST /delivery/earnings/withdraw`
- `GET /delivery/documents`

## Release Signing

Android release builds require `important/keys/delivery-key.properties`:

```properties
storeFile=../keys/your-delivery-upload-key.p12
storePassword=...
keyAlias=...
keyPassword=...
storeType=PKCS12
```
