# Admin & Kitchen Web — User Flows

> Complete end-to-end flows for the **Kitchen Staff** and **Admin** web dashboard (Next.js).
> Each flow represents a distinct user journey with screens, actions, and API calls.

---

## 🎭 Roles Served

| Role | Description | Device |
|------|-------------|--------|
| **Kitchen Staff** | Manages live orders, updates status, handles KOTs | Desktop |
| **Store Manager** | Restaurant-level admin, menu, staff, insights | Desktop/Tablet |
| **Super Admin** | Platform-level admin, all restaurants, analytics | Tablet |
| **Dispatcher** | Assigns delivery partners, monitors dispatch | Desktop |

---

## 📱 Complete Screen Inventory

### Kitchen Panel (Desktop)

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 1 | Kitchen Login | `/kitchen/login` | ✅ HTML Ready |
| 2 | Live Order Dashboard | `/kitchen` | ✅ HTML Ready |
| 3 | New Orders Tab | `/kitchen?tab=new` | ✅ HTML Ready |
| 4 | In-Prep Orders Tab | `/kitchen?tab=preparing` | ✅ HTML Ready |
| 5 | Ready Orders Tab | `/kitchen?tab=ready` | ✅ HTML Ready |
| 6 | KOT Detail/Print | `/kitchen/kot/:id` | ✅ HTML Ready |
| 7 | Menu Management | `/kitchen/menu` | ✅ HTML Ready |
| 8 | Add Menu Item | `/kitchen/menu/new` | ✅ HTML Ready |
| 9 | Edit Menu Item | `/kitchen/menu/:id/edit` | 🔲 To Build |
| 10 | Stock Management | `/kitchen/stock` | 🔲 To Build |
| 11 | Operations Settings | `/kitchen/settings` | ✅ HTML Ready |
| 12 | Daily Insights | `/kitchen/insights` | ✅ HTML Ready |

### Admin Portal (Tablet)

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 1 | Admin Login | `/admin/login` | ✅ HTML Ready |
| 2 | Dashboard Overview | `/admin` | 🔲 To Build |
| 3 | Restaurant List | `/admin/restaurants` | ✅ HTML Ready |
| 4 | Onboard Restaurant | `/admin/restaurants/new` | ✅ HTML Ready |
| 5 | Restaurant Detail | `/admin/restaurants/:id` | 🔲 To Build |
| 6 | User Management | `/admin/users` | 🔲 To Build |
| 7 | Add Staff | `/admin/users/new` | 🔲 To Build |
| 8 | Menu Oversight | `/admin/menu` | ✅ HTML Ready |
| 9 | Global Categories | `/admin/categories` | ✅ HTML Ready |
| 10 | Add Category | `/admin/categories/new` | ✅ HTML Ready |
| 11 | Promotions | `/admin/promotions` | ✅ HTML Ready |
| 12 | Analytics | `/admin/analytics` | ✅ HTML Ready |
| 13 | Quality Control | `/admin/reviews` | ✅ HTML Ready |
| 14 | Geo-Fencing | `/admin/geo-fencing` | ✅ HTML Ready |
| 15 | Settings | `/admin/settings` | 🔲 To Build |

---

## 🔄 Flow 1: Kitchen Staff — Live Order Management

### 1.1 Login → Dashboard

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Kitchen Login  │────▶│   Dashboard     │────▶│   Order Card    │
│ (RestaurantID)  │     │  (Live Queue)   │     │   (Expand)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Login Screen:**
- Restaurant ID input
- Password input
- "Remember this device" checkbox
- Login button

**API Calls:**
- `POST /auth/kitchen/login` → Get staff JWT

---

### 1.2 Order Lifecycle

