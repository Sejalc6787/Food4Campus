# Delivery Partner App — User Flows

> Complete end-to-end flows for the **Delivery Partner** mobile application (Flutter).
> This is a separate app from the Customer app, designed for delivery personnel.

---

## 🎭 Role Served

| Role | Description |
|------|-------------|
| **Delivery Partner** | Accepts and delivers orders, manages earnings |

---

## 📱 Complete Screen Inventory

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 1 | Splash | `/splash` | 🔲 To Build |
| 2 | Onboarding | `/onboarding` | 🔲 To Build |
| 3 | Login (Phone + OTP) | `/login` | 🔲 To Build |
| 4 | Registration | `/register` | 🔲 To Build |
| 5 | Document Upload | `/documents` | 🔲 To Build |
| 6 | Verification Pending | `/verification` | 🔲 To Build |
| 7 | Home Dashboard | `/home` | 🔲 To Build |
| 8 | Available Orders | `/orders/available` | 🔲 To Build |
| 9 | Order Detail | `/orders/:id` | 🔲 To Build |
| 10 | Active Delivery | `/orders/:id/active` | 🔲 To Build |
| 11 | Navigation | `/orders/:id/navigate` | 🔲 To Build |
| 12 | Delivery Confirmation | `/orders/:id/complete` | 🔲 To Build |
| 13 | Earnings Dashboard | `/earnings` | 🔲 To Build |
| 14 | Earnings History | `/earnings/history` | 🔲 To Build |
| 15 | Withdrawal | `/earnings/withdraw` | 🔲 To Build |
| 16 | Order History | `/history` | 🔲 To Build |
| 17 | Profile | `/profile` | 🔲 To Build |
| 18 | Document Status | `/profile/documents` | 🔲 To Build |
| 19 | Support | `/support` | 🔲 To Build |

---

## 🔄 Flow 1: Onboarding & Registration

