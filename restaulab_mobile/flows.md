# Customer Mobile App — User Flows

> Complete end-to-end flows for the **Customer** mobile application (Flutter).
> Each flow represents a distinct user journey with screens, actions, and API calls.

---

## 🎭 Roles Served

| Role | Description |
|------|-------------|
| **Guest** | Unauthenticated user browsing the app |
| **Customer** | Authenticated user who can order, pay, and track |

---

## 📱 Complete Screen Inventory

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 1 | Splash | `/splash` | 🔲 To Build |
| 2 | Onboarding | `/onboarding` | 🔲 To Build |
| 3 | Login (Phone + OTP) | `/login` | ✅ HTML Ready |
| 4 | Registration | `/register` | 🔲 To Build |
| 5 | Home | `/home` | ✅ HTML Ready |
| 6 | Categories | `/categories` | ✅ HTML Ready |
| 7 | Search | `/search` | ✅ HTML Ready |
| 8 | Restaurant Detail | `/restaurant/:id` | ✅ HTML Ready |
| 9 | Menu (Full View) | `/restaurant/:id/menu` | ✅ HTML Ready |
| 10 | Item Customization | Modal | 🔲 To Build |
| 11 | Cart | `/cart` | ✅ HTML Ready |
| 12 | Address Add/Edit | `/address/edit` | 🔲 To Build |
| 13 | Checkout | `/checkout` | ✅ HTML Ready |
| 14 | Payment Processing | `/payment` | 🔲 To Build |
| 15 | Payment Failed | `/payment/failed` | ✅ HTML Ready |
| 16 | Order Success | `/order/success` | ✅ HTML Ready |
| 17 | Live Tracking | `/order/:id/track` | ✅ HTML Ready |
| 18 | Order Invoice | `/order/:id/invoice` | ✅ HTML Ready |
| 19 | Order History | `/orders` | ✅ HTML Ready |
| 20 | Reviews | `/reviews` | ✅ HTML Ready |
| 21 | Profile | `/profile` | ✅ HTML Ready |
| 22 | Favorites | `/favorites` | 🔲 To Build |
| 23 | Notifications | `/notifications` | 🔲 To Build |

---

## 🔄 Flow 1: Onboarding & Authentication

### 1.1 First Launch (Guest)

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────┐
│   Splash    │────▶│   Onboarding    │────▶│    Home     │
│  (2 sec)    │     │  (3 slides)     │     │  (Guest)    │
└─────────────┘     └─────────────────┘     └─────────────┘
                            │
                            │ "Get Started"
                            ▼
                    ┌─────────────────┐
                    │     Login       │
                    │  (Phone Input)  │
                    └─────────────────┘
```

**Screens:**
1. **Splash** — App logo, loading indicator, fetch tenant config
2. **Onboarding** — 3 slides: "Discover Restaurants", "Easy Ordering", "Fast Delivery"
3. **Login** — Phone number input with country code picker

**API Calls:**
- `GET /tenant/config` → Load branding, colors, features
- `POST /auth/send-otp` → Request OTP

---

### 1.2 OTP Verification

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────┐
│     Login       │────▶│   OTP Input     │────▶│    Home     │
│  (Enter Phone)  │     │  (6 digits)     │     │ (Logged In) │
└─────────────────┘     └─────────────────┘     └─────────────┘
                                │
                        Resend OTP (60s timer)
                                │
                        ┌───────┴───────┐
                        │  New User?    │
                        └───────┬───────┘
                                ▼
                        ┌─────────────────┐
                        │  Registration   │
                        │ (Name, Email)   │
                        └─────────────────┘
```

**Screens:**
1. **OTP Input** — 6-digit OTP, auto-read from SMS, resend timer
2. **Registration** — Name, email (optional), marketing consent

**API Calls:**
- `POST /auth/verify-otp` → Verify and get JWT
- `POST /auth/register` → Create new user profile

**Feature Flags:**
- `features.auth.otpLogin` — Enable OTP flow
- `features.auth.biometricLogin` — Show Face/Touch ID option
- `features.auth.guestCheckout` — Allow ordering without login

---

## 🔄 Flow 2: Restaurant Discovery

### 2.1 Home → Browse → Search

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Home     │────▶│   Categories    │────▶│  Restaurant     │
│             │     │   (Grid View)   │     │     List        │
└─────────────┘     └─────────────────┘     └─────────────────┘
      │                                              │
      │ Search Icon                                  │
      ▼                                              ▼
