# Backend Development Checklist

> Restaurant Backend API - Node.js 22 / Express 5 / TypeScript 5.7
> Last Updated: February 7, 2026

---

## 🏗️ Project Setup

### Infrastructure
- [x] PostgreSQL database setup
- [ ] Redis cache setup
- [ ] S3/CloudFlare R2 for file uploads
- [x] Environment configuration (.env)
- [ ] Docker & Docker Compose setup
- [ ] CI/CD pipeline (GitHub Actions)
- [x] Logging setup (Pino/Winston)
- [ ] Error tracking (Sentry)
- [ ] API documentation (Swagger/OpenAPI)

### Core Architecture
- [x] Express 5 app setup with async error handling
- [x] Zod validation middleware
- [x] JWT authentication middleware
- [x] Role-based access control (RBAC) middleware
- [ ] Rate limiting middleware
- [x] CORS configuration
- [x] Request/Response logging
- [x] Health check endpoint
- [x] Graceful shutdown handling

---

## 🗄️ Database Models

### Tenant & Configuration
- [x] `tenants` - White-label tenant configuration
- [ ] `tenant_settings` - Feature flags per tenant

### User Management
- [x] `users` - All user types (customer, staff, admin)
- [x] `user_roles` - Role definitions
- [ ] `user_permissions` - Granular permissions
- [x] `otp_tokens` - OTP verification records
- [x] `refresh_tokens` - JWT refresh tokens
- [ ] `user_sessions` - Active sessions tracking

### Restaurant & Menu
- [x] `restaurants` - Restaurant profiles
- [x] `restaurant_hours` - Operating hours
- [ ] `restaurant_zones` - Delivery zones (geo-fencing)
- [x] `categories` - Menu categories
- [x] `menu_items` - Individual items
- [x] `item_variants` - Size/portion variants (via MenuCustomization)
- [x] `item_addons` - Add-on options (via MenuCustomizationOption)
- [x] `addon_groups` - Grouped add-ons (via MenuCustomization)
- [ ] `item_availability` - Stock/availability status

### Orders & Transactions
- [x] `orders` - Order records
- [x] `order_items` - Line items in orders
- [ ] `order_item_addons` - Add-ons per line item
- [x] `order_status_history` - Status change audit
- [ ] `payments` - Payment transactions
- [ ] `refunds` - Refund records

### Customer Features
- [x] `addresses` - Saved delivery addresses
- [x] `favorites` - Favorite restaurants/items
- [x] `reviews` - Customer reviews
- [ ] `review_responses` - Restaurant responses
- [x] `notifications` - Push notification log

### Promotions & Marketing
- [x] `coupons` - Coupon codes
- [ ] `coupon_usage` - Usage tracking
- [ ] `promotions` - Banner promotions
- [ ] `loyalty_points` - Points accumulation

### Analytics
- [ ] `order_analytics` - Aggregated order stats
- [ ] `revenue_analytics` - Revenue reports
- [ ] `item_analytics` - Popular items tracking

---

## 🔐 Authentication APIs

### Customer Auth
- [x] `POST /api/v1/auth/send-otp` - Send OTP to phone
- [x] `POST /api/v1/auth/verify-otp` - Verify OTP & login
- [x] `POST /api/v1/auth/refresh` - Refresh access token
- [x] `POST /api/v1/auth/logout` - Logout & invalidate tokens
- [x] `GET /api/v1/auth/me` - Get current user profile

### Staff/Admin Auth
- [ ] `POST /api/v1/admin/auth/login` - Email/password login
- [ ] `POST /api/v1/admin/auth/forgot-password` - Password reset request
- [ ] `POST /api/v1/admin/auth/reset-password` - Reset password
- [ ] `POST /api/v1/admin/auth/change-password` - Change password

---

## 👤 User Management APIs

### Customer Profile
- [x] `GET /api/v1/users/profile` - Get profile
- [x] `PUT /api/v1/users/profile` - Update profile
- [ ] `POST /api/v1/users/profile/avatar` - Upload avatar
- [ ] `DELETE /api/v1/users/account` - Delete account (GDPR)