### 1.1 First Launch

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────┐
│   Splash    │────▶│   Onboarding    │────▶│    Login    │
│  (2 sec)    │     │  (4 slides)     │     │             │
└─────────────┘     └─────────────────┘     └─────────────┘
```

**Onboarding Slides:**
1. "Earn on Your Schedule" — Flexible working hours
2. "Quick Payouts" — Daily/weekly earnings withdrawal
3. "Easy Navigation" — In-app navigation to destinations
4. "Support 24/7" — Always available help

---

### 1.2 Registration Flow

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Login       │────▶│   OTP Verify    │────▶│  Basic Info     │
│  (Phone Input)  │     │  (6 digits)     │     │  (Name, Email)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
                                                        ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Verification   │◀────│ Document Upload │◀────│ Vehicle Details │
│    Pending      │     │  (ID, License)  │     │ (Type, Number)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Basic Info Screen:**
- Full name
- Email address
- Date of birth
- Emergency contact

**Vehicle Details Screen:**
- Vehicle type: Bicycle | Scooter | Motorcycle | Car
- Vehicle make & model
- Registration number
- Insurance expiry date

**Document Upload Screen:**
- Profile photo (selfie)
- Government ID (Aadhaar/PAN/Voter ID)
- Driving license (front & back)
- Vehicle registration certificate (RC)
- Insurance document
- Bank account details (for payouts)

**API Calls:**
- `POST /auth/send-otp` → Request OTP
- `POST /auth/verify-otp` → Verify OTP
- `POST /delivery/register` → Submit registration
- `POST /delivery/documents` → Upload documents
- `GET /delivery/verification-status` → Check status

---

### 1.3 Verification Pending

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│              🔄 VERIFICATION IN PROGRESS                         │
│                                                                  │
│              Your documents are being reviewed.                  │
│              This usually takes 24-48 hours.                     │
│                                                                  │
│              ┌─────────────────────────────────────┐            │
│              │ ✅ Profile Photo      Verified      │            │
│              │ 🔄 Government ID      In Review     │            │
│              │ 🔄 Driving License    In Review     │            │
│              │ ✅ Vehicle RC         Verified      │            │
│              │ ⚠️ Insurance          Expired       │            │
│              └─────────────────────────────────────┘            │
│                                                                  │
│              [Re-upload Insurance]                               │
│                                                                  │
│              Need help? [Contact Support]                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow 2: Home & Going Online

### 2.1 Home Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│  👋 Good Morning, Amit!                              [🔔] [👤]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │        You're OFFLINE                                    │    │
│  │                                                          │    │
│  │        ┌────────────────────────┐                       │    │
│  │        │    GO ONLINE     🟢    │                       │    │
│  │        └────────────────────────┘                       │    │
│  │                                                          │    │
│  │        Start accepting orders                           │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  📊 Today's Summary                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │    ₹495      │  │      8       │  │    32.5      │          │
│  │   Earned     │  │  Deliveries  │  │     km       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  🎯 Incentive Progress                                           │
│  Complete 12 deliveries to earn ₹100 bonus                      │
│  [████████░░░░░░░░] 8/12 deliveries                             │
│                                                                  │
│  📈 This Week                                                    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Mon  Tue  Wed  Thu  Fri  Sat  Sun                      │    │
│  │  ₹450 ₹520 ₹480 ₹610 ₹495  —    —                       │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Home Dashboard Components:**
- Online/Offline toggle (large, prominent)
- Today's earnings summary
- Delivery count
- Distance traveled
- Active incentive progress
- Weekly earnings chart
- Quick access: Earnings, History, Support

**API Calls:**
- `GET /delivery/profile` → Partner info
- `GET /delivery/earnings?period=today` → Today's stats
- `GET /delivery/incentives/active` → Current incentive targets

---

### 2.2 Going Online

```
┌─────────────────┐     ┌─────────────────┐
│  Tap "Go Online"│────▶│ Location Access │
│                 │     │   Permission    │
└─────────────────┘     └─────────────────┘
                                │
                        ┌───────┴───────┐
                        │   Granted?    │
                        └───────┬───────┘
                    Yes ┌───────┴───────┐ No
                        │               │
                        ▼               ▼
                ┌─────────────┐  ┌─────────────────┐
                │   ONLINE    │  │ Cannot go online│
                │  Listening  │  │ without location│
                └─────────────┘  └─────────────────┘
```

**Online State:**
- Status indicator: 🟢 ONLINE
- Continuous location updates to server
- Listening for order broadcasts
- Background service running

**API Calls:**
- `POST /delivery/status` → `{ status: 'online', location }`
- `WS /delivery/orders` → Subscribe to order broadcasts

---

## 🔄 Flow 3: Accepting Orders

### 3.1 New Order Notification

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  🔔 NEW ORDER                                          ⏱ 0:45   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │  🏪 Elato Main                                          │    │
│  │     123 MG Road (1.2 km away)                           │    │
│  │                                                          │    │
│  │  📍 Delivery to                                          │    │
│  │     456 Residency Road (2.5 km from restaurant)         │    │
│  │                                                          │    │
│  │  ─────────────────────────────────────────────────────  │    │
│  │                                                          │    │
│  │  📦 3 items                                              │    │
│  │  💳 Payment: Online (Collected)                         │    │
│  │                                                          │    │
│  │  💰 Estimated Earnings: ₹45                             │    │
│  │     Base: ₹25 + Distance: ₹20                           │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────┐    ┌─────────────────────┐            │
│  │      DECLINE        │    │      ACCEPT ✓       │            │
│  │                     │    │                     │            │
│  └─────────────────────┘    └─────────────────────┘            │
│                                                                  │
│                    Auto-decline in 45 seconds                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Order Notification Components:**
- Restaurant name & address
- Pickup distance
- Delivery address
- Delivery distance
- Item count
- Payment method (Online/COD)
- Estimated earnings breakdown
- Accept/Decline buttons
- Countdown timer (60 seconds)

**API Calls:**
- `POST /delivery/orders/:id/accept` → Accept order
- `POST /delivery/orders/:id/reject` → Decline order (with reason)

**WebSocket Events:**
```
Server → Partner: { event: 'order:available', data: Order }
Server → Partner: { event: 'order:expired', data: { orderId } }
```

---

### 3.2 Available Orders List

```
┌─────────────────────────────────────────────────────────────────┐
│  AVAILABLE ORDERS                                    [Filter 🔽] │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  🏪 Elato Main → 📍 Residency Road          ₹45 💰      │    │
│  │     1.2 km pickup • 2.5 km delivery • 3 items          │    │
│  │     💳 Online                               [Accept]    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  🏪 Pizza Palace → 📍 Koramangala           ₹55 💰      │    │
│  │     0.8 km pickup • 3.2 km delivery • 2 items          │    │
│  │     💵 COD: ₹450                            [Accept]    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  🏪 Biryani House → 📍 HSR Layout           ₹70 💰      │    │
│  │     2.0 km pickup • 4.5 km delivery • 5 items          │    │
│  │     💳 Online                               [Accept]    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow 4: Active Delivery

