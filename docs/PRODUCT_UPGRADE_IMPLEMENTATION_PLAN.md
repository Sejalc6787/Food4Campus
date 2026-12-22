# Product Upgrade Implementation Plan

This plan turns the current IsoftwareLab Restaurant White Label Template into a
more production-ready food delivery platform, closer to the user expectations set
by apps like Swiggy and Zomato.

The goal is not to copy another product feature-for-feature. The goal is to make
this template reliable, real-time, operationally useful, and easy to white-label
for new restaurant, cloud kitchen, and marketplace clients.

## Current Baseline

The repository already has the right product shape:

- Backend API with Express, TypeScript, Prisma, PostgreSQL, JWT auth, tenant
  resolution, orders, checkout, cart, restaurants, menu, reviews, admin, kitchen,
  delivery, media, and Socket.io basics.
- Admin, restaurant, and kitchen dashboard in Next.js.
- Consumer Flutter app with auth, restaurant discovery, cart, checkout, orders,
  tracking screen, reviews, favorites, profile, and tenant theming.
- Delivery partner Flutter app with OTP login, profile, available/active/history
  order lists, and earnings.
- Local seeds for admin, kitchen, owner, delivery partner, demo orders, and full
  QA data.

The biggest missing layer is production behavior: live events, assignment
automation, richer tracking, payment reconciliation, operational dashboards,
notification reliability, and release hardening.

## Product Targets

1. Customer app should feel live, searchable, offer-driven, and trustworthy.
2. Delivery app should support real field operations, not just list viewing.
3. Kitchen/restaurant panel should reduce order mistakes and prep delays.
4. Admin panel should let an operator run dispatch, refunds, payouts, zones,
   menus, users, offers, and support from one place.
5. Backend should be tenant-safe, event-driven, auditable, observable, and easy
   to deploy for new clients.

## Phase 0: Stabilize The Template

Priority: must do before heavy product work.

Backend:

- Add a single health/readiness contract:
  - `GET /health` for process health.
  - `GET /api/v1/system/readiness` for DB, env, queue/socket status.
- Add API response consistency for errors, validation failures, and auth expiry.
- Confirm all existing seed commands are idempotent:
  - `npm run db:seed`
  - `npm run db:seed:credentials`
  - `npm run db:seed:full-test`
- Add smoke tests for:
  - admin login
  - customer OTP login
  - delivery OTP login
  - restaurant list
  - cart create/update
  - checkout create order
  - admin dispatch list
  - delivery available/active/history list

Web:

- Add a small admin "System Status" page using readiness API.
- Add empty/error/loading states consistently to key admin pages.
- Confirm local env docs and production env docs are separate.

Mobile:

- Add a visible API connection error state.
- Add token expiry handling and auto logout.
- Confirm Android emulator API base URL docs are correct.

Acceptance:

- A new developer can run DB, backend, web, customer app, and delivery app using
  README commands without touching old Elato credentials.
- All seeded demo logins work locally.
- Basic smoke test command passes.

## Phase 1: Real-Time Order Lifecycle

Priority: highest product impact.

Backend:

- Replace generic socket rooms with typed event rooms:
  - `tenant:{tenantId}`
  - `customer:{userId}`
  - `restaurant:{restaurantId}`
  - `kitchen:{restaurantId}`
  - `delivery:{deliveryPartnerId}`
  - `admin:{tenantId}`
- Emit typed events whenever order state changes:
  - `order.created`
  - `order.accepted`
  - `order.rejected`
  - `order.preparing`
  - `order.ready`
  - `order.assigned`
  - `order.picked_up`
  - `order.out_for_delivery`
  - `order.delivered`
  - `order.cancelled`
  - `order.refund_requested`
- Add order event audit rows in DB or reuse `OrderStatusHistory` with richer
  metadata:
  - actor id
  - actor role
  - source app
  - previous status
  - new status
  - timestamp
  - note/reason
- Add kitchen acceptance API:
  - accept order
  - reject order with reason
  - update prep time
  - mark ready
- Add delivery lifecycle API:
  - accept assignment
  - reject assignment with reason
  - arrived at pickup
  - pickup OTP/proof
  - start delivery
  - delivered OTP/proof

Admin/Kitchen Web:

