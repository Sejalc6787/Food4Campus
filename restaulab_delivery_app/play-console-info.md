# Dharfar Delivery - Google Play Publishing Info

Prepared: 25 October 2026

Use this as a publishing worksheet. Values marked **verify** depend on the Play Console account, production backend, or current data practices and must not be guessed.

## App identity

| Play Console field | Value |
| --- | --- |
| App name | Dharfar Delivery |
| Android package name / application ID | `com.dharfar.delivery` |
| App type | App (not game) |
| Category suggestion | Business |
| Current source version | `0.1.12` |
| Current Android version code | `13` |
| Default production API | `https://api.dharfar.com/api/v1` |
| Privacy policy URL | `https://restaurant.dharfar.com/privacy-policy` (**update for delivery-partner data before submission**) |
| Terms URL | `https://restaurant.dharfar.com/terms` |
| Support email in current privacy page | `launchlysoftware@gmail.com` (**verify monitored**) |
| Developer/legal entity | Launchly Software Pvt Ltd (**Play developer account name must match its verified owner/legal details**) |

Package name becomes fixed for this Play app after creation. Do not create the listing under another ID.

## Store listing text

### Short description

`Manage Dharfar deliveries, track orders, navigate routes, and view your earnings.`

Within Play's 80-character short-description limit.

### Full description

```text
Dharfar Delivery is the delivery-partner app for managing assigned food orders.

Use the app to:
- View available, active, and completed deliveries
- Accept or reject eligible delivery requests
- Update order delivery status
- View pickup and drop-off details and open directions
- Share your delivery location while online so orders can be coordinated
- Review delivery earnings and submit eligible withdrawal requests
- Submit and manage delivery-partner profile and verification documents

Access is available to approved Dharfar delivery partners. A registered account and an active internet connection are required. Location permission is required for location-dependent delivery work and may be unavailable when permission is denied.

Dharfar Delivery is operated by Launchly Software Pvt Ltd.
``` 

Confirm every listed capability is enabled in the production release and backend before submission. Remove any feature not available to reviewers/users.

### Store assets to prepare

- App icon: use delivery-specific 512 x 512 PNG; inspect `assets/android/play_store_512.png` before reusing because it may be shared branding, not delivery-specific.
- Feature graphic: 1024 x 500 PNG or JPEG.
- Phone screenshots: capture real delivery-app screens on supported Android devices; no mock functionality or misleading claims.
- Tablet screenshots: add if the app supports tablet layouts and Play Console requests them.
- Promo video: optional.

## Play Console setup

1. Create app with the identity values above; select default language and free/paid status (**verify business decision**).
2. Complete Main store listing with title, descriptions, icon, screenshots, feature graphic, category, and contact details.
3. In **App content**, complete privacy policy, ads, app access, target audience, content rating, data safety, and any declarations shown by Console.
4. Create an internal testing release first. Verify install, login, location permission, order flow, document upload, and backend connectivity before closed/production release.
5. Upload an AAB signed with the delivery app's configured upload key. Enroll in Play App Signing when prompted and securely back up the upload keystore and passwords.

Google Play requires new apps and app updates submitted from 31 August 2026 to target Android 16 / API 36 or higher. This project uses Flutter's `flutter.targetSdkVersion`; the checked-in Flutter SDK currently resolves that default to API 36. Confirm the uploaded AAB's target SDK in Play Console before release.

## Critical release signing check

`android/app/build.gradle.kts` currently falls back to the **debug signing key** if `important/keys/delivery-key.properties` is absent or invalid. Do not upload an AAB built under that fallback. Configure a dedicated delivery upload keystore first, verify its certificate, and ensure release signing fails instead of silently using debug signing. Do not reuse the customer app's upload key. Keep keystore and passwords out of Git and this document.

Configured file expected by this app:

```text
important/keys/delivery-key.properties
```

Then build from `restaulab_delivery_app`:

```bash
flutter pub get
flutter build appbundle --release \
  --dart-define=DELIVERY_API_BASE_URL=https://api.dharfar.com/api/v1
```

Expected output:

```text
build/app/outputs/bundle/release/app-release.aab
```

Current source version is `0.1.12+13`. Before each later upload, increment `version:` in `pubspec.yaml` (the integer after `+`) to a number greater than the last Play upload. Keep version name appropriate for the release.

## App access for Google review

The app requires a registered, approved delivery-partner account. In **App access**, select that access is restricted and provide:

- A dedicated reviewer phone/account created on the production backend.
- Working sign-in instructions and any OTP/review process supported by the live app.
- Steps to reach the dashboard, assigned/available order screen, order details, location-dependent flow, profile/compliance documents, and earnings.
- Test data or seeded orders needed to exercise key features.
- A reviewer contact method if account access needs coordination.

Do not put a personal account, real user's credentials, or credentials that expire before review. Do not bypass location, payment, approval, or other production rules only for review. Verify the reviewer account works on a clean install before submitting.

