# Dharfar

Dharfar is a restaurant ordering and delivery platform with a consumer app,
delivery partner app, admin panel, restaurant panel, and backend API.

## Project Structure

```text
restaurant-backend-isl/      Backend API
restaurant-web-isl/          Admin and restaurant web panels
restaulab_mobile/            Consumer Flutter app
restaulab_delivery_app/      Delivery partner Flutter app
assets/                      Brand assets and banners
docs/                        Project documents
artifacts/                   Local release builds
```

## Tech Stack

- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL
- Web panels: Next.js, React, Tailwind CSS
- Mobile apps: Flutter
- Storage: Cloudflare R2
- Payments: Cashfree
- Process manager: PM2

## Backend

```bash
cd restaurant-backend-isl
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Seed demo data:

```bash
npm run db:seed:bhopal-demo
```

## Web Panels

```bash
cd restaurant-web-isl
npm ci
npm run dev
```

## Consumer App

```bash
cd restaulab_mobile
flutter pub get
flutter run
```

Build APK:

```bash
flutter build apk --release
```

Build AAB:

```bash
flutter build appbundle --release
```

## Delivery App

```bash
cd restaulab_delivery_app
flutter pub get
flutter run
```

Build APK:

```bash
flutter build apk --release
```

Build AAB:

```bash
flutter build appbundle --release
```

## Notes

- Keep all secrets in environment files only.
- Do not commit API keys, payment keys, keystores, or production credentials.
- Use the `artifacts/` folder only for local release copies.
- Test backend, panels, consumer app, and delivery app together before sharing a build.