┌─────────────────┐                         ┌─────────────────┐
│     Search      │◀────────────────────────│   Filters       │
│ (Query + Filter)│                         │ (Veg, Rating)   │
└─────────────────┘                         └─────────────────┘
```

**Home Screen Components:**
- Location selector (address picker)
- Search bar (tap → Search screen)
- Promotional banners carousel (auto-scroll)
- Category chips (horizontal scroll)
- "Near You" restaurant cards
- "Popular" section
- "Offers" section

**API Calls:**
- `GET /restaurants?lat=&lng=&radius=` → Nearby restaurants
- `GET /categories` → Category list
- `GET /banners` → Promotional content
- `GET /restaurants/search?q=&category=&veg=&rating=` → Search

---

### 2.2 Restaurant Detail → Menu

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Restaurant     │────▶│   Full Menu     │────▶│     Item        │
│    Detail       │     │   (Scrollable)  │     │ Customization   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
      │                         │                       │
      │ Reviews                 │ Add to Cart           │ Confirm
      ▼                         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Reviews      │     │  Sticky Cart    │◀────│    Cart         │
│    (Modal)      │     │    Banner       │     │   (Updated)     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Restaurant Detail Components:**
- Header image with gradient
- Restaurant info (name, rating, cuisine, distance, delivery time)
- Operating hours & delivery fee
- Tab bar: Menu | Reviews | Info
- Category sidebar (sticky)
- Menu items grid with "Add" button

**Item Customization Modal:**
- Item image & description
- Size/Portion selector (Regular, Large, Family)
- Add-ons checkboxes (Extra Cheese, Sauce, etc.)
- Spice level slider
- Special instructions text area
- Quantity stepper
- "Add to Cart" button with total

**API Calls:**
- `GET /restaurants/:id` → Restaurant detail
- `GET /restaurants/:id/menu` → Menu with categories
- `GET /restaurants/:id/reviews` → Customer reviews

---

## 🔄 Flow 3: Cart & Checkout

### 3.1 Cart → Checkout → Payment

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Cart        │────▶│   Checkout      │────▶│    Payment      │
│  (Item List)    │     │ (Address+Pay)   │     │   Selection     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
      │                         │                       │
      │ Apply Coupon            │ Change Address        │ Pay Now
      ▼                         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Coupon Modal   │     │ Address Picker  │     │   Processing    │
│                 │     │  (Saved List)   │     │   (Loading)     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │
                                │ Add New
                                ▼
                        ┌─────────────────┐
                        │  Address Form   │
                        │  (Map + Input)  │
                        └─────────────────┘
```

**Cart Screen Components:**
- Restaurant header (name, delivery time)
- Item list with quantity stepper, remove button
- Customizations shown per item
- "Add more items" link
- Coupon input field
- Bill details breakdown:
  - Item total
  - Delivery fee
  - Taxes & charges
  - Discount (if coupon)
  - **Grand Total**
- Delivery tip selector (₹0, ₹20, ₹30, Custom)

**Checkout Screen Components:**
- Delivery address card (change option)
- Delivery instructions text field
- Payment method selector:
  - UPI (GPay, PhonePe, Paytm)
  - Credit/Debit Card
  - Wallets
  - Cash on Delivery
- Order summary (collapsed)
- "Place Order" button

**Address Form:**
- Map with draggable pin
- Address line 1 & 2
- Landmark
- Address type (Home, Work, Other)
- Save checkbox

**API Calls:**
- `GET /cart` → Fetch cart state
- `POST /cart/items` → Add item
- `PATCH /cart/items/:id` → Update quantity
- `DELETE /cart/items/:id` → Remove item
- `POST /cart/coupon` → Validate & apply coupon
- `GET /user/addresses` → Saved addresses
- `POST /user/addresses` → Add new address
- `POST /orders` → Create order
- `POST /payments/initiate` → Start payment

**Feature Flags:**
- `features.payment.upi` — Show UPI options
- `features.payment.cards` — Show card payment
- `features.payment.wallets` — Show wallet options
- `features.payment.cod` — Show Cash on Delivery
- `features.ordering.scheduling` — Allow scheduled orders

---

### 3.2 Payment Result

```
                        ┌─────────────────┐
                        │    Payment      │
                        │   Processing    │
                        └────────┬────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
                    ▼                         ▼
            ┌─────────────────┐       ┌─────────────────┐
            │  Order Success  │       │  Payment Failed │
            │  (Confetti 🎉)  │       │   (Retry/Edit)  │
            └────────┬────────┘       └────────┬────────┘
                     │                         │
                     │ Track Order             │ Change Payment
                     ▼                         ▼
            ┌─────────────────┐       ┌─────────────────┐
            │  Live Tracking  │       │    Checkout     │
            │                 │       │   (Re-select)   │
            └─────────────────┘       └─────────────────┘
```

**Order Success Screen:**
- Success animation (checkmark + confetti)
- Order ID
- Estimated delivery time
- Restaurant name
- "Track Order" primary CTA
- "Back to Home" secondary

**Payment Failed Screen:**
- Error illustration
- Error message (transaction failed, insufficient balance, etc.)
- "Retry Payment" button
- "Try Another Method" button

---

## 🔄 Flow 4: Order Tracking

### 4.1 Live Order Tracking

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Order Success  │────▶│  Live Tracking  │────▶│  Order Details  │
│                 │     │   (Map View)    │     │   (Expand)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │
                                │ Status Updates (WebSocket)
                                ▼
                        ┌─────────────────────────────────────┐
                        │          Order Status Steps         │
                        ├─────────────────────────────────────┤
                        │ ✅ Order Placed                     │
                        │ ✅ Restaurant Accepted              │
                        │ 🔄 Preparing (12 min remaining)     │
                        │ ⏳ Ready for Pickup                 │
                        │ ⏳ Out for Delivery                 │
                        │ ⏳ Delivered                        │
                        └─────────────────────────────────────┘
