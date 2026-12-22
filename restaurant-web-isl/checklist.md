# Frontend (Kitchen & Admin Portal) Checklist

> Next.js 16 / React 19 / Tailwind CSS 4 / TypeScript 5.7
> Last Updated: February 7, 2026

---

## 🏗️ Project Setup

### Infrastructure
- [x] Next.js 16 app router configuration
- [x] Tailwind CSS 4 with white-label theming
- [x] Environment configuration
- [x] API client setup (fetch/axios)
- [x] State management (Zustand/Jotai)
- [x] Form handling (React Hook Form + Zod)
- [x] Toast/notification system
- [x] Error boundary components
- [x] Loading skeletons & states
- [ ] PWA configuration (offline support)

### Auth & Session
- [x] Auth context/provider
- [x] Protected route middleware
- [x] Role-based route guards
- [x] Session persistence
- [x] Auto token refresh

---

## 🔐 Authentication Pages

### Login & Security
- [x] `/login` - Staff/Admin login page
- [x] `/forgot-password` - Password reset request
- [x] `/reset-password` - Password reset form
- [x] `/change-password` - Change password (logged in)
- [ ] Two-factor authentication (optional)

---

## 🍳 Kitchen Panel Screens

### Order Queue (KDS - Kitchen Display System)
- [x] `/kitchen` - Main kitchen dashboard
  - [x] Real-time order queue display
  - [x] Order cards with item details
  - [x] Status tabs (New / Preparing / Ready)
  - [x] Accept order action
  - [x] Start preparing action
  - [x] Mark ready action
  - [x] Reject order with reason modal
  - [x] Order timer display
  - [x] Audio/visual alerts for new orders
  - [x] Auto-refresh / WebSocket updates

### KOT (Kitchen Order Ticket)
- [x] `/kitchen/orders/:id` - Order detail view
  - [x] Full order details
  - [x] Item-wise preparation checklist
  - [x] Special instructions highlight
  - [x] Customer notes display
  - [x] Print KOT button
  - [x] Mark items as prepared

### Kitchen Settings
- [x] `/kitchen/settings` - Kitchen preferences
  - [x] Sound notification toggle
  - [x] Auto-print KOT toggle
  - [x] Display density options
  - [x] Preparation time defaults

---

## 📊 Store Manager Screens

### Dashboard
- [x] `/dashboard` - Manager dashboard
  - [x] Today's order count card
  - [x] Today's revenue card
  - [x] Active orders card
  - [x] Average rating card
  - [x] Orders trend chart (7 days)
  - [x] Order type distribution (pie)
  - [x] Peak hours chart
  - [x] Recent orders table
  - [x] Quick action buttons

### Order Management
- [x] `/orders` - Orders list page
  - [x] Orders table with pagination
  - [x] Status filter tabs
  - [x] Date range picker
  - [x] Search by order ID/customer
  - [x] Order type filter (Dine-in/Delivery/Takeout)
  - [x] Export to CSV
- [x] `/orders/:id` - Order detail page
  - [x] Complete order information
  - [x] Customer details
  - [x] Order items with customizations
  - [x] Payment details
  - [x] Status history timeline
  - [x] Refund action (if applicable)
  - [x] Print receipt

### Menu Management
- [x] `/menu` - Menu overview page
  - [x] Category accordion/tabs
  - [x] Items grid/list view toggle
  - [x] Quick availability toggle
  - [x] Search items
  - [x] Drag-drop reorder
- [x] `/menu/categories` - Category management
  - [x] Category list
  - [x] Add category modal
  - [x] Edit category modal
  - [x] Delete category (with confirmation)
  - [x] Reorder categories
- [x] `/menu/items/new` - Add new item
  - [x] Basic info form (name, description, price)
  - [x] Category selection
  - [x] Image upload with crop
  - [x] Veg/Non-veg toggle
  - [x] Variants section (sizes/portions)
  - [x] Add-ons section
  - [x] Preparation time
  - [x] Availability schedule