### Addresses
- [x] `GET /api/v1/users/addresses` - List saved addresses
- [x] `POST /api/v1/users/addresses` - Add new address
- [x] `PUT /api/v1/users/addresses/:id` - Update address
- [x] `DELETE /api/v1/users/addresses/:id` - Delete address
- [x] `PUT /api/v1/users/addresses/:id/default` - Set default

### Admin User Management
- [x] `GET /api/v1/admin/users` - List all users (paginated)
- [x] `GET /api/v1/admin/users/:id` - Get user details
- [ ] `POST /api/v1/admin/users` - Create staff user
- [ ] `PUT /api/v1/admin/users/:id` - Update user
- [x] `PUT /api/v1/admin/users/:id/status` - Activate/deactivate
- [ ] `DELETE /api/v1/admin/users/:id` - Delete user
- [x] `PUT /api/v1/admin/users/:id/role` - Assign role

---

## 🍕 Restaurant APIs

### Discovery (Customer)
- [x] `GET /api/v1/restaurants` - List restaurants (with filters)
- [ ] `GET /api/v1/restaurants/nearby` - Nearby restaurants (geo)
- [ ] `GET /api/v1/restaurants/search` - Search restaurants
- [x] `GET /api/v1/restaurants/:id` - Restaurant details
- [x] `GET /api/v1/restaurants/:id/menu` - Full menu with categories
- [x] `GET /api/v1/restaurants/:id/reviews` - Restaurant reviews

### Restaurant Management (Admin)
- [x] `GET /api/v1/admin/restaurants` - List all restaurants
- [x] `POST /api/v1/admin/restaurants` - Create restaurant
- [ ] `GET /api/v1/admin/restaurants/:id` - Get restaurant details
- [x] `PUT /api/v1/admin/restaurants/:id` - Update restaurant
- [x] `PUT /api/v1/admin/restaurants/:id/status` - Toggle active status
- [x] `DELETE /api/v1/admin/restaurants/:id` - Delete restaurant
- [ ] `PUT /api/v1/admin/restaurants/:id/hours` - Update operating hours
- [ ] `GET /api/v1/admin/restaurants/:id/zones` - Get delivery zones
- [ ] `PUT /api/v1/admin/restaurants/:id/zones` - Update delivery zones

---

## 📋 Menu Management APIs

### Categories
- [x] `GET /api/v1/admin/restaurants/:id/categories` - List categories
- [x] `POST /api/v1/admin/restaurants/:id/categories` - Create category
- [x] `PUT /api/v1/admin/categories/:id` - Update category
- [x] `DELETE /api/v1/admin/categories/:id` - Delete category
- [ ] `PUT /api/v1/admin/categories/reorder` - Reorder categories

### Menu Items
- [ ] `GET /api/v1/admin/categories/:id/items` - List items in category
- [x] `POST /api/v1/admin/categories/:id/items` - Create item
- [x] `GET /api/v1/admin/items/:id` - Get item details
- [x] `PUT /api/v1/admin/items/:id` - Update item
- [x] `DELETE /api/v1/admin/items/:id` - Delete item
- [x] `PUT /api/v1/admin/items/:id/availability` - Toggle availability
- [ ] `POST /api/v1/admin/items/:id/image` - Upload item image
- [ ] `PUT /api/v1/admin/items/reorder` - Reorder items

### Variants & Add-ons
- [ ] `GET /api/v1/admin/items/:id/variants` - List variants
- [ ] `POST /api/v1/admin/items/:id/variants` - Create variant
- [ ] `PUT /api/v1/admin/variants/:id` - Update variant
- [ ] `DELETE /api/v1/admin/variants/:id` - Delete variant
- [ ] `GET /api/v1/admin/items/:id/addons` - List add-ons
- [ ] `POST /api/v1/admin/items/:id/addons` - Create add-on
- [ ] `PUT /api/v1/admin/addons/:id` - Update add-on
- [ ] `DELETE /api/v1/admin/addons/:id` - Delete add-on

---

## 🛒 Cart & Checkout APIs

### Cart (Customer)
- [x] `GET /api/v1/cart` - Get current cart
- [x] `POST /api/v1/cart/items` - Add item to cart
- [x] `PUT /api/v1/cart/items/:id` - Update cart item quantity
- [x] `DELETE /api/v1/cart/items/:id` - Remove item from cart
- [x] `DELETE /api/v1/cart` - Clear cart
- [x] `POST /api/v1/cart/validate` - Validate cart before checkout

