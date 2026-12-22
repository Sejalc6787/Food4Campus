# Food4Campus — Competition Demo Setup Instructions

## 1. Prerequisites
- Node.js `>=22`
- Local PostgreSQL running (`restaurant_db` on port `5432`)

## 2. Start Backend & Web Prototype
1. **Backend API (`http://localhost:3001`)**:
   ```bash
   cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-backend-isl
   npm run dev
   ```
2. **Web Prototype & Panels (`http://localhost:3000`)**:
   ```bash
   cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-web-isl
   npm run dev
   ```

## 3. Competition Demo Routes
- **Student Campus Discovery, Affordability, AI Meal Finder & Tracker**: `http://localhost:3000/campus`
- **Campus Group Ordering**: `http://localhost:3000/campus/group-order`
- **Primary Student Research Survey & CSV Export**: `http://localhost:3000/campus/research`
- **Swiggy Food MCP Architecture & Business Impact**: `http://localhost:3000/campus/swiggy-impact`
- **5-Slide Competition Pitch Deck**: `http://localhost:3000/campus/pitch`
- **Restaurant / Admin Login**: `http://localhost:3000/login` / `http://localhost:3000/admin/login`

## 4. Safety & Demo Mode Guarantees
- **No Real Payments**: All checkouts on `/campus` and `/campus/group-order` run in **Prototype Demo Mode** and never invoke live Cashfree or Razorpay charges.
- **No Production Data Affected**: Prototype demo restaurants/menus are isolated in `restaurant-web-isl/lib/campus/campus-data.ts`, and survey responses are stored locally in `restaurant-web-isl/data/campus-research-responses.json`.
- **Repeatable Demo**: Use **Start New Demo Order** on `/campus` and **Reset Group Demo** on `/campus/group-order` to re-run the walkthrough cleanly.
