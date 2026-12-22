# Food4Campus — Local Demo Credentials & Setup

> **Security Note**: These credentials are for **local competition demonstration only** against the isolated `f4c-*` demo records. Do not use them in production or commit sensitive production secrets.

## 1. Login URLs
- **Admin Panel Login**: `http://localhost:3000/admin/login`
- **Restaurant / Kitchen Panel Login**: `http://localhost:3000/login`
- **Student Web Prototype**: `http://localhost:3000/campus`

## 2. Demo Accounts

### Account 1: Food4Campus Administrator (`SUPER_ADMIN`)
- **Display Name**: `Food4Campus Administrator`
- **Email**: `admin.demo@food4campus.in`
- **Password**: `F4C@Admin2026!`

### Account 2: Restaurant Owner (`RESTAURANT_OWNER`)
- **Restaurant**: `Campus Bites` (MANIT Bhopal Demo)
- **Display Name**: `Campus Bites Owner`
- **Email**: `restaurant.demo@food4campus.in`
- **Password**: `F4C@CampusBites2026!`

## 3. Demo Environment Setup & Reseed
1. Start Backend (`http://localhost:3001`):
   ```bash
   cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-backend-isl
   npm run dev
   ```
2. Start Web Panels (`http://localhost:3000`):
   ```bash
   cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-web-isl
   npm run dev
   ```
3. **Seed / Reset Demo Data (Idempotent — safe to re-run anytime)**:
   ```bash
   cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-backend-isl
   npm run seed:demo
   ```
   *(Optional override: set `F4C_DEMO_ADMIN_PASSWORD` and `F4C_DEMO_OWNER_PASSWORD` in `.env` before running `npm run seed:demo`.)*