### Checkout
- [ ] `POST /api/v1/checkout/calculate` - Calculate totals with fees
- [ ] `POST /api/v1/checkout/apply-coupon` - Apply coupon code
- [ ] `DELETE /api/v1/checkout/coupon` - Remove coupon
- [ ] `POST /api/v1/checkout/create-order` - Create order
- [ ] `POST /api/v1/checkout/payment-intent` - Create payment intent

---

## 📦 Order APIs

### Customer Orders
- [x] `GET /api/v1/orders` - List customer orders
- [x] `GET /api/v1/orders/:id` - Get order details
- [x] `GET /api/v1/orders/:id/track` - Live tracking data
- [x] `POST /api/v1/orders/:id/cancel` - Cancel order (if allowed)
- [ ] `POST /api/v1/orders/:id/reorder` - Reorder previous order

### Kitchen Operations
- [x] `GET /api/v1/kitchen/orders` - Get active orders queue
- [ ] `GET /api/v1/kitchen/orders/:id` - Get order details
- [x] `PUT /api/v1/kitchen/orders/:id/accept` - Accept order
- [x] `PUT /api/v1/kitchen/orders/:id/preparing` - Mark preparing
- [x] `PUT /api/v1/kitchen/orders/:id/ready` - Mark ready for pickup
- [x] `PUT /api/v1/kitchen/orders/:id/complete` - Mark completed
- [x] `PUT /api/v1/kitchen/orders/:id/reject` - Reject order
- [ ] `GET /api/v1/kitchen/orders/:id/kot` - Generate KOT
- [ ] `POST /api/v1/kitchen/orders/:id/print-kot` - Print KOT

### Order Management (Admin)
- [ ] `GET /api/v1/admin/orders` - List all orders (paginated)
- [ ] `GET /api/v1/admin/orders/:id` - Get order details
- [x] `PUT /api/v1/admin/orders/:id/status` - Update status
- [ ] `POST /api/v1/admin/orders/:id/refund` - Process refund
- [ ] `GET /api/v1/admin/orders/export` - Export orders CSV

---

## ⭐ Reviews & Favorites APIs

### Reviews
- [x] `POST /api/v1/orders/:id/review` - Submit order review
- [x] `GET /api/v1/users/reviews` - Get user's reviews
- [x] `PUT /api/v1/reviews/:id` - Update review
- [x] `DELETE /api/v1/reviews/:id` - Delete review

### Admin Review Management
- [ ] `GET /api/v1/admin/reviews` - List all reviews
- [x] `PUT /api/v1/admin/reviews/:id/respond` - Respond to review
- [ ] `PUT /api/v1/admin/reviews/:id/flag` - Flag inappropriate
- [ ] `DELETE /api/v1/admin/reviews/:id` - Delete review

### Favorites
- [x] `GET /api/v1/favorites/restaurants` - Favorite restaurants
- [x] `POST /api/v1/favorites/restaurants/:id` - Add to favorites
- [x] `DELETE /api/v1/favorites/restaurants/:id` - Remove from favorites
- [ ] `GET /api/v1/favorites/items` - Favorite items
- [ ] `POST /api/v1/favorites/items/:id` - Add item to favorites
- [ ] `DELETE /api/v1/favorites/items/:id` - Remove item

---

## 🎫 Promotions & Coupons APIs

### Customer
- [ ] `GET /api/v1/promotions` - Active promotions/banners
- [ ] `GET /api/v1/coupons/available` - Available coupons for user
- [ ] `POST /api/v1/coupons/validate` - Validate coupon code

### Admin Management
- [x] `GET /api/v1/admin/coupons` - List all coupons
- [x] `POST /api/v1/admin/coupons` - Create coupon
- [ ] `GET /api/v1/admin/coupons/:id` - Get coupon details
- [x] `PUT /api/v1/admin/coupons/:id` - Update coupon
- [x] `DELETE /api/v1/admin/coupons/:id` - Delete coupon
- [ ] `GET /api/v1/admin/coupons/:id/usage` - Coupon usage stats