### 4.1 Order Accepted → Pickup

```
┌─────────────────────────────────────────────────────────────────┐
│  ORDER #1042                                         [Support]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  STEP 1 OF 3: PICKUP                                    🟢      │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │              [Map showing route to restaurant]           │    │
│  │                                                          │    │
│  │                        📍                                │    │
│  │                       You                                │    │
│  │                        │                                 │    │
│  │                        │ 1.2 km                          │    │
│  │                        │ 5 min                           │    │
│  │                        ▼                                 │    │
│  │                       🏪                                 │    │
│  │                   Elato Main                             │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🏪 ELATO MAIN                                                   │
│     123 MG Road, Bangalore                                       │
│     📞 Call Restaurant                                           │
│                                                                  │
│  📦 ORDER ITEMS (3)                                [View All ▼]  │
│     • 2x Paneer Tikka (Full)                                    │
│     • 4x Butter Naan                                             │
│     • 1x Gulab Jamun                                             │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │           NAVIGATE TO RESTAURANT       🧭               │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              PICKED UP ORDER        ✓                   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Actions:**
- Navigate → Opens Google Maps / in-app navigation
- Call Restaurant → Direct dial
- Picked Up → Confirm pickup, move to delivery step

**API Calls:**
- `PATCH /delivery/orders/:id/status` → `{ status: 'picked_up' }`

---

### 4.2 Picked Up → Delivery

```
┌─────────────────────────────────────────────────────────────────┐
│  ORDER #1042                                         [Support]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  STEP 2 OF 3: DELIVERY                                  🟡      │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │              [Map showing route to customer]             │    │
│  │                                                          │    │
│  │                        📍                                │    │
│  │                       You                                │    │
│  │                        │                                 │    │
│  │                        │ 2.5 km                          │    │
│  │                        │ 10 min                          │    │
│  │                        ▼                                 │    │
│  │                       🏠                                 │    │
│  │                   Customer                               │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🏠 DELIVERY ADDRESS                                             │
│     Rahul S.                                                     │
│     456 Residency Road, Apt 12                                   │
│     Bangalore - 560025                                           │
│     📞 Call Customer (masked)                                    │
│                                                                  │
│  📝 INSTRUCTIONS                                                 │
│     "Ring the bell twice. Don't knock."                         │
│                                                                  │
│  💳 PAYMENT: Online (Already Collected)                          │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │           NAVIGATE TO CUSTOMER       🧭                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              ARRIVED AT LOCATION     📍                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `PATCH /delivery/orders/:id/status` → `{ status: 'out_for_delivery' }`
- `PATCH /delivery/orders/:id/status` → `{ status: 'arrived' }`

---

### 4.3 Delivery Confirmation

