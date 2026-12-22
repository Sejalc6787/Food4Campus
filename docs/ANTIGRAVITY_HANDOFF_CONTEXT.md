# Dharfar / ZOMATO_ID_1 Handoff Context

Last updated: 2026-07-25

This document is for continuing work in Antigravity IDE. It summarizes the working repo, product decisions, live deployment state, current local changes, and open tasks from the long Codex thread.

## Important Rule

Use this repo only:

```bash
/Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1
```

Do not continue in:

```bash
/Users/ajiteshvishwakarma/Downloads/ELATO_LATEST/elato
```

That older folder caused wrong builds/deploys earlier.

## Product

Project name: Dharfar

Original base was Elato / IsoftwareLab restaurant white-label code. Current goal is Dharfar food ordering product:

- Consumer app: Zomato-like food ordering.
- Delivery partner app: delivery login, compliance, live orders, maps, OTP delivery completion.
- Admin panel: platform admin.
- Restaurant panel: restaurant owner/kitchen workflow.
- Backend: shared API for all apps and panels.

Elato/IsoftwareLab branding should not appear in apps or panels except old API domain still being used temporarily.

## Main Folders

```bash
restaurant-backend-isl      # Node/Express/Prisma backend
restaurant-web-isl          # Next.js admin + restaurant panels
restaulab_mobile            # Flutter consumer app
restaulab_delivery_app      # Flutter delivery partner app
assets                      # Dharfar branding/assets
important                   # local sensitive files / credentials, do not commit blindly
docs                        # project docs and status sheets
```

## Tech Stack

- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, Socket.IO, PM2.
- Web panels: Next.js, React, TypeScript.
- Consumer app: Flutter.
- Delivery app: Flutter.
- Storage: Cloudflare R2 for images/uploads.
- Payments: Cashfree live integration in progress/done partly, final UPI behavior depends on Cashfree whitelist.
- OTP: Godspeed / LiveAir SMS API using Launchly approved sender/template.
- Realtime: Socket.IO + polling fallback.
- Maps: Flutter map / OpenStreetMap currently used for app map work.

## Live Domains

Current working public endpoints:

```text
API: https://apifood.isoftwarelab.com/api/v1
Admin panel: https://adminpanel.dharfar.com
Restaurant panel: https://restaurant.dharfar.com
```

Old admin URL `https://adminfood.isoftwarelab.com/` was previously mixed with other hosted apps and sometimes pointed to a wrong site. Prefer Dharfar domains above.

Note: API domain is still `apifood.isoftwarelab.com`; user wants Dharfar-related API domain eventually. Keep app `API_BASE_URL` synced with whichever domain is live.

## VPS / Deployment

Hostinger VPS:

```text
IPv4: 147.93.104.187
SSH user: root
Remote backend path: /root/restaurant-isl/backend
Remote frontend path: /root/restaurant-isl/frontend
PM2 backend app: restaurant_backend
PM2 frontend app: restaurant_frontend
```

Do not paste secrets into docs. SSH password and cloud/payment secrets were shared in chat and/or files, but should be handled via secure vault, terminal prompt, or existing `.env`.

Backend live `.env` is on VPS:

```bash
/root/restaurant-isl/backend/.env
```

Important `.env` expectations:

```text
TENANT_ID=dharfar
DEMO_MODE=false for live OTP/payment
DEMO_MODE=true for local demo OTP 123456
SMS_PROVIDER=godspeed
GODSPEED_SMS_SENDER=LNCHLY
GODSPEED_SMS_TEMPLATE_ID=1707177830570453979
CASHFREE_ENVIRONMENT=production
R2_BUCKET=dharfar
```

## Local Run Commands

Backend on `localhost:3001`:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaurant-backend-isl
npm install
npm run db:generate
PORT=3001 npm run dev
```

Panel on `localhost:3000`:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaurant-web-isl
npm install
npm run dev
```

Consumer app on physical device:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_mobile
flutter devices
flutter run -d <DEVICE_ID> \
  --dart-define=API_BASE_URL=http://<YOUR_LAPTOP_LAN_IP>:3001/api/v1 \
  --dart-define=ADMIN_PANEL_URL=http://<YOUR_LAPTOP_LAN_IP>:3000 \
  --dart-define=TENANT_ID=dharfar
```

Delivery app on physical device:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_delivery_app
flutter devices
flutter run -d <DEVICE_ID> \
  --dart-define=API_BASE_URL=http://<YOUR_LAPTOP_LAN_IP>:3001/api/v1 \
  --dart-define=ADMIN_PANEL_URL=http://<YOUR_LAPTOP_LAN_IP>:3000 \
  --dart-define=TENANT_ID=dharfar
```