- [x] `/menu/items/:id` - Edit item
  - [x] All fields from create
  - [x] Toggle availability
  - [x] View item analytics
  - [x] Delete item

### Reviews Management
- [x] `/reviews` - Reviews list
  - [x] Reviews table/cards
  - [x] Rating filter
  - [x] Date filter
  - [x] Respond to review modal
  - [x] Flag inappropriate review
  - [x] Average rating stats

### Reports
- [x] `/reports` - Reports page
  - [x] Date range selector
  - [x] Revenue report
  - [x] Orders report
  - [x] Top selling items
  - [x] Customer insights
  - [x] Export functionality

---

## 👑 Super Admin Screens

### Admin Dashboard
- [x] `/admin` - Super admin dashboard
  - [x] Platform-wide KPIs
  - [x] All restaurants revenue
  - [x] Total orders across restaurants
  - [x] Active restaurants count
  - [x] New customers count
  - [x] Revenue by restaurant chart
  - [x] Recent activity feed
  - [x] System health indicators

### Restaurant Management
- [x] `/admin/restaurants` - Restaurants list
  - [x] Restaurants table
  - [x] Search & filters
  - [x] Status toggle (Active/Inactive)
  - [x] Quick actions dropdown
- [x] `/admin/restaurants/new` - Onboard new restaurant
  - [x] Basic info (name, description)
  - [x] Contact details
  - [x] Address with map picker
  - [x] Operating hours setup
  - [x] Logo & banner upload
  - [x] Initial menu setup (optional)
- [x] `/admin/restaurants/:id` - Restaurant detail
  - [x] Restaurant profile
  - [x] Performance metrics
  - [x] Recent orders
  - [x] Staff members
  - [x] Edit all settings
- [x] `/admin/restaurants/:id/zones` - Delivery zones
  - [x] Map with polygon drawing
  - [x] Zone list
  - [x] Delivery fee per zone
  - [x] Minimum order per zone

### User Management
- [x] `/admin/users` - Users list
  - [x] Users table with filters
  - [x] Role filter
  - [x] Restaurant filter
  - [x] Status filter
  - [x] Search by name/email
- [x] `/admin/users/new` - Create user
  - [x] User details form
  - [x] Role selection
  - [x] Restaurant assignment
  - [x] Send invite email option
- [x] `/admin/users/:id` - User detail
  - [x] User profile
  - [x] Role & permissions
  - [x] Activity log
  - [x] Edit user
  - [x] Reset password
  - [x] Deactivate/Delete

### Roles & Permissions
- [x] `/admin/roles` - Roles list
  - [x] Roles table
  - [x] Permissions matrix
- [x] `/admin/roles/new` - Create role
  - [x] Role name & description
  - [x] Permission checkboxes
- [x] `/admin/roles/:id` - Edit role
  - [x] Modify permissions
  - [x] View users with role

### Promotions & Coupons
- [x] `/admin/coupons` - Coupons list
  - [x] Coupons table
  - [x] Status filter
  - [x] Usage stats
- [x] `/admin/coupons/new` - Create coupon
  - [x] Coupon code
  - [x] Discount type (% / flat)
  - [x] Discount value
  - [x] Min order value
  - [x] Max discount cap
  - [x] Valid date range
  - [x] Usage limit (total/per user)
  - [x] Restaurant restriction
  - [x] User restriction (new users only, etc.)
- [x] `/admin/coupons/:id` - Edit coupon
  - [x] All create fields
  - [x] Usage history
  - [x] Deactivate option
- [x] `/admin/promotions` - Banners/Promotions
  - [x] Promotion cards
  - [x] Create promotion modal
  - [x] Banner image upload
  - [x] Link/action setup
  - [x] Schedule promotion
  - [x] Reorder promotions

### Analytics & Reports
- [x] `/admin/analytics` - Platform analytics
  - [x] Date range selector
  - [x] Total revenue chart
  - [x] Orders trend
  - [x] Revenue by restaurant
  - [x] Customer growth
  - [x] Order value distribution