```
┌─────────────────────────────────────────────────────────────────┐
│  ORDER #1042                                         [Support]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  STEP 3 OF 3: CONFIRM DELIVERY                          🟢      │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │        Enter customer's 4-digit delivery OTP             │    │
│  │                                                          │    │
│  │              ┌───┐ ┌───┐ ┌───┐ ┌───┐                    │    │
│  │              │ 1 │ │ 2 │ │ 3 │ │ 4 │                    │    │
│  │              └───┘ └───┘ └───┘ └───┘                    │    │
│  │                                                          │    │
│  │        Ask customer for OTP sent to their phone         │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ── OR ──                                                        │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │        📷 Take delivery photo (optional)                 │    │
│  │                                                          │    │
│  │        [Camera Preview / Tap to Capture]                 │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  💵 COD Collection (if applicable):                              │
│     Amount to collect: ₹483                                      │
│     [ ] Collected cash from customer                            │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              COMPLETE DELIVERY       ✓                  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `POST /delivery/orders/:id/complete` → `{ otp, photo?, codCollected? }`

---

### 4.4 Delivery Complete

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│                        🎉 DELIVERED!                             │
│                                                                  │
│                    Order #1042 completed                         │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │                EARNINGS FROM THIS DELIVERY               │    │
│  │                                                          │    │
│  │                      ₹70                                 │    │
│  │                                                          │    │
│  │                Base           ₹25                        │    │
│  │                Distance       ₹20                        │    │
│  │                Tip            ₹25                        │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ⭐ Rate the restaurant                                          │
│     ☆☆☆☆☆                                                       │
│     (Packaging, wait time, etc.)                                 │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              BACK TO HOME       →                       │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow 5: Earnings & Payouts

### 5.1 Earnings Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│  EARNINGS                              [Today ▼] [Withdraw 💳]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │              TOTAL EARNINGS                              │    │
│  │                                                          │    │
│  │                    ₹495                                  │    │
│  │                                                          │    │
│  │   8 deliveries • 32.5 km • 6.5 hours online             │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  📊 Breakdown                                                    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Base Earnings (8 × ₹25)                        ₹200    │    │
│  │  Distance Bonus                                 ₹145    │    │
│  │  Tips                                           ₹100    │    │
│  │  Incentive Bonus                                ₹50     │    │
│  │  ─────────────────────────────────────────────────────  │    │
│  │  TOTAL                                          ₹495    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🎯 Active Incentive                                             │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Complete 12 deliveries to earn ₹100 bonus              │    │
│  │  [████████░░░░░░░░] 8/12 deliveries                     │    │
│  │  4 more to go! Expires at 11:59 PM                      │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  📅 This Week                                                    │
│  [Bar chart: Mon-Sun daily earnings]                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

### 5.2 Withdrawal

```
┌─────────────────────────────────────────────────────────────────┐
│  WITHDRAW EARNINGS                                    [History]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  💰 Available Balance                                            │
│                                                                  │
│              ₹2,450                                              │
│                                                                  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  💳 Withdraw to Bank Account                                     │
│                                                                  │
│  Bank: HDFC Bank ****4521                                        │
│  Name: Amit Kumar                                                │
│  [Change Account]                                                │
│                                                                  │
│  Enter Amount                                                    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  ₹ [_______________]                      [Max: ₹2,450] │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Quick Select: [₹500] [₹1000] [₹2000] [All]                     │
│                                                                  │
│  ⏱ Processing Time: Instant (via UPI) / 1-2 days (Bank)         │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              WITHDRAW       →                           │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `GET /delivery/earnings` → Earnings data
- `GET /delivery/earnings/balance` → Available balance
- `POST /delivery/earnings/withdraw` → Initiate withdrawal
- `GET /delivery/earnings/history` → Payout history

---

## 🔄 Flow 6: Order History