```
┌──────────────────────────────────────────────────────────────────┐
│                    KITCHEN ORDER DASHBOARD                       │
├──────────────────────────────────────────────────────────────────┤
│  [ New (5) ]  [ In Prep (3) ]  [ Ready (2) ]  [ Completed ]      │
├──────────────┬───────────────┬───────────────┬───────────────────┤
│              │               │               │                   │
│  ┌────────┐  │  ┌────────┐   │  ┌────────┐   │                   │
│  │ #1042  │  │  │ #1039  │   │  │ #1035  │   │                   │
│  │ 2 items│  │  │ 4 items│   │  │ 1 item │   │                   │
│  │ ⏱ 2min │  │  │ ⏱ 8min │   │  │ ✓ Ready│   │                   │
│  │[Accept]│  │  │[Ready] │   │  │[Pickup]│   │                   │
│  └────────┘  │  └────────┘   │  └────────┘   │                   │
│              │               │               │                   │
│  ┌────────┐  │  ┌────────┐   │               │                   │
│  │ #1043  │  │  │ #1040  │   │               │                   │
│  │ 1 item │  │  │ 3 items│   │               │                   │
│  │ ⏱ 1min │  │  │ ⏱ 5min │   │               │                   │
│  │[Accept]│  │  │[Ready] │   │               │                   │
│  └────────┘  │  └────────┘   │               │                   │
└──────────────┴───────────────┴───────────────┴───────────────────┘
```

**Order States:**
1. **New** — Customer placed, awaiting acceptance
2. **Accepted** → **Preparing** — Kitchen started cooking
3. **Ready** — Waiting for pickup (delivery or customer)
4. **Picked Up** — Handed to delivery partner
5. **Completed** — Delivered to customer
6. **Cancelled** — Order cancelled (with reason)

**Order Card Components:**
- Order ID & time since placed
- Customer name (masked)
- Item count with brief list
- Special instructions badge (if any)
- Allergy warnings (highlighted red)
- Timer showing wait time
- Action buttons per state

**API Calls:**
- `GET /kitchen/orders?status=new,preparing,ready` → Active orders
- `WS /kitchen/orders` → Real-time new order events
- `PATCH /kitchen/orders/:id/status` → Update status

**WebSocket Events (Kitchen):**
| Event | Direction | Payload |
|-------|-----------|---------|
| `order:new` | Server → Kitchen | Full order object |
| `order:cancelled` | Server → Kitchen | `{ orderId, reason }` |
| `order:modified` | Server → Kitchen | Updated order object |

---

### 1.3 KOT (Kitchen Order Ticket)

```
┌─────────────────┐     ┌─────────────────┐
│   Order Card    │────▶│   KOT View      │
│   (Click)       │     │   (Printable)   │
└─────────────────┘     └─────────────────┘
                                │
                                │ Print
                                ▼
                        ┌─────────────────┐
                        │   Printer       │
                        │  (Thermal)      │
                        └─────────────────┘
```

**KOT View Components:**
- Large order number
- Order type: Dine-In / Delivery / Takeout
- Table number (if dine-in)
- Customer name
- Time placed
- Item list with:
  - Quantity
  - Item name
  - Customizations (bold)
  - Special instructions (highlighted)
  - Allergy info (⚠️ icon)
- Prep notes section
- Print button

**Feature Flags:**
- `features.kitchen.kotPrinting` — Enable thermal printing
- `features.kitchen.allergyAlerts` — Highlight allergens

---

### 1.4 Busy Mode

```
┌─────────────────────────────────────────┐
│  🔴 BUSY MODE ACTIVE                    │
│  Accepting orders with +15 min delay    │
│                         [Disable]       │
└─────────────────────────────────────────┘
```

**Busy Mode Functionality:**
- Toggle switch in dashboard header
- When enabled:
  - Adds extra time to all ETAs
  - Optional: Pause new order acceptance
  - Shows warning banner to kitchen staff
- Auto-disable after set time (configurable)

**API Calls:**
- `POST /kitchen/busy-mode` → `{ enabled: true, extraMinutes: 15 }`

**Feature Flags:**
- `features.kitchen.busyMode` — Enable busy mode toggle

---

## 🔄 Flow 2: Kitchen Staff — Menu & Stock Management

### 2.1 Menu Management

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Menu List      │────▶│  Add/Edit Item  │────▶│  Save & Publish │
│  (Grid View)    │     │   (Form)        │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
      │
      │ Toggle Stock
      ▼
