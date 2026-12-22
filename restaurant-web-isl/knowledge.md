# Admin & Kitchen Web — Knowledge Base

## Overview

Web dashboard for the **Restaulab** white-label restaurant platform.
Serves two primary personas:

- **Kitchen Staff** — live order queue, KOT management, busy mode, allergen alerts
- **Admin / Store Manager** — restaurant management, users & RBAC, promotions, analytics, delivery dispatch

Built as a single Next.js app; role-based routing controls which sections each user can access.

| Stack          | Version    |
| -------------- | ---------- |
| Next.js        | 16.x       |
| React          | 19.x       |
| Tailwind CSS   | 4.x        |
| TypeScript     | 5.x        |

---

## Folder Structure

```
restaurant-web-isl/
├── app/
│   ├── layout.tsx               # Root layout — fonts, TenantProvider, CSS vars
│   ├── page.tsx                 # Landing page with module cards
│   ├── globals.css              # Two-tier CSS variable system for white-labeling
│   ├── kitchen/                 # (planned) Kitchen panel pages
│   └── admin/                   # (planned) Admin portal pages
├── lib/
│   └── whitelabel/
│       ├── types.ts             # TenantConfig types (mirrors backend)
│       ├── default-tenant.ts    # Default "Elato" config
│       ├── tenant-resolver.ts   # getTenantConfig() + tenantToCSSVars()
│       ├── tenant-context.tsx   # React context + useTenant() hook
│       └── index.ts             # Barrel exports
├── public/                      # Static assets (logos, icons)
├── .env.local                   # NEXT_PUBLIC_TENANT_ID, API_URL
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
└── eslint.config.mjs
```

---

## White-Label Theming — Two-Tier CSS Architecture

### Problem Solved

Tailwind CSS v4 uses `@theme inline` to register design tokens for utility classes (`bg-primary`, `text-text-primary`, etc.). A naïve approach — `--color-primary: var(--color-primary)` — creates circular self-references that resolve to nothing.

### Solution

**Tier 1 — Tenant vars (`--tenant-*`)** defined in `:root` with Elato defaults.
Overridden at runtime via the `style` prop on `<body>` in `layout.tsx`.

```css
:root {
  --tenant-primary: #ee8c2b;
  /* ... */
}
```

**Tier 2 — Tailwind tokens** in `@theme inline` reference the tenant vars:

```css
@theme inline {
  --color-primary: var(--tenant-primary);
  /* ... */
}
```

This means:
- `bg-primary` → `var(--color-primary)` → `var(--tenant-primary)` → `#ee8c2b`
- Changing `--tenant-primary` at runtime instantly updates all Tailwind utilities

### Available Tailwind Utility Colors

| Utility Class           | Mapped CSS Var            |
| ----------------------- | ------------------------- |
| `bg-primary`            | `--tenant-primary`        |
| `text-primary`          | `--tenant-primary`        |
| `bg-primary-dark`       | `--tenant-primary-dark`   |
| `bg-primary-light`      | `--tenant-primary-light`  |
| `bg-secondary`          | `--tenant-secondary`      |
| `bg-accent`             | `--tenant-accent`         |
| `bg-success`            | `--tenant-success`        |
| `bg-danger`             | `--tenant-danger`         |
| `bg-warning`            | `--tenant-warning`        |
| `bg-info`               | `--tenant-info`           |
| `bg-bg-light`           | `--tenant-bg-light`       |
| `bg-bg-dark`            | `--tenant-bg-dark`        |
| `bg-surface-light`      | `--tenant-surface-light`  |
| `bg-surface-dark`       | `--tenant-surface-dark`   |
| `text-text-primary`     | `--tenant-text-primary`   |
| `text-text-secondary`   | `--tenant-text-secondary` |
| `border-border-light`   | `--tenant-border-light`   |
| `border-border-dark`    | `--tenant-border-dark`    |
| `font-display`          | `--tenant-font-display`   |
| `font-body`             | `--tenant-font-body`      |
| `rounded-sm` → `full`   | `--tenant-radius-*`       |

All support opacity modifiers: `bg-primary/10`, `text-primary/80`, etc.

---

## Tenant Provider (React)

### Server Components

Use the function directly — no hook needed:

```tsx
import { getTenantConfig } from "@/lib/whitelabel";

export default function Page() {
  const tenant = getTenantConfig();
  return <h1>{tenant.branding.appName}</h1>;
}
```

### Client Components

Wrap in `TenantProvider` (done in `layout.tsx`), then use the hook:

```tsx
"use client";
import { useTenant } from "@/lib/whitelabel";

export function Logo() {
  const tenant = useTenant();
  return <img src={tenant.branding.logo.light} alt={tenant.branding.appName} />;
}
```

### Adding a New Tenant

1. Create `lib/whitelabel/tenants/<slug>.ts` exporting a `TenantConfig`
2. Register in `tenant-resolver.ts` `tenantRegistry`
3. Set `NEXT_PUBLIC_TENANT_ID=<slug>` in `.env.local`

---

## Screen Mapping (from HTML mockups)

### Kitchen Panel Screens

| Screen                          | Route (planned)          | Key Features                              |
| ------------------------------- | ------------------------ | ----------------------------------------- |
| Kitchen Panel — Live Order Queue | `/kitchen`              | Real-time KOT cards, status tabs, filters |
| Kitchen Daily Insights          | `/kitchen/insights`      | Revenue chart, peak hours, popular items  |
| Kitchen Order Detail            | `/kitchen/orders/[id]`   | Item-level status, allergen badges        |
| Kitchen Staff Management        | `/kitchen/staff`         | Staff list, roles, performance            |
| Stock Management                | `/kitchen/stock`         | Inventory levels, alerts, reorder         |

### Admin Portal Screens

| Screen                          | Route (planned)          | Key Features                              |
| ------------------------------- | ------------------------ | ----------------------------------------- |
| Admin Dashboard                 | `/admin`                 | KPIs, charts, recent activity             |
| Restaurant Management           | `/admin/restaurants`     | CRUD, operating hours, delivery zones     |
| User Management                 | `/admin/users`           | Staff list, RBAC, invite                  |
| Promotions                      | `/admin/promotions`      | Coupons, auto-discounts, scheduling       |
| Analytics / Financial           | `/admin/analytics`       | Revenue, orders, customer metrics         |
| Customer Reviews                | `/admin/reviews`         | Moderation, reply, ratings summary        |
| Geo-Fencing                     | `/admin/geo-fencing`     | Delivery zone map, radius config          |
| Delivery Partners               | `/admin/delivery`        | Partner list, assignments, tracking       |
| Menu Management                 | `/admin/menu`            | Categories, items, add-ons, pricing       |
| Settings                        | `/admin/settings`        | General, branding, notifications          |

---

## Environment Variables

| Variable                   | Default                       | Description              |
| -------------------------- | ----------------------------- | ------------------------ |
| `NEXT_PUBLIC_TENANT_ID`    | `elato`                       | Active tenant slug       |
| `NEXT_PUBLIC_API_URL`      | `http://localhost:3001/api/v1`| Backend API base URL     |
| `NEXT_PUBLIC_WEB_URL`      | `http://localhost:3000`       | This app's public URL    |

---

## Scripts

```bash
npm run dev      # Next.js dev server (http://localhost:3000)
npm run build    # Production build
npm start        # Start production server
npm run lint     # ESLint
```

---

## Extending the Web App

### Add a new page

1. Create `app/<section>/page.tsx` (e.g., `app/kitchen/page.tsx`)
2. Use `getTenantConfig()` for server components or `useTenant()` for client components
3. Use Tailwind classes with tenant tokens: `bg-primary`, `text-text-primary`, `border-border-light`

### Add a new color token

1. Add to `TenantColors` in `lib/whitelabel/types.ts`
2. Add default value in `lib/whitelabel/default-tenant.ts`
3. Map in `tenantToCSSVars()` in `tenant-resolver.ts` as `--tenant-<name>`
4. Add CSS fallback in `globals.css` `:root`
5. Bridge in `@theme inline`: `--color-<name>: var(--tenant-<name>)`
6. Mirror in backend `whitelabel.types.ts` and mobile `tenant_config.dart`

### Add a new feature flag

1. Add to the relevant group in `TenantFeatures` (both `types.ts` files)
2. Set default in `default-tenant.ts`
3. Use conditionally: `{tenant.features.kitchen.myFlag && <Component />}`

### Consume backend API

```tsx
const res = await fetch(`${tenant.apiBaseUrl}/orders`, {
  headers: { "x-tenant-id": tenant.tenantId },
});
```

---

## Design Principles

- **Server-first** — maximise Server Components; use `"use client"` only when needed
- **White-label first** — every color, font, and feature comes from TenantConfig
- **No hardcoded brand values** — always reference CSS variables or tenant config
- **Feature-flag driven** — toggle UI sections via `tenant.features.*`
- **Accessible** — semantic HTML, proper contrast via tenant tokens