Live API build/run defines:

```bash
--dart-define=API_BASE_URL=https://apifood.isoftwarelab.com/api/v1
--dart-define=ADMIN_PANEL_URL=https://adminpanel.dharfar.com
--dart-define=TENANT_ID=dharfar
```

## Build Commands

Consumer APK:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_mobile
flutter build apk --release \
  --dart-define=API_BASE_URL=https://apifood.isoftwarelab.com/api/v1 \
  --dart-define=ADMIN_PANEL_URL=https://adminpanel.dharfar.com \
  --dart-define=TENANT_ID=dharfar
```

Consumer AAB:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_mobile
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://apifood.isoftwarelab.com/api/v1 \
  --dart-define=ADMIN_PANEL_URL=https://adminpanel.dharfar.com \
  --dart-define=TENANT_ID=dharfar
```

Delivery APK:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_delivery_app
flutter build apk --release \
  --dart-define=API_BASE_URL=https://apifood.isoftwarelab.com/api/v1 \
  --dart-define=ADMIN_PANEL_URL=https://adminpanel.dharfar.com \
  --dart-define=TENANT_ID=dharfar
```

Delivery AAB:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1/restaulab_delivery_app
flutter build appbundle --release \
  --dart-define=API_BASE_URL=https://apifood.isoftwarelab.com/api/v1 \
  --dart-define=ADMIN_PANEL_URL=https://adminpanel.dharfar.com \
  --dart-define=TENANT_ID=dharfar
```

## Data / Seeds

Main demo seed discussions:

- User wanted clean demo data with only a few restaurants and food items.
- A Bhopal demo seed exists but user requested no visible "Bhopal" text in seeded data.
- Earlier large seed created many items; current target is small clean demo.
- Seed command seen:

```bash
cd restaurant-backend-isl
npm run db:seed:bhopal-demo
```

There was one historical seed error:

```text
Unique constraint failed on Wallet (tenantId, ownerType, ownerId)
```

Fix was to use upsert/delete wallet conflicts in seed.

## Panels

Admin panel and restaurant panel must be separate domains:

```text
https://adminpanel.dharfar.com
https://restaurant.dharfar.com
```

Expected behavior:

- Both should open direct login screen, no landing/portal selection screen.
- Admin panel title: `Dharfar - Admin Panel`
- Restaurant panel title: `Dharfar - Restaurant Panel`
- Admin panel creates restaurant owner credentials.
- Restaurant login uses owner credentials approved/created by admin.
- Wrong restaurant credentials should show approved-access error, not generic broken UI.
- Admin panel should not show old IsoftwareLab/Elato branding.
- Restaurant panel and kitchen workflow should be unified for owner account.

Removed/hidden panel texts earlier:

- Platform operations
- APPROVED ACCESS ONLY
- Manage restaurants, owners, operations, and platform settings.
- Manage your restaurant, kitchen, orders, and menu from one workspace.
- Outlets
- Menus
- RBAC

## Consumer App Requirements Covered

Client requirements tracked during chat:

- Zomato-like homepage UI.
- Promotional banners first.
- Multi-vendor listings.
- Food categories and dish suggestions.
- Banner text: "30-40% lower prices than Swiggy & Zomato".
- Discount badge on dish suggestions.
- Location auto fetch.
- Restaurant filtering within 12 km was implemented, then disabled/bypass requested for testing.
- Cart portion size option removed.
- Checkout amount mismatch fixed/iterated several times.
- Search item click should open item detail, not directly add to cart.
- Order success should sync backend/admin/restaurant panels.
- Rating/reviews should be real and synced, not fake/demo.
- Track order should show live map, delivery partner, restaurant, customer route.
- Customer should see delivery boy name/number in order details.
- Customer should see unique delivery OTP in app for delivery completion.

Latest consumer-side change in current local work:

- Order success screen now displays food item names as primary info instead of raw Order ID.
- Order reference still shown as secondary info.
- Cashfree UPI native intent integration exists in checkout.

## Delivery App Requirements Covered

Delivery app expected workflow:

1. Login with phone number.
2. Live OTP via SMS when `DEMO_MODE=false`; demo OTP `123456` when `DEMO_MODE=true`.
3. Delivery partner enters full name.
4. Upload compliance documents from device, not URL.
5. Admin reviews and approves partner.
6. Approved partner can go online.
7. Online partner gets order offer.
8. Partner can Accept/Decline.
9. If Decline, order goes to next eligible partner.
10. Partner can handle only one active delivery at a time.
11. Partner sees restaurant and customer name/phone/address.
12. Delivery progress:
    - accepted
    - reached pickup
    - picked up / out for delivery
    - at doorstep
    - delivered with customer OTP