- Make dispatch board live through Socket.io.
- Make kitchen order board live with sound alert for new orders.
- Add order status timeline drawer.
- Add quick filters:
  - unaccepted
  - preparing
  - ready
  - unassigned
  - late pickup
  - late delivery

Consumer App:

- Connect order tracking screen to live order events.
- Show current order step, ETA, restaurant status, assigned rider, and support
  action.
- Add push/local notification hooks for major order updates.

Delivery App:

- Add actionable active order screen:
  - accept/reject
  - pickup details
  - customer details
  - navigation buttons
  - pickup confirmation
  - delivery confirmation
- Add online/offline shift status connected to backend.

Acceptance:

- Creating an order updates admin, kitchen, customer, and delivery surfaces
  without manual refresh.
- A kitchen user can accept and mark an order ready.
- Admin can assign a delivery partner and the delivery app receives it.
- Delivery partner can complete the order lifecycle.
- Customer tracking updates in real time.

## Phase 2: Dispatch And Delivery Operations

Priority: required for real marketplace operations.

Backend:

- Add delivery partner location pings:
  - `POST /api/v1/delivery/location`
  - store latest latitude, longitude, heading, speed, battery, updatedAt.
- Add assignment candidate API:
  - nearby online delivery partners
  - distance from pickup
  - current active orders
  - KYC/vehicle eligibility
- Add manual assignment and auto-assignment strategy:
  - nearest available
  - least active load
  - zone-restricted
  - restaurant-preferred pool
- Add delivery SLA calculations:
  - pickup SLA
  - drop SLA
  - late reason
  - breach flag
- Add cash collection ledger rules.

Admin Web:

- Upgrade dispatch into a real command center:
  - live order columns
  - delivery partner availability
  - assignment suggestions
  - late order highlighting
  - cash due indicator
  - rider call/action shortcuts
- Add map view after location API exists.

Delivery App:

- Background or periodic foreground location updates.
- Online/offline shift start/end.
- Earnings detail by order.
- Cash collected and cash deposit summary.
- Rejection reasons and availability reason.

Acceptance:

- Admin can see which delivery partners are online and assign based on proximity.
- Delivery app updates rider location while online.
- Active orders show SLA risk.

## Phase 3: Consumer App Growth Features

Priority: improves conversion and repeat usage.

Consumer App:

- Improve search:
  - restaurant search
  - dish search
  - cuisine filters
  - veg/non-veg filter
  - rating, price, delivery time, offer filters
- Add collections:
  - top rated
  - fastest delivery
  - offers near you
  - newly added
  - pure veg
  - late night
- Add reorder from past orders.
- Add schedule order support.
- Add saved addresses with map pin refinement.
- Add better coupon discovery in cart.
- Add refund/support entry points from order details.
- Add membership placeholder only if client wants subscription.

Backend:

- Add search endpoint that supports query, filters, sort, pagination.
- Add restaurant availability and delivery ETA fields in restaurant list.
- Add coupon eligibility preview endpoint.
- Add reorder endpoint.
- Add scheduled order fields and cron handling.

Acceptance:

- Customer can find food faster, apply valid offers, reorder quickly, and track
  order support/refund paths.

## Phase 4: Restaurant And Kitchen Productivity

Priority: important for B2B clients.

Kitchen/Restaurant Web:

- KOT print support.
- New order sound and persistent attention state.
- Prep time update per order.
- Busy mode:
  - restaurant temporarily closed
  - item unavailable
  - category unavailable
  - extended prep time
- Bulk stock update.
- Menu image upload moderation flow.
- Restaurant performance dashboard:
  - acceptance time
  - prep time
  - rejection/cancellation rate
  - top items
  - low stock items

Backend:

- Add item availability history.
- Add restaurant busy mode settings.
- Add menu image approval status.
- Add KOT printable payload.

Acceptance:

- Kitchen can run a live shift without admin intervention.
- Restaurant owner can manage stock and prep pressure quickly.

## Phase 5: Payments, Refunds, Wallets, And Payouts

Priority: required before production money flow.

Backend:

- Harden Razorpay order creation, payment verification, and webhook handling.
- Add payment reconciliation table or structured payment event metadata.
- Add refund request lifecycle:
  - requested
  - approved
  - rejected
  - processed
  - failed