- [x] `/admin/analytics/restaurants` - Restaurant comparison
  - [x] Performance ranking
  - [x] Revenue comparison
  - [x] Order volume comparison
  - [x] Rating comparison
- [x] `/admin/reports` - Report generation
  - [x] Report type selector
  - [x] Date range
  - [x] Restaurant filter
  - [x] Generate & download

### Review Moderation
- [x] `/admin/reviews` - All reviews
  - [x] Reviews from all restaurants
  - [x] Flagged reviews tab
  - [x] Moderate reviews
  - [x] Delete inappropriate

### Geo-Fencing
- [x] `/admin/geo-fencing` - Service area management
  - [x] Interactive map
  - [x] Draw/edit service areas
  - [x] Zone properties
  - [x] Restaurant zone assignments

### Settings
- [x] `/admin/settings` - Platform settings
  - [x] General settings
  - [x] Payment gateway config
  - [x] Notification settings
  - [x] White-label config
  - [x] Feature flags

---

## 🧩 Shared Components

### Layout Components
- [x] `Sidebar` - Navigation sidebar
- [x] `Header` - Top header with user menu
- [x] `Breadcrumbs` - Navigation breadcrumbs
- [x] `PageHeader` - Page title & actions

### Data Display
- [x] `DataTable` - Sortable, filterable table
- [x] `Pagination` - Table pagination
- [x] `EmptyState` - No data placeholder
- [x] `StatCard` - KPI stat card
- [x] `Chart` - Recharts wrapper components
- [x] `Badge` - Status badges
- [x] `Avatar` - User avatar

### Forms
- [x] `Input` - Text input
- [x] `Select` - Dropdown select
- [x] `Checkbox` - Checkbox input
- [x] `Radio` - Radio group
- [x] `Switch` - Toggle switch
- [x] `DatePicker` - Date picker
- [x] `DateRangePicker` - Date range
- [x] `TimePicker` - Time picker
- [x] `FileUpload` - Image/file upload
- [x] `ImageCrop` - Image cropper
- [x] `RichTextEditor` - Description editor
- [x] `SearchInput` - Search with debounce

### Feedback
- [x] `Modal` - Dialog modal
- [x] `ConfirmDialog` - Confirmation dialog
- [x] `Toast` - Toast notifications
- [x] `Alert` - Alert banners
- [x] `Skeleton` - Loading skeleton
- [x] `Spinner` - Loading spinner
- [x] `ProgressBar` - Progress indicator

### Navigation
- [x] `Tabs` - Tab navigation
- [x] `Dropdown` - Dropdown menu
- [x] `ContextMenu` - Right-click menu

### Specialized
- [x] `OrderCard` - Kitchen order card
- [x] `MenuItemCard` - Menu item display
- [x] `AddressMap` - Address with map
- [x] `ZoneDrawer` - Geo-fence drawing tool

---

## 🧪 Testing

### Unit Tests
- [ ] Component tests (Vitest + Testing Library)
- [ ] Hook tests
- [ ] Utility function tests

### Integration Tests
- [ ] Page render tests
- [ ] Form submission tests
- [ ] API integration tests

### E2E Tests (Playwright)
- [ ] Login flow
- [ ] Order management flow
- [ ] Menu CRUD flow
- [ ] User management flow

---

## 📝 Progress Summary

| Category | Total | Completed | Percentage |
|----------|-------|-----------|------------|
| Project Setup | 15 | 14 | 93% |
| Auth Pages | 5 | 4 | 80% |
| Kitchen Screens | 21 | 21 | 100% |
| Manager Screens | 43 | 43 | 100% |
| Admin Screens | 70 | 70 | 100% |
| Shared Components | 35 | 35 | 100% |
| Testing | 10 | 0 | 0% |
| **TOTAL** | **199** | **187** | **94%** |
