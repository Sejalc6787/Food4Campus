# Restaurant Backend — Knowledge Base

## Overview

REST API backend for the **Restaulab** white-label restaurant platform.
Serves the **Admin/Kitchen Web** (Next.js) and **Customer Mobile** (Flutter) apps.
Every request is resolved to a tenant so a single deployment can power multiple branded restaurant clients.

| Stack            | Version  |
| ---------------- | -------- |
| Node.js          | ≥ 22     |
| Express          | 5.x      |
| TypeScript       | 5.7      |
| Zod              | 3.24     |
| ESLint           | 9 (flat) |
| Vitest           | 2.x      |
| Helmet           | 8.x      |

---

## Folder Structure

```
restaurant-backend-isl/
├── src/
│   ├── index.ts                     # Express app bootstrap
│   ├── config/
│   │   ├── env.ts                   # Zod-validated environment variables
│   │   ├── whitelabel.types.ts      # Canonical TenantConfig types (shared contract)
│   │   ├── tenant.resolver.ts       # Middleware — resolves tenant per request
│   │   └── tenants/
│   │       └── default.ts           # Default "Elato" tenant config
│   ├── middleware/
│   │   └── errorHandler.ts          # AppError, ZodError, asyncHandler
│   └── routes/
│       ├── tenant.routes.ts         # GET /api/v1/tenant/config
│       ├── auth.routes.ts           # Auth stub
│       ├── restaurant.routes.ts     # Restaurant CRUD stub
│       ├── menu.routes.ts           # Menu & category stub
│       ├── order.routes.ts          # Order lifecycle stub
│       ├── kitchen.routes.ts        # Kitchen / KOT stub
│       └── admin.routes.ts          # Admin panel stub
├── .env                             # Runtime environment (gitignored)
├── .env.example                     # Template for .env
├── package.json
├── tsconfig.json
└── eslint.config.mjs
```

---

## White-Label Architecture

### Shared Contract — `TenantConfig`

Defined in `src/config/whitelabel.types.ts`, this type is the **single source of truth** mirrored across all three projects (backend, web, mobile).

| Section      | Purpose                                           |
| ------------ | ------------------------------------------------- |
| `branding`   | App name, tagline, logos, icon                     |
| `colors`     | 17 semantic color tokens (primary → borderDark)   |
| `typography` | Font families, weights, border radii              |
| `features`   | 6 feature-flag groups (auth, customer, kitchen, admin, ordering, payment) |
| `locale`     | Currency, language, date/time format, phone prefix |

### Tenant Resolution — `tenantMiddleware`

Order of resolution (first non-empty wins):

1. `x-tenant-id` request header
2. `?tenant=` query parameter
3. `TENANT_ID` environment variable
4. Subdomain (`elato.example.com` → `elato`)
5. Hardcoded default: `elato`

The resolved `TenantConfig` is attached to `req.tenant` and available in all route handlers.

### Adding a New Tenant

1. Copy `src/config/tenants/default.ts` → `src/config/tenants/<slug>.ts`
2. Customise branding, colors, features, locale
3. Import & register in `src/config/tenant.resolver.ts`:
   ```ts
   import { myTenant } from './tenants/my-tenant.js';
   const tenantRegistry = {
     elato: defaultTenant,
     'my-tenant': myTenant,
   };
   ```
4. Done — set `x-tenant-id: my-tenant` to use it.

---

## Environment Variables

Validated via Zod in `src/config/env.ts`. Missing or invalid values fail hard on startup.

| Variable        | Default                    | Description                       |
| --------------- | -------------------------- | --------------------------------- |
| `NODE_ENV`      | `development`              | `development / production / test` |
| `PORT`          | `3001`                     | HTTP listen port                  |
| `HOST`          | `localhost`                | Bind address                      |
| `DATABASE_URL`  | —                          | DB connection string              |
| `CORS_ORIGINS`  | `http://localhost:3000`    | Comma-separated allowed origins   |
| `API_PREFIX`    | `/api/v1`                  | URL prefix for all routes         |
| `JWT_SECRET`    | —                          | Secret for JWT signing            |
| `JWT_EXPIRES_IN`| `7d`                       | JWT token TTL                     |
| `TENANT_ID`     | —                          | Default tenant slug               |

---

## Error Handling

`src/middleware/errorHandler.ts` exports:

- **`AppError`** — operational error class with `statusCode`
- **`asyncHandler`** — wraps async route handlers to forward rejections
- **`errorHandler`** — central Express error middleware

Error types handled:
| Type       | Status | Response shape                    |
| ---------- | ------ | --------------------------------- |
| `ZodError` | 400    | `{ errors: fieldErrors }`         |
| `AppError` | custom | `{ message }`                     |
| Generic    | 500    | `{ message }` (stack in dev only) |

---

## Route Modules

All route files export a default `Router`. They are mounted in `src/index.ts` under `API_PREFIX`.

| Route File          | Prefix            | Screens Served                        |
| ------------------- | ----------------- | ------------------------------------- |
| `tenant.routes.ts`  | `/tenant`         | Config endpoint for web/mobile init   |
| `auth.routes.ts`    | `/auth`           | Login, OTP, register                  |
| `restaurant.routes` | `/restaurants`    | Discovery, detail, management         |
| `menu.routes.ts`    | `/menu`           | Categories, items, customisations     |
| `order.routes.ts`   | `/orders`         | Cart, checkout, tracking, history     |
| `kitchen.routes.ts` | `/kitchen`        | KOT queue, status updates, insights   |
| `admin.routes.ts`   | `/admin`          | Users, roles, analytics, promotions   |

---

## Scripts

```bash
npm run dev          # Start with hot-reload (tsx watch)
npm run build        # Compile TypeScript → dist/
npm start            # Run compiled output
npm run lint         # ESLint (flat config)
npm run format       # Prettier
npm test             # Vitest
npm run type-check   # tsc --noEmit
```

---

## Extending the Backend

### Add a new route module

1. Create `src/routes/<module>.routes.ts` exporting a `Router`
2. Import in `src/index.ts` and mount: `app.use(\`\${api}/<module>\`, moduleRoutes);`

### Add a new feature flag

1. Add the boolean to the relevant group in `TenantConfig.features` (`whitelabel.types.ts`)
2. Set its default in `tenants/default.ts`
3. Mirror the field in the web `types.ts` and mobile `tenant_config.dart`

### Add a database

1. Install your ORM/driver (Prisma, Drizzle, Mongoose, etc.)
2. Use `envConfig.DATABASE_URL` for connection
3. Create `src/db/` folder with client, models, migrations

### Add authentication

1. Install `jsonwebtoken` (or `jose` for Edge)
2. Create `src/middleware/auth.ts` reading `envConfig.JWT_SECRET`
3. Apply to protected routes: `router.use(authMiddleware)`
4. Implement flows in `auth.routes.ts`

---

## Design Principles

- **Modular** — each feature is a self-contained route module
- **Scalable** — stateless, tenant-resolved, ready for horizontal scaling
- **Type-safe** — strict TypeScript with Zod runtime validation
- **White-label first** — tenant config drives branding, features, and locale
- **No vendor lock-in** — no proprietary dependencies; swap DB, auth, or hosting freely