```

**Live Tracking Screen Components:**
- Map view with:
  - Restaurant marker
  - Customer location marker
  - Delivery partner marker (moving)
  - Route polyline
- Status stepper (vertical)
- ETA countdown
- Delivery partner card:
  - Photo, name, rating
  - Vehicle number
  - Call button
  - Chat button
- "View Order Details" expandable
- Help/Support button

**API Calls:**
- `GET /orders/:id` → Order details
- `WS /orders/:id/track` → Real-time location updates

**Feature Flags:**
- `features.customer.liveTracking` — Enable map tracking

---

### 4.2 Order Completion

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Live Tracking  │────▶│   Delivered!    │────▶│  Rate & Review  │
│  (Delivered)    │     │   (OTP Verify)  │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
                                                        │ Submit
                                                        ▼
                                                ┌─────────────────┐
                                                │  Order History  │
                                                │                 │
                                                └─────────────────┘
```

**Rate & Review Screen:**
- Order summary (restaurant, items)
- Star rating (1-5) for restaurant
- Star rating for delivery partner
- Photo upload (optional)
- Written review text area
- Tags: "Fast Delivery", "Hot Food", "Good Packaging"
- Submit button

**API Calls:**
- `POST /orders/:id/review` → Submit review

**Feature Flags:**
- `features.customer.reviews` — Enable review submission

---

## 🔄 Flow 5: Order History & Reorder

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Profile      │────▶│  Order History  │────▶│  Order Detail   │
│                 │     │   (List View)   │     │   (Invoice)     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │                       │
                                │ Reorder               │ Download PDF
                                ▼                       ▼
                        ┌─────────────────┐     ┌─────────────────┐
                        │     Cart        │     │   Share/Print   │
                        │ (Pre-filled)    │     │                 │
                        └─────────────────┘     └─────────────────┘
```

**Order History Screen:**
- Filter tabs: All | Active | Completed | Cancelled
- Order cards with:
  - Restaurant name & image
  - Order date & time
  - Items count
  - Total amount
  - Status badge
  - "Reorder" button
  - "View Details" link

**Order Invoice Screen:**
- Restaurant details
- Order ID & date
- Itemized list with prices
- Tax breakdown
- Delivery fee
- Total
- Payment method used
- "Download PDF" button
- "Share" button

**API Calls:**
- `GET /orders?status=` → Order history with filters
- `GET /orders/:id/invoice` → Invoice PDF
- `POST /cart/reorder/:orderId` → Copy order to cart

**Feature Flags:**
- `features.customer.reorder` — Enable reorder button

---

## 🔄 Flow 6: Profile & Settings

```
┌─────────────────┐
│     Profile     │
│                 │
├─────────────────┤
│ • Edit Profile  │────▶ Name, Email, Phone
│ • Addresses     │────▶ Saved addresses list
│ • Payment Methods│───▶ Saved cards/UPI
│ • Orders        │────▶ Order History
│ • Favorites     │────▶ Saved restaurants/items
│ • Notifications │────▶ Push notification settings
│ • Help & Support│────▶ FAQs, Contact
│ • Logout        │────▶ Confirm dialog
└─────────────────┘
```

**API Calls:**
- `GET /user/profile` → User info
- `PATCH /user/profile` → Update profile
- `GET /user/addresses` → Address list
- `DELETE /user/addresses/:id` → Remove address
- `GET /user/favorites` → Favorites list
- `POST /user/favorites/:restaurantId` → Add favorite
- `DELETE /user/favorites/:restaurantId` → Remove favorite

**Feature Flags:**
- `features.customer.loyalty` — Show loyalty points
- `features.customer.wallet` — Show wallet balance
- `features.customer.wishlist` — Enable favorites

---

## 🔌 WebSocket Events

| Event | Direction | Payload |
|-------|-----------|---------|
| `order:status` | Server → Client | `{ orderId, status, eta }` |
| `order:location` | Server → Client | `{ orderId, lat, lng, heading }` |
| `order:driver_assigned` | Server → Client | `{ orderId, driver }` |

---

## 🔐 Authentication Headers

All authenticated API calls include:
```
Authorization: Bearer <jwt_token>
x-tenant-id: <tenant_slug>
```

---

## 📊 Analytics Events

| Event | When | Data |
|-------|------|------|
| `app_open` | App launched | `{ platform, version }` |
| `screen_view` | Screen opened | `{ screen_name }` |
| `search` | User searches | `{ query, results_count }` |
| `add_to_cart` | Item added | `{ item_id, restaurant_id, price }` |
| `begin_checkout` | Checkout started | `{ cart_value, items_count }` |
| `purchase` | Order placed | `{ order_id, total, payment_method }` |
| `review_submit` | Review submitted | `{ order_id, rating }` |