┌─────────────────┐
│ In Stock / Out  │
│  (Instant)      │
└─────────────────┘
```

**Menu List Screen:**
- Search & filter bar
- Category tabs
- Item cards with:
  - Image thumbnail
  - Name & price
  - Stock toggle (green/red)
  - Edit button
  - Quick actions (duplicate, hide)
- Bulk actions (select multiple → mark out of stock)

**Add/Edit Menu Item Form:**
- Basic Info:
  - Item name
  - Description
  - Category dropdown
  - Sub-category
- Pricing:
  - Base price
  - Serving sizes (S/M/L with prices)
  - Tax group
- Media:
  - Image upload (drag & drop)
  - Video link (optional)
- Attributes:
  - Dietary tags (Veg, Non-Veg, Vegan, Jain)
  - Allergen checkboxes
  - Spice level default
  - Prep time estimate
- Add-ons:
  - Add-on groups (e.g., "Extra Toppings")
  - Add-on items with prices
  - Min/Max selection rules
- Availability:
  - Days of week
  - Time slots
  - Seasonal dates
- Preview card

**API Calls:**
- `GET /kitchen/menu` → Menu items list
- `POST /kitchen/menu/items` → Create item
- `PUT /kitchen/menu/items/:id` → Update item
- `PATCH /kitchen/menu/items/:id/stock` → Toggle stock
- `DELETE /kitchen/menu/items/:id` → Remove item

---

### 2.2 Stock Management

```
┌─────────────────────────────────────────────────────────────────┐
│                      STOCK DASHBOARD                             │
├─────────────────────────────────────────────────────────────────┤
│  🔴 Low Stock (3)    🟡 Running Low (7)    🟢 In Stock (45)      │
├─────────────────────────────────────────────────────────────────┤
│  Item              Current    Min Level    Status     Action     │
│  ─────────────────────────────────────────────────────────────  │
│  Paneer            2 kg       5 kg         🔴 Low     [Reorder]  │
│  Chicken Breast    3 kg       5 kg         🟡 Low     [Reorder]  │
│  Basmati Rice      15 kg      10 kg        🟢 OK      [Edit]     │
│  Tomatoes          8 kg       5 kg         🟢 OK      [Edit]     │
└─────────────────────────────────────────────────────────────────┘
```

**Stock Management Features:**
- Inventory items with current quantity
- Minimum threshold alerts
- Reorder suggestions
- Quick quantity update
- Bulk import/export

**API Calls:**
- `GET /kitchen/stock` → Inventory list
- `PATCH /kitchen/stock/:id` → Update quantity
- `POST /kitchen/stock/reorder` → Create reorder request

**Feature Flags:**
- `features.kitchen.stockManagement` — Enable stock tracking

---

### 2.3 Daily Insights

```
┌─────────────────────────────────────────────────────────────────┐
│  KITCHEN INSIGHTS — Today (Feb 7, 2026)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│  │   127    │  │  ₹45,230 │  │   18min  │  │   4.6★   │         │
│  │  Orders  │  │  Revenue │  │ Avg Prep │  │  Rating  │         │
│  │  +12%    │  │  +8%     │  │  -2min   │  │  +0.1    │         │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘         │
│                                                                  │
│  📊 Orders by Hour                                               │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │     ▄▄                                                   │    │
│  │     ██  ▄▄                           ▄▄  ▄▄              │    │
│  │ ▄▄  ██  ██  ▄▄                  ▄▄  ██  ██  ▄▄          │    │
│  │ ██  ██  ██  ██  ▄▄  ▄▄  ▄▄  ▄▄  ██  ██  ██  ██          │    │
│  │─────────────────────────────────────────────────────────│    │
│  │ 10  11  12  13  14  15  16  17  18  19  20  21  22      │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🏆 Top Selling Items                                            │
│  1. Butter Chicken — 42 orders                                   │
│  2. Paneer Tikka — 38 orders                                     │
│  3. Biryani Family Pack — 31 orders                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `GET /kitchen/insights?date=` → Daily stats
- `GET /kitchen/insights/hourly` → Hourly breakdown
- `GET /kitchen/insights/top-items` → Best sellers