### Promotions/Banners
- [ ] `GET /api/v1/admin/promotions` - List promotions
- [ ] `POST /api/v1/admin/promotions` - Create promotion
- [ ] `PUT /api/v1/admin/promotions/:id` - Update promotion
- [ ] `DELETE /api/v1/admin/promotions/:id` - Delete promotion
- [ ] `POST /api/v1/admin/promotions/:id/image` - Upload banner image

---

## 📊 Analytics APIs (Admin)

### Dashboard
- [x] `GET /api/v1/admin/analytics/dashboard` - Dashboard KPIs
- [x] `GET /api/v1/admin/analytics/orders` - Order statistics
- [ ] `GET /api/v1/admin/analytics/revenue` - Revenue reports
- [ ] `GET /api/v1/admin/analytics/customers` - Customer metrics

### Reports
- [x] `GET /api/v1/admin/analytics/top-items` - Best selling items
- [ ] `GET /api/v1/admin/analytics/peak-hours` - Peak hours analysis
- [ ] `GET /api/v1/admin/analytics/ratings` - Rating trends
- [ ] `GET /api/v1/admin/reports/export` - Export reports

---

## 🔔 Notifications APIs

### Push Notifications
- [ ] `POST /api/v1/users/devices` - Register device token
- [ ] `DELETE /api/v1/users/devices/:id` - Unregister device
- [ ] `GET /api/v1/notifications` - Get notifications
- [ ] `PUT /api/v1/notifications/:id/read` - Mark as read
- [ ] `PUT /api/v1/notifications/read-all` - Mark all as read

### Admin Notifications
- [ ] `POST /api/v1/admin/notifications/send` - Send push notification
- [ ] `GET /api/v1/admin/notifications/history` - Notification history

---

## 🌐 WebSocket Events

### Order Updates
- [ ] `order:created` - New order placed
- [ ] `order:accepted` - Order accepted by kitchen
- [ ] `order:preparing` - Order being prepared
- [ ] `order:ready` - Order ready for pickup
- [ ] `order:completed` - Order completed
- [ ] `order:cancelled` - Order cancelled

### Kitchen Events
- [ ] `kitchen:new-order` - Alert for new order
- [ ] `kitchen:order-update` - Order status changed

### Real-time Updates
- [ ] `restaurant:status` - Restaurant online/offline
- [ ] `item:availability` - Item stock update

---

## 🔧 Utility APIs

### File Upload
- [ ] `POST /api/v1/upload/image` - Upload image
- [ ] `DELETE /api/v1/upload/:key` - Delete uploaded file

### Geo Services
- [ ] `GET /api/v1/geo/reverse` - Reverse geocode (lat/lng to address)
- [ ] `GET /api/v1/geo/autocomplete` - Address autocomplete
- [ ] `POST /api/v1/geo/validate-delivery` - Check if address is in delivery zone

### System
- [x] `GET /api/v1/health` - Health check
- [x] `GET /api/v1/config` - Public app configuration

---

## 🧪 Testing

### Unit Tests
- [ ] Auth service tests
- [ ] Order service tests
- [ ] Cart service tests
- [ ] Payment service tests
- [ ] Coupon validation tests

### Integration Tests
- [ ] Auth flow tests
- [ ] Order lifecycle tests
- [ ] Payment integration tests
- [ ] WebSocket event tests

### E2E Tests
- [ ] Customer ordering flow
- [ ] Kitchen order management flow
- [ ] Admin operations flow

---

## 📝 Progress Summary

| Category | Total | Completed | Percentage |
|----------|-------|-----------|------------|
| Infrastructure | 9 | 3 | 33% |
| Core Architecture | 9 | 7 | 78% |
| Database Models | 30 | 18 | 60% |
| Auth APIs | 9 | 5 | 56% |
| User APIs | 16 | 11 | 69% |
| Restaurant APIs | 15 | 9 | 60% |
| Menu APIs | 18 | 9 | 50% |
| Cart & Checkout | 10 | 6 | 60% |
| Order APIs | 18 | 11 | 61% |
| Reviews & Favorites | 14 | 8 | 57% |
| Promotions | 14 | 4 | 29% |
| Analytics | 8 | 3 | 38% |
| Notifications | 7 | 0 | 0% |
| WebSocket Events | 9 | 0 | 0% |
| Utility APIs | 6 | 2 | 33% |
| Testing | 11 | 0 | 0% |
| **TOTAL** | **194** | **96** | **49%** |
