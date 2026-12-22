# Food4Campus — Neon Database & Demo Setup Guide

> **Security Note**: Database URLs and demo passwords are never stored in public docs or frontend code. Local demo passwords live privately in `important/food4campus_demo_credentials.local.md` (excluded from Git via `.gitignore`).

## 1. Environments & Neon Branching
- **Local Development**: Local PostgreSQL or dedicated Neon `dev` branch.
- **Staging / Competition Demo**: Dedicated Neon `staging/demo` branch (safe for `npm run seed:demo`).
- **Production**: Dedicated Neon `main` branch (`NODE_ENV=production` — `seed:demo` refuses to run in production).

## 2. Neon Environment Variables (`restaurant-backend-isl/.env`)
Configure both strings from your Neon Console:
- `DATABASE_URL`: Neon **pooled** connection string (`-pooler` hostname, `?sslmode=require`) used by `src/config/database.ts`.
- `DIRECT_URL`: Neon **direct** connection string (non-pooler hostname, `?sslmode=require`) used by `prisma.config.ts` for migrations.

## 3. Apply Migrations & Seed Demo Data (Neon Dev/Staging)
```bash
cd /Users/ajiteshvishwakarma/Downloads/Food4Campus/restaurant-backend-isl
npm run db:generate
npm run db:migrate:deploy
npm run seed:demo
```

## 4. Demo Accounts (Passwords in Private Local File)
- **Admin Login**: `https://food4campus.vercel.app/admin` (or `http://localhost:3000/admin`) — `admin.demo@food4campus.in`, `SUPER_ADMIN`
- **Restaurant Login**: `https://food4campus.vercel.app/restaurant` (or `http://localhost:3000/restaurant`) — `restaurant.demo@food4campus.in`, `RESTAURANT_OWNER` for **Campus Bites**
- **Student Web Prototype**: `https://food4campus.vercel.app/campus` (or `http://localhost:3000/campus`)