**Feature Flags:**
- `features.kitchen.dailyInsights` — Enable analytics

---

## 🔄 Flow 3: Admin — Restaurant Management

### 3.1 Admin Login → Dashboard

```
┌─────────────────┐     ┌─────────────────┐
│   Admin Login   │────▶│    Dashboard    │
│  (User/Pass)    │     │   (Overview)    │
└─────────────────┘     └─────────────────┘
```

**Admin Login Screen:**
- Username/Email input
- Password input
- "Login with Face ID" (biometric)
- Forgot password link

**Dashboard Overview:**
- KPI cards:
  - Total Orders (today/week/month)
  - Revenue
  - Active Restaurants
  - Active Customers
  - Average Order Value
  - Customer Satisfaction
- Charts:
  - Orders trend (line chart)
  - Revenue by restaurant (bar chart)
  - Order distribution by type (pie: Dine-In/Delivery/Takeout)
- Quick actions:
  - View pending onboarding
  - Review flagged content
  - Export reports

**API Calls:**
- `POST /auth/admin/login` → Admin JWT
- `GET /admin/dashboard` → KPIs
- `GET /admin/dashboard/charts` → Chart data

---

### 3.2 Restaurant Onboarding

```
┌─────────────────┐     ┌─────────────────────────────────────────┐
│ Restaurant List │────▶│         ONBOARD NEW RESTAURANT          │
│  (Click "Add")  │     ├─────────────────────────────────────────┤
└─────────────────┘     │  Step 1: Basic Info                     │
                        │  ───────────────────                    │
                        │  Restaurant Name: [____________]        │
                        │  Cuisine Types:   [Multi-select]        │
                        │  Description:     [____________]        │
                        │  Logo Upload:     [Drag & Drop]         │
                        │                                         │
                        │  Step 2: Contact                        │
                        │  ───────────────────                    │
                        │  Owner Name:      [____________]        │
                        │  Phone:           [____________]        │
                        │  Email:           [____________]        │
                        │                                         │
                        │  Step 3: Location                       │
                        │  ───────────────────                    │
                        │  Address:         [____________]        │
                        │  Map Pin:         [Interactive Map]     │
                        │  Service Radius:  [____] km             │
                        │                                         │
                        │  Step 4: Settings                       │
                        │  ───────────────────                    │
                        │  Operating Hours: [Day-wise picker]     │
                        │  Delivery Fee:    ₹[____]               │
                        │  Min Order:       ₹[____]               │
                        │  Tax Registration:[____________]        │
                        │                                         │
                        │  [Back]              [Save & Continue]  │
                        └─────────────────────────────────────────┘
```

**Restaurant List Screen:**
- Search & filter
- Status filter: All | Active | Pending | Suspended
- Table columns:
  - Restaurant name & logo
  - Location
  - Status badge
  - Rating
  - Total orders
  - Actions (View, Edit, Suspend)
- "Add Restaurant" button

**API Calls:**
- `GET /admin/restaurants` → Restaurant list
- `POST /admin/restaurants` → Create restaurant
- `PUT /admin/restaurants/:id` → Update restaurant
- `PATCH /admin/restaurants/:id/status` → Change status

**Feature Flags:**
- `features.admin.multiRestaurant` — Enable multi-restaurant mode

---

### 3.3 User & RBAC Management

```
┌─────────────────────────────────────────────────────────────────┐
│  USER MANAGEMENT                                    [Add User]   │
├─────────────────────────────────────────────────────────────────┤
│  Search: [______________]    Role: [All ▼]    Status: [All ▼]   │
├─────────────────────────────────────────────────────────────────┤
│  User              Role              Restaurant      Status      │
│  ─────────────────────────────────────────────────────────────  │
│  👤 Rajesh Kumar   Kitchen Staff     Elato Main     🟢 Active   │
│  👤 Priya Singh    Store Manager     Elato Main     🟢 Active   │
│  👤 Amit Sharma    Delivery Partner  —              🟢 Active   │
│  👤 Neha Gupta     Super Admin       All            🟢 Active   │
│  👤 Vikram Patel   Kitchen Staff     Elato South    🔴 Inactive │
└─────────────────────────────────────────────────────────────────┘
```