## App content declarations - initial guidance

Answer according to the actual production build, SDKs, and server behavior:

| Console declaration | Guidance to verify |
| --- | --- |
| Ads | Likely **No**: no advertising SDK or ad display found in the delivery app dependency/config review. Re-check merged AAB dependencies before answering. |
| App access | **Restricted**: login and approved delivery-partner role required. Provide reviewer access details. |
| Target audience | Intended for delivery workers/adults, not children. Select audience accurately; do not select children. |
| Content rating | Answer questionnaire for a food-delivery work utility. No age-restricted content was identified in app screens reviewed. |
| Government apps / financial features / health | Do not claim government, healthcare, or consumer financial service. Earnings and withdrawal features are present; check the exact Play Console financial-features choices and describe them truthfully if asked. |
| News, user-generated content, browser, AI | No such core features identified in the delivery app. Confirm against final build. |
| Location permission | App declares coarse and precise location. It sends courier location to the backend for online status, delivery coordination, and live order functionality. Explain this prominently before permission prompt and accurately declare location use. |
| Background location | Main manifest does not declare `ACCESS_BACKGROUND_LOCATION`. Do not claim background-location access. Inspect the final merged manifest/AAB in case a dependency changes this. |
| Media/files | App allows delivery partners to upload verification material, including profile/selfie and address/document images. Declare the actual image/document data transmitted and retained by the service. |

## Data safety worksheet - validate before submitting

Play's Data safety declaration must match the app **and every included SDK**, backend behavior, and sharing with service providers/other users. Current UI/code indicates these data categories may apply; confirm retention, processors, and sharing with the backend/privacy owner:

| Likely data | Why it may apply | Verify in backend/policy |
| --- | --- | --- |
| Personal info: name, phone number, optional email | Delivery-partner login and profile | Whether email is actually collected; who can view partner contact details |
| Precise location | Courier location is sent while online and used for delivery/order coordination | Whether it continues in background, retention duration, and whether customer/restaurant can see live location |
| Photos | Profile/selfie and verification uploads | Storage provider, access controls, retention/deletion |
| Files and documents | Address proof and delivery-partner verification records | Exact document types, whether numbers are submitted, retention and access |
| App activity / app interactions | Order acceptance/status and delivery activity reach backend | Whether analytics or diagnostic SDKs collect separate interaction events |
| Financial information | Earnings balance and withdrawal request appear in app | Whether bank/payment account details are collected in this app or entered elsewhere; don't mark payment info collected unless it is |
| Device identifiers / diagnostics | No explicit analytics/crash SDK was found in the app's direct dependencies during this review | Inspect all transitive SDKs and Play's merged manifest before answering |

For each selected type, answer collection, sharing, purpose, required/optional, and ephemeral processing independently. Data sent to the app's backend is generally collected even if not sold. A processor acting only for the developer may qualify for a service-provider exception under Google's definitions; assess each recipient. Do not mark data ephemeral if stored in an account, order, or document record.

## Privacy policy blocker

Current public policy URL is live project URL, but page metadata and policy title explicitly describe the **Customer App** and focus on customer/order/payment data. Delivery app collects courier-specific profile, location, and verification documents. Update/publish a policy that explicitly covers Dharfar Delivery and delivery-partner data before submitting. It should state data categories, purposes, recipients/processors, retention, security, user rights, deletion/contact route, and location behavior. Keep `Launchly Software Pvt Ltd` clearly identified. Verify the final URL loads without login and is linked in the app and Play listing.

## Suggested review checklist

- [ ] Confirm package ID `com.dharfar.delivery` and version code are correct.
- [ ] Configure a dedicated delivery upload keystore; verify AAB signer is not the debug certificate.
- [ ] Inspect AAB in Play Console / Bundle Explorer; confirm target API 36 and final permissions.
- [ ] Test AAB via internal track on a clean Android install.
- [ ] Update and verify delivery-partner privacy policy and in-app link.
- [ ] Prepare functional reviewer account plus representative order/test data.
- [ ] Complete Data safety from actual production backend and merged dependency inventory.
- [ ] Provide verified developer support email and website/contact details.
- [ ] Upload screenshots, 512 x 512 icon, and 1024 x 500 feature graphic.
- [ ] Complete content rating, target audience, ads, app access, and other Console declarations.
- [ ] Review release notes and country availability; submit internal test before production.

## Official references

- [Set up your app on the Play Console dashboard](https://support.google.com/googleplay/android-developer/answer/9859454)
- [Create and set up your app](https://support.google.com/googleplay/android-developer/answer/9859152)
- [Prepare your app for review](https://support.google.com/googleplay/android-developer/answer/9859455)
- [Target API level requirements](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Data safety section](https://support.google.com/googleplay/android-developer/answer/10787469)
