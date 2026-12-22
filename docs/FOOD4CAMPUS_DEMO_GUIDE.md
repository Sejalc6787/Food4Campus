# Food4Campus — Admin & Restaurant Panel Demo Guide

## Part A: Admin Panel Walkthrough (`http://localhost:3000/admin/login`)
1. Sign in with `admin.demo@food4campus.in` (redirects to `/admin`).
2. **Dashboard Overview (`/admin`)**: Show platform KPIs, recent activity, and active demo orders.
3. **Restaurants (`/admin/restaurants`)**: Locate **Campus Bites** (MANIT Bhopal Campus Zone, `ACTIVE`).
4. **Campus Geo-Fencing (`/admin/geo-fencing`)**: View the 4 campus service zones (`MANIT Bhopal`, `IIT Delhi`, `NIT Trichy`, `BITS Pilani`).
5. **Orders & Dispatch (`/admin/orders`, `/admin/dispatch`)**: Inspect orders across all 7 lifecycle states (`F4C-DEMO-1001` through `F4C-DEMO-1007`) and demo delivery partners (`Vikram Patel`, `Suresh Yadav`).
6. **Menu, Coupons & Promotions (`/admin/menu`, `/admin/coupons`, `/admin/promotions`)**: Show `CAMPUS20` coupon and Food4Campus launch promotion.
7. **Users, Finance & Analytics (`/admin/users`, `/admin/finance`, `/admin/analytics`, `/admin/roles`, `/admin/settings`)**: Demonstrate role-based governance and platform configuration.

## Part B: Restaurant Panel Walkthrough (`http://localhost:3000/login`)
1. Sign in with `restaurant.demo@food4campus.in` (redirects to `/dashboard` for **Campus Bites**).
2. **Store Dashboard (`/dashboard`)**: Show Campus Bites order overview, revenue, and recent orders.
3. **Menu Management (`/dashboard/menu`)**: Show all 7 categories and 11 items (e.g., `Veg Burger` ₹79, `Paneer Sandwich` ₹99, `Masala Dosa` ₹89, `Cold Coffee` ₹69, `Masala Chai` ₹25). Demonstrate editing a price or toggling item availability.
4. **Orders & Kitchen Queue (`/dashboard/orders`, `/kitchen`)**:
   - Accept incoming order `F4C-DEMO-1001` (`PENDING` → `CONFIRMED`).
   - Update preparation status (`CONFIRMED` → `PREPARING` → `READY`).
5. **Reviews, Finance & Settings (`/dashboard/reviews`, `/dashboard/finance`, `/dashboard/settings`)**: Show the 3 verified demo reviews, store revenue summary, and 08:00–23:30 operating hours.

## Part C: Resetting Demo State
After any live mutations during a rehearsal, reset all demo orders and menu prices in 1 second:
```bash
cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-backend-isl
npm run seed:demo
```