**Roles & Permissions:**

| Role | Permissions |
|------|-------------|
| **Super Admin** | All access, manage admins, platform settings |
| **Store Manager** | Single restaurant: orders, menu, staff, insights |
| **Kitchen Staff** | Orders, KOT, menu stock toggle |
| **Dispatcher** | View ready orders, assign delivery partners |
| **Delivery Partner** | Accept deliveries, update status |

**Add User Form:**
- Name
- Phone
- Email
- Role dropdown
- Restaurant assignment (if applicable)
- Generate temporary password

**API Calls:**
- `GET /admin/users` → User list
- `POST /admin/users` → Create user
- `PUT /admin/users/:id` → Update user
- `DELETE /admin/users/:id` → Deactivate user
- `POST /admin/users/:id/reset-password` → Reset password

**Feature Flags:**
- `features.admin.rbac` — Enable role-based access control

---

## 🔄 Flow 4: Admin — Menu & Marketing

### 4.1 Global Categories

```
┌─────────────────────────────────────────────────────────────────┐
│  GLOBAL CATEGORIES                              [Add Category]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐    │
│  │  🍛   │  │  🍕   │  │  🍔   │  │  🧁   │  │  🥗   │    │
│  │Biryani │  │ Pizza  │  │Burgers │  │Desserts│  │ Salads │    │
│  │  127   │  │   89   │  │   76   │  │   54   │  │   32   │    │
│  │ items  │  │ items  │  │ items  │  │ items  │  │ items  │    │
│  └────────┘  └────────┘  └────────┘  └────────┘  └────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Add Category Form:**
- Icon upload or emoji picker
- Category name
- Description
- Display order
- Publish toggle

**API Calls:**
- `GET /admin/categories` → Category list
- `POST /admin/categories` → Create category
- `PUT /admin/categories/:id` → Update category
- `DELETE /admin/categories/:id` → Remove category

---

### 4.2 Promotions Engine

```
┌─────────────────────────────────────────────────────────────────┐
│  PROMOTIONS                                    [Create Promo]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📣 Active Banners                                               │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  [Banner Image Preview]                                  │    │
│  │  "Flat 50% OFF on First Order"                          │    │
│  │  Valid: Feb 1 - Feb 28 | Clicks: 12,450 | CTR: 8.2%     │    │
│  │  [Edit] [Pause] [Delete]                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  🎟️ Active Coupons                                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  WELCOME50                                               │    │
│  │  50% off up to ₹100 | Min order: ₹199 | New users only  │    │
│  │  Used: 1,234 times | Budget: ₹50,000 remaining          │    │
│  │  [Edit] [Pause] [Delete]                                 │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Create Promotion Form:**
- Type: Banner | Coupon | Auto-discount
- Banner: Image, link, target audience
- Coupon:
  - Code
  - Discount type (% / Flat)
  - Discount value
  - Min order value
  - Max discount cap
  - Usage limit (per user / total)
  - Valid date range
  - Applicable restaurants
  - Applicable categories
  - User eligibility (All / New / Returning)

**API Calls:**
- `GET /admin/promotions` → Promotion list
- `POST /admin/promotions` → Create promotion
- `PUT /admin/promotions/:id` → Update promotion
- `PATCH /admin/promotions/:id/status` → Pause/Resume

**Feature Flags:**
- `features.admin.promotionEngine` — Enable promotions

---

## 🔄 Flow 5: Admin — Quality Control

### 5.1 Review Moderation