- Add payout lifecycle:
  - restaurant payout
  - delivery partner payout
  - RazorpayX/manual payout modes
- Add wallet transactions with immutable ledger rules.
- Add idempotency keys for payment-sensitive endpoints.

Admin Web:

- Add reconciliation dashboard.
- Add refund approval queue.
- Add payout approval and retry queue.
- Add cash collection settlement page improvements.

Acceptance:

- No stock deduction or financial mutation happens before confirmed payment
  success.
- Payment webhooks are idempotent.
- Admin can trace every payment/refund/payout from one screen.

## Phase 6: White-Label Production Hardening

Priority: required for selling this as a reusable template.

Backend:

- Tenant-specific env validation.
- Tenant-specific feature flags.
- Tenant-specific payment keys.
- Tenant-specific support contact and legal links.
- Tenant-safe media paths.
- Audit log for admin actions.
- Rate limiting and request logging.
- Sentry/OpenTelemetry hooks or equivalent.

Web/Mobile:

- Build-time client branding checklist:
  - app name
  - icons
  - splash
  - bundle/package id
  - API URL
  - tenant id
  - colors
  - legal URLs
  - support contacts
- Add a client launch checklist document.

Acceptance:

- A new client build can be created without source-code guessing.
- No old client credentials, domains, or names are required for a new tenant.

## Suggested Execution Order

Sprint 1:

- Phase 0 backend readiness API.
- Phase 0 smoke tests.
- Phase 1 typed socket event service.
- Phase 1 order status audit metadata.

Sprint 2:

- Kitchen accept/reject/ready APIs.
- Admin dispatch live updates.
- Kitchen live board updates.
- Consumer tracking event listener.

Sprint 3:

- Delivery accept/reject/pickup/deliver lifecycle.
- Delivery online/offline and shift integration.
- Admin assignment UX improvements.

Sprint 4:

- Rider location API.
- Dispatch candidate suggestions.
- Delivery SLA highlighting.
- Customer live rider tracking.

Sprint 5:

- Search/filter upgrade.
- Coupon eligibility preview.
- Reorder.
- Scheduled order groundwork.

Sprint 6:

- Payment reconciliation.
- Refund workflow.
- Payout workflow.
- Audit logs and production observability.

## First Implementation Ticket

Start with this ticket because it unlocks all live product behavior.

Title: Add typed real-time order event pipeline.

Backend tasks:

- Create an `order-events` service around Socket.io.
- Add typed room helpers for tenant, admin, restaurant, kitchen, customer, and
  delivery users.
- Emit order events from order, kitchen, admin dispatch, and delivery lifecycle
  mutations.
- Store event metadata in `OrderStatusHistory`.
- Add tests for event payload shape and status history writes.

Web tasks:

- Connect admin dispatch page to socket events.
- Refresh or patch order rows when relevant events arrive.
- Connect kitchen board to socket events.

Mobile tasks:

- Connect customer order tracking screen to order events.
- Add delivery app socket client after assignment APIs are in place.

Acceptance:

- Create one test order locally.
- Admin dispatch updates without clicking refresh.
- Kitchen board receives the order.
- Customer order tracking changes when kitchen/admin/delivery status changes.

## Local Verification Commands

Backend:

```bash
cd restaurant-backend-isl
npm ci
npm run db:generate
npm run build
npm run test
```

Web:

```bash
cd restaurant-web-isl
npm ci
npm run build
```

Customer app:

```bash
cd restaulab_mobile
flutter pub get
flutter analyze
```

Delivery app:

```bash
cd restaulab_delivery_app
flutter pub get
flutter analyze
```

Full local run:

```bash
docker compose up -d postgres

cd restaurant-backend-isl
npm run db:migrate:deploy
npm run db:seed
npm run db:seed:credentials
npm run dev

cd ../restaurant-web-isl
npm run dev
```

## Definition Of Done

A feature is done only when:

- Backend endpoint exists and is tenant-aware.
- Required DB migration or seed update exists.
- Admin/kitchen/customer/delivery surface is updated where relevant.
- Loading, empty, error, and permission states exist.
- Smoke path is documented.
- Build passes for touched apps.
- No production secret is committed.
- README or docs are updated if setup or behavior changes.
