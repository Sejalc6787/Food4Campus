# 🔄 Demo Login → Real Login Guide

## Current Setup

| What             | Status                                    |
| ---------------- | ----------------------------------------- |
| **Database**     | ✅ PostgreSQL connected (`restaurant_db`) |
| **Auth Demo**    | ✅ Any phone + OTP `123456` works         |
| **Other Routes** | ✅ Real DB (restaurants, orders, etc.)    |

**Demo is only for login.** All other API routes (restaurants, cart, orders, etc.) use the real database.

---

## How to Switch from Demo Auth to Real Auth

### 1. Set `DEMO_MODE=false` in `.env`

```env
DEMO_MODE=false
```

This disables the blanket demo bypass. Only `DEMO_PHONE` (default `+910000000000`) will still accept OTP `123456`.

### 2. Set Up SMS Provider for Real OTP

Configure your SMS provider (e.g. Twilio, MSG91) in `auth.service.ts`.

### 3. Restart Backend

```bash
npm run dev
```

---

## Environment Variables

| Variable       | Default         | Description                                                   |
| -------------- | --------------- | ------------------------------------------------------------- |
| `DEMO_MODE`    | `true`          | `true` = any phone works with OTP 123456. `false` = real auth |
| `DEMO_PHONE`   | `+910000000000` | Fallback demo phone when `DEMO_MODE=false`                    |
| `DEMO_OTP`     | `123456`        | The OTP for demo login                                        |
| `DATABASE_URL` | _(set in .env)_ | PostgreSQL connection string                                  |
| `JWT_SECRET`   | _(set in .env)_ | Secret for signing JWT tokens                                 |

---

## Files Involved

| File                                  | Demo Scope                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| `src/modules/auth/auth.controller.ts` | `sendOtp`, `verifyOtp`, `getProfile`, `updateProfile` — bypassed for demo users |
| `src/config/database.ts`              | Eagerly connects to real PostgreSQL                                             |
| `src/index.ts`                        | No demo interceptor — all routes hit real DB                                    |
| `.env`                                | `DEMO_MODE`, `DATABASE_URL`, `JWT_SECRET` config                                |