```
┌─────────────────────────────────────────────────────────────────┐
│  QUALITY CONTROL                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📊 Overview                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │   4.3★   │  │  1,234   │  │    89%   │  │    23    │        │
│  │ Avg Rat. │  │ Reviews  │  │Satisfied │  │ Flagged  │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
│                                                                  │
│  🚨 Flagged Reviews                          [Filter] [Export]   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  ⚠️ Contains profanity                                   │    │
│  │  ★☆☆☆☆ "This food was absolutely terrible..."           │    │
│  │  Elato Main | Order #1234 | 2 hours ago                 │    │
│  │  [Approve] [Hide] [Respond] [Flag Fake]                  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  📈 Restaurant Leaderboard                                       │
│  1. 🏆 Elato Main — 4.7★ (567 reviews)                          │
│  2. 🥈 Elato South — 4.5★ (342 reviews)                         │
│  3. 🥉 Elato Express — 4.3★ (234 reviews)                       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `GET /admin/reviews` → Review list with filters
- `GET /admin/reviews/flagged` → Flagged reviews
- `PATCH /admin/reviews/:id/status` → Approve/Hide
- `POST /admin/reviews/:id/respond` → Post response

**Feature Flags:**
- `features.admin.feedbackModeration` — Enable review moderation

---

## 🔄 Flow 6: Admin — Analytics & Geo-Fencing

### 6.1 Financial Analytics

```
┌─────────────────────────────────────────────────────────────────┐
│  FINANCIAL ANALYTICS                    [Date Range] [Export]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  💰 Revenue Summary                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  ₹12,45,000  │  │   ₹892       │  │   1,396      │          │
│  │ Total Revenue│  │     AOV      │  │ Total Orders │          │
│  │  +18% MoM    │  │   +5% MoM    │  │  +22% MoM    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  📊 Revenue Trend (Last 30 Days)                                │
│  [Line Chart with daily revenue]                                 │
│                                                                  │
│  🏪 Revenue by Restaurant                                        │
│  [Horizontal bar chart]                                          │
│                                                                  │
│  📦 Revenue by Order Type                                        │
│  [Pie chart: Delivery 65% | Dine-In 25% | Takeout 10%]          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `GET /admin/analytics/revenue` → Revenue metrics
- `GET /admin/analytics/orders` → Order metrics
- `GET /admin/analytics/trends` → Time-series data
- `GET /admin/analytics/export` → Generate report

**Feature Flags:**
- `features.admin.financialAnalytics` — Enable analytics

---

### 6.2 Geo-Fencing

```
┌─────────────────────────────────────────────────────────────────┐
│  GEO-FENCING                                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  🗺️ Delivery Zones                                               │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                          │    │
│  │         [Interactive Map with Zones]                     │    │
│  │                                                          │    │
│  │    🔵 Elato Main — 5km radius                           │    │
│  │    🟢 Elato South — 7km radius                          │    │
│  │    🟡 Elato Express — 3km radius                        │    │
│  │                                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ⚙️ Zone Settings                                                │
│  Restaurant: [Elato Main ▼]                                      │
│  Radius: [━━━━━━━●━━━] 5 km                                     │
│  Delivery Fee: ₹30 (0-3km) | ₹50 (3-5km)                        │
│  [Save Changes]                                                  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**API Calls:**
- `GET /admin/geo-fencing/zones` → Delivery zones
- `PUT /admin/geo-fencing/zones/:restaurantId` → Update zone

**Feature Flags:**
- `features.admin.geoFencing` — Enable geo-fencing

---

## 🔐 Authentication & Authorization

### JWT Token Structure

```json
{
  "sub": "user-id",
  "role": "kitchen_staff",
  "restaurantId": "restaurant-id",
  "tenantId": "elato",
  "permissions": ["orders.read", "orders.update", "menu.read"],
  "exp": 1707350400
}
```

### Route Protection

```typescript
// middleware/auth.ts
const rolePermissions = {
  super_admin: ['*'],
  store_manager: ['orders.*', 'menu.*', 'staff.read', 'insights.*'],
  kitchen_staff: ['orders.read', 'orders.update', 'menu.stock'],
  dispatcher: ['orders.ready', 'delivery.*'],
};
```

---

## 📊 Real-Time Features (WebSocket)

| Channel | Events | Subscribers |
|---------|--------|-------------|
| `kitchen:{restaurantId}` | `order:new`, `order:cancelled` | Kitchen Staff |
| `dispatch:{restaurantId}` | `order:ready`, `driver:available` | Dispatcher |
| `admin` | `restaurant:new`, `alert:*` | Super Admin |
