# Delivery App Architecture

The app is feature-first and scalable:

- `domain`: plain Dart models.
- `data`: repositories and Riverpod controllers.
- `presentation`: screens.
- `core`: routing, networking, storage, theme, config.

Admin control lives in the web admin deliverymen/dispatch/wallet/withdraw modules. Delivery app access should be controlled by `DELIVERY_PARTNER`, `isActive`, and `isVerified`.
