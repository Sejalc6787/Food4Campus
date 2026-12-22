# Restaurant White Label — Deployment Reference

> **Server:** `147.93.104.187` (Hostinger VPS, Ubuntu 24.04 LTS)
> **Deployed:** 2026-06-28

---

## 🌐 Live URLs

| Purpose | URL | Status |
|---------|-----|--------|
| API Backend | https://apifood.isoftwarelab.com | ✅ HTTPS Live |
| Admin & Owner Dashboard | https://restaurant.dharfar.com | ✅ HTTPS Live |
| Kitchen Display | https://kitchenfood.isoftwarelab.com | ✅ HTTPS Live |

**SSL Certificate:** Valid Jun 28 → Sep 26 2026 (auto-renews via certbot)

---

## 🔑 Login Credentials

| Role | Email / Phone | Password |
|------|---------------|----------|
| Super Admin | admin@isoftwarelab.com | `Admin@123` |
| Restaurant Owner | owner@isoftwarelab.com | `Owner@123` |
| Kitchen Staff | kitchen@isoftwarelab.com | `Kitchen@123` |
| Delivery Partner | +919666666666 | OTP `123456` |

### Login Pages
- Admin → https://restaurant.dharfar.com/admin/login
- Kitchen → https://kitchenfood.isoftwarelab.com/kitchen
- Owner Dashboard → https://restaurant.dharfar.com/login

---

## 🗄️ Database — PostgreSQL 16

| Field | Value |
|-------|-------|
| Host | localhost:5432 |
| Database | `isl_restaurant_template` |
| User | `isl_template` |
| Password | `isl_template_password` |
| Connection string | `postgresql://isl_template:isl_template_password@localhost:5432/isl_restaurant_template?schema=public` |

### Seeded Data

| Table | Rows |
|-------|------|
| tenants | 1 |
| users | 10 |
| restaurants | 3 (Koramangala, Whitefield, Indiranagar) |
| menu_categories | 27 |
| menu_items | 29 |
| promotions | 4 |
| orders | 3 (demo) |

---

## ⚙️ PM2 Processes

| ID | Name | Port | App |
|----|------|------|-----|
| 0 | hotel-backend | 8004 | Existing project |
| 1 | hotel_frontend | 5001 | Existing project |
| 3 | anpurna_backend | 8005 | Existing project |
| 4 | annapurna_frontend | 5002 | Existing project |
| 5 | rasoi_backend | 8006 | Existing project |
| 6 | rasoi_frontend | 5003 | Existing project |
| **7** | **restaurant_backend** | **8007** | **This project** |
| **8** | **restaurant_frontend** | **5004** | **This project** |

---

## 📁 Server File Paths

| Component | Path |
|-----------|------|
| Backend | `/root/restaurant-isl/backend/` |
| Frontend | `/root/restaurant-isl/frontend/` |
| Backend `.env` | `/root/restaurant-isl/backend/.env` |
| Frontend `.env.local` | `/root/restaurant-isl/frontend/.env.local` |
| Nginx site — API | `/etc/nginx/sites-available/restaurant-api` |
| Nginx site — Admin | `/etc/nginx/sites-available/restaurant-admin` |
| Nginx site — Kitchen | `/etc/nginx/sites-available/restaurant-kitchen` |
| SSL Certs | `/etc/letsencrypt/live/apifood.isoftwarelab.com/` |

---

## 🔁 Re-deploy Commands

### SSH into server
```bash
ssh root@147.93.104.187
# Password: Launchly@8871
```

### Sync & redeploy backend (from local Mac, run from project root)
```bash
rsync -avz --exclude node_modules --exclude .git --exclude dist --exclude .env \
  -e "ssh -o PasswordAuthentication=yes -o PubkeyAuthentication=no" \
  ./restaurant-backend-isl/ root@147.93.104.187:/root/restaurant-isl/backend/

ssh root@147.93.104.187 "cd /root/restaurant-isl/backend && npm run build && pm2 restart restaurant_backend"
```

### Sync & redeploy frontend (from local Mac, run from project root)
```bash
rsync -avz --exclude node_modules --exclude .git --exclude .next \
  -e "ssh -o PasswordAuthentication=yes -o PubkeyAuthentication=no" \
  ./restaurant-web-isl/ root@147.93.104.187:/root/restaurant-isl/frontend/

ssh root@147.93.104.187 "cd /root/restaurant-isl/frontend && npm run build && pm2 restart restaurant_frontend"
```

### Run a new DB migration
```bash
ssh root@147.93.104.187 "cd /root/restaurant-isl/backend && npx prisma migrate deploy && pm2 restart restaurant_backend"
```

### Re-seed the database
```bash
ssh root@147.93.104.187
cd /root/restaurant-isl/backend
npx tsx prisma/seed.ts                # restaurants, menus, users
npx tsx prisma/seed_credentials.ts   # admin/kitchen/owner passwords
```

---

## 📌 Important Notes

- **Reserved ports (do not reuse):** 8004, 8005, 8006, 5001, 5002, 5003, 8007, 5004
- **Nginx reload:** Always use `systemctl reload nginx` (NOT restart) to avoid downtime on other projects
- **Razorpay:** Credentials are blank in `.env`. Edit `/root/restaurant-isl/backend/.env` when ready, then `pm2 restart restaurant_backend`