13. Payment collection method captured in delivery app: cash/UPI.
14. Earnings/wallet should reflect real order settlement.

Latest delivery-side changes in current local work:

- New order alert service added:
  - system alert sound
  - haptic vibration
  - no duplicate alert on every refresh
- Shell-level popup added:
  - "New delivery request"
  - Accept / Decline buttons
  - shows restaurant, pickup, drop, items, earning, payment method
- Offline state UI added.
- No internet state UI added.
- Service not available / no order state UI added.

These delivery app UI changes need new APK/AAB build.

## Backend Dispatch Logic

Current backend auto-assignment behavior:

- Triggered when order becomes `CONFIRMED`.
- Only `DELIVERY` orders are auto-assigned.
- Priority:
  - fresh online verified delivery partners near restaurant
  - fallback verified active free partners
- Active delivery partner cannot get second active order.
- Active statuses considered busy:
  - CONFIRMED
  - PREPARING
  - READY
  - OUT_FOR_DELIVERY
- Decline flow:
  - delivery partner rejects assigned order
  - backend clears assignment
  - backend calls `autoAssignDeliveryPartner(orderId, { excludePartnerIds: [declinedPartnerId] })`
  - next eligible delivery partner receives order

Latest backend files touched:

```bash
restaurant-backend-isl/src/shared/utils/delivery-assignment.ts
restaurant-backend-isl/src/modules/delivery/delivery.controller.ts
```

Backend was built successfully with:

```bash
npm run build
```

Backend latest dispatch change was deployed live to VPS and `restaurant_backend` PM2 restarted/saved.

## Payment / Cashfree

Cashfree is the intended live payment method.

Known context:

- Cashfree live credentials were placed in backend `.env`.
- Cashfree webhook key was provided and applied earlier.
- UPI failed with:

```text
NOT_AVAILABLE is not a trusted source. App should be installed from play store or another whitelisted app store
```

- Device check showed installer package:

```text
installerPackageName=com.android.vending
```

- Play App Signing SHA-256 shared for Cashfree whitelisting:

```text
97:C7:14:83:C7:59:A2:AC:17:57:2B:4B:7A:23:F5:42:40:9B:DD:F1:BF:C6:29:CF:4D:06:14:C5:C8:BF:88:27
```

Cashfree client must whitelist package/app signing details for UPI to work reliably in Play internal testing.

Finance tabs should show transaction mode:

- CASH
- UPI
- online payment status
- collection by delivery partner where applicable

## OTP / SMS

Provider: Godspeed / LiveAir.

Working API template from chat:

```text
Your verification code is {#var#} Use this OTP to complete your login. Do not share this code with anyone. -Launchly
```

Sender ID:

```text
LNCHLY
```

DLT Template ID:

```text
1707177830570453979
```

Route issue:

- Route 4 caused issues.
- Route 2 started working.

Consumer OTP was confirmed working after backend env update.
Delivery app should use same backend OTP flow.

## Cloudflare R2

R2 bucket:

```text
dharfar
```

Public development URL:

```text
https://pub-bffdd98ac363427d8de5af6111f4f2d3.r2.dev
```

R2 integration goal:

- All uploaded images from admin panel should store in R2.
- Food item images, banners, partner document uploads should use upload APIs.
- Do not commit R2 token/secret in docs.
- R2 secrets are in `.env` / `important/` local files.

## Play Console

Consumer app package:

```text
com.dharfar.app
```

Known note:

- Play Console showed "Dharfar com.dharfar.app Draft app Temporary app name..." because app was unreviewed/draft.
- Internal testing can show "No items found" if release not fully rolled out, tester not opted in correctly, wrong account, artifact not active, or Play review processing not complete.
- AAB builds are for Play Console.
- APK builds are for direct sharing/testing, but Cashfree UPI may require Play-installed trusted source.

## Client Message Context

Past client-facing status messages:

- OTP service has been done.
- New order auto-refresh works in panel.
- Browser cannot auto-play order sound before user interaction due browser policy, so sound is not practical/reliable in web panels.
- New order will auto-fetch without manual reload.
- Testing integrations continue; APK/app links to be shared after validation.

## Current Local Git State

At time of this doc, local files modified include:

```bash
restaulab_delivery_app/lib/src/core/alerts/new_order_alert_service.dart
restaulab_delivery_app/lib/src/core/router/delivery_shell.dart
restaulab_delivery_app/lib/src/features/dashboard/data/delivery_repository.dart
restaulab_delivery_app/lib/src/features/dashboard/presentation/home_screen.dart
restaulab_delivery_app/lib/src/features/orders/presentation/orders_screen.dart
restaulab_delivery_app/lib/src/shared/widgets/app_state_panel.dart
restaulab_delivery_app/pubspec.yaml
restaulab_mobile/android/app/src/main/AndroidManifest.xml
restaulab_mobile/lib/core/router/app_router.dart
restaulab_mobile/lib/features/cart/presentation/screens/checkout_screen.dart
restaulab_mobile/lib/features/cart/presentation/screens/order_success_screen.dart
restaulab_mobile/lib/features/cart/presentation/screens/payment_failed_screen.dart
restaulab_mobile/pubspec.yaml
restaurant-backend-isl/src/modules/delivery/delivery.controller.ts
restaurant-backend-isl/src/shared/utils/delivery-assignment.ts
```

Important:

- Backend dispatch changes were deployed live.
- App UI changes were not necessarily built into APK/AAB yet.
- Do not overwrite user changes in dirty files.
- Before committing, run `git diff` and confirm all changes are intended.

## Validation Already Run

Latest checks passed:

```bash
cd restaurant-backend-isl
npm run build
```

```bash
cd restaulab_delivery_app
flutter analyze lib/src/core/router/delivery_shell.dart \
  lib/src/features/dashboard/data/delivery_repository.dart \
  lib/src/features/dashboard/presentation/home_screen.dart \
  lib/src/features/orders/presentation/orders_screen.dart \
  lib/src/shared/widgets/app_state_panel.dart
```

```bash
cd restaulab_mobile
flutter analyze lib/features/cart/presentation/screens/checkout_screen.dart \
  lib/features/cart/presentation/screens/order_success_screen.dart \
  lib/core/router/app_router.dart
```

## Known Important Issues / Next Work

High priority:

- Build new Delivery APK/AAB because popup/sound/vibration changes are app-side.
- Test Rapido-like accept/decline with two online partners:
  1. Place consumer order.
  2. Confirm from restaurant panel.
  3. First partner receives popup.
  4. First partner declines.
  5. Backend assigns next partner.
  6. Next partner receives popup.
- Confirm app sound/vibration works on real device when app is foreground.
- Test delivery partner can accept only one active order.
- Test order details show correct customer/restaurant/delivery contact info in all panels/apps.
- Test amount consistency:
  - cart
  - checkout
  - order history
  - admin panel
  - restaurant panel
  - delivery earnings
  - wallet/finance
- Test Cashfree UPI only after Cashfree whitelisting confirms package/SHA.
- Verify OTP in consumer and delivery apps with `DEMO_MODE=false`.
- Continue live map precision:
  - delivery partner location permission
  - restaurant location mandatory on onboarding
  - customer selected address coordinates
  - admin/restaurant/consumer/delivery live location views

Medium priority:

- Replace API domain with Dharfar-branded API domain when DNS/proxy ready.
- Clean visible seed text so no Bhopal name appears if user wants generic city demo.
- Ensure all images upload to R2 from admin panel and apps.
- Review `.gitignore` so secrets, APK/AAB, `.DS_Store`, local keystores are not committed.
- Push changes after user approval.

## Deployment Pattern Used

Backend minimal deployment used during chat:

1. Build local backend:

```bash
cd restaurant-backend-isl
npm run build
```

2. Copy changed TS and compiled JS/JS map to VPS `/tmp`.
3. Copy from `/tmp` to:

```bash
/root/restaurant-isl/backend/src/...
/root/restaurant-isl/backend/dist/...
```

4. Restart:

```bash
pm2 restart restaurant_backend --update-env
pm2 save
```

5. Quick public API check:

```bash
curl -fsS --max-time 10 https://apifood.isoftwarelab.com/api/v1/restaurants?limit=1
```

Full deploy should ideally be scripted instead of manual file copy.

## Safe Continuation Checklist

Before any new work:

```bash
cd /Users/ajiteshvishwakarma/Downloads/ZOMATO_ID_1
git status --short
git diff --stat
```

Before app build:

```bash
flutter clean
flutter pub get
flutter analyze
```

Before backend deploy:

```bash
cd restaurant-backend-isl
npm run build
```

Before commit:

```bash
git diff
git status --short
```

Do not include secrets in commits.