```
┌─────────────────────────────────────────────────────────────────┐
│  ORDER HISTORY                        [Today ▼] [Export 📤]      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  TODAY (8 deliveries)                                            │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  #1042 • Elato Main → Residency Road          ₹70 💰   │    │
│  │  1:05 PM • 3.7 km • 18 min                    ⭐⭐⭐⭐⭐  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  #1038 • Pizza Palace → Koramangala           ₹55 💰   │    │
│  │  12:30 PM • 4.0 km • 22 min                   ⭐⭐⭐⭐☆  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  #1035 • Biryani House → HSR Layout           ₹85 💰   │    │
│  │  11:45 AM • 6.5 km • 28 min                   ⭐⭐⭐⭐⭐  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ... more deliveries ...                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow 7: Profile & Support

### 7.1 Profile

```
┌─────────────────────────────────────────────────────────────────┐
│  PROFILE                                              [Edit ✏️]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│         ┌─────────┐                                              │
│         │  👤    │  Amit Kumar                                  │
│         │ Photo  │  +91 98765 43210                             │
│         └─────────┘  amit@example.com                           │
│                                                                  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  🛵 Vehicle                                                      │
│     Honda Activa • KA-01-AB-1234                                │
│                                                                  │
│  📄 Documents                                      [View All →]  │
│     ✅ ID Verified • ✅ License Verified                        │
│     ⚠️ Insurance expires in 15 days                             │
│                                                                  │
│  🏦 Bank Account                                                 │
│     HDFC Bank ****4521                            [Change →]    │
│                                                                  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  📊 Stats (All Time)                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │    1,234     │  │   ₹45,600    │  │    4.8 ⭐    │          │
│  │  Deliveries  │  │   Earnings   │  │   Rating     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ─────────────────────────────────────────────────────────────  │
│                                                                  │
│  [⚙️ Settings]  [❓ Help & Support]  [🚪 Logout]                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

### 7.2 Support

```
┌─────────────────────────────────────────────────────────────────┐
│  HELP & SUPPORT                                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  🔍 Search FAQs                                                  │
│  [________________________________]                              │
│                                                                  │
│  ❓ Frequently Asked Questions                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  How do I withdraw my earnings?                     →   │    │
│  │  What if customer is not available?                 →   │    │
│  │  How do COD orders work?                            →   │    │
│  │  How are incentives calculated?                     →   │    │
│  │  How to update my documents?                        →   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🆘 Need More Help?                                              │
│                                                                  │
│  ┌───────────────────────┐  ┌───────────────────────┐          │
│  │  📞 Call Support      │  │  💬 Chat with Us      │          │
│  │  1800-123-4567        │  │  Avg response: 2 min  │          │
│  └───────────────────────┘  └───────────────────────┘          │
│                                                                  │
│  📝 Report an Issue                                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Select issue type:                                      │    │
│  │  • Order related                                         │    │
│  │  • Payment / Earnings                                    │    │
│  │  • App issues                                            │    │
│  │  • Account / Documents                                   │    │
│  │  • Other                                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔌 WebSocket Events

| Event | Direction | Payload |
|-------|-----------|---------|
| `order:available` | Server → Partner | Order details for acceptance |
| `order:expired` | Server → Partner | Order timed out |
| `order:cancelled` | Server → Partner | Order cancelled by customer |
| `order:assigned` | Server → Partner | Confirmation of assignment |
| `incentive:progress` | Server → Partner | Incentive milestone update |

---

## 📊 Analytics Events

| Event | When | Data |
|-------|------|------|
| `partner_online` | Goes online | `{ partnerId }` |
| `partner_offline` | Goes offline | `{ partnerId, duration }` |
| `order_accepted` | Accepts order | `{ orderId, responseTime }` |
| `order_rejected` | Declines order | `{ orderId, reason }` |
| `order_picked_up` | Picks up order | `{ orderId, pickupTime }` |
| `order_delivered` | Completes delivery | `{ orderId, deliveryTime }` |
| `withdrawal` | Initiates payout | `{ amount, method }` |
