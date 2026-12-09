# Docker Deployment Guide (Praso)

This repository is configured with a single-host Docker Compose stack (`caddy` + `frontend` + `backend` + `postgres` + `redis`).

## Architecture

- **`caddy`** (`80` / `443`): Reverse proxy & automatic Let's Encrypt HTTPS. Routes `/api/*` to `backend:5000` and all other traffic to `frontend:3000` (same-origin, zero CORS issues).
- **`frontend`** (`3000`): Next.js 16 standalone production server. Uses `INTERNAL_API_URL=http://backend:5000/api/v1` for SSR and `NEXT_PUBLIC_API_URL=/api/v1` in the browser.
- **`backend`** (`5000`): Express 5 API + Prisma. Syncs schema on boot (`prisma db push`).
- **`postgres`**: PostgreSQL 16 with persistent `pgdata` volume.
- **`redis`**: Redis 7 with AOF persistence (`redisdata` volume).

---

## 1. Local Docker Testing

1. Copy `.env.docker.example` to `.env` in the repo root and fill in your Razorpay/MSG91/Gmail/Google values (keep `CADDY_SITE_ADDRESS=:80`, `FRONTEND_URL=http://localhost`, `NEXT_PUBLIC_SITE_URL=http://localhost`, `RUN_DB_SEED=true` for first boot).
2. Build and start:
   ```bash
   docker compose up -d --build
   ```
3. Open `http://localhost` (frontend) and `http://localhost/api/health` (backend health).
4. Set `RUN_DB_SEED=false` in `.env` after initial seed.

---

## 2. Production Deployment on a 4 GB VPS (`praso.in`)

1. **DNS**: Point `A` records for `praso.in` and `www.praso.in` to your VPS IPv4 address.
2. **Firewall**: Allow ports `22` (SSH), `80` (HTTP), and `443` (HTTPS / HTTP3 UDP).
3. **Install Docker** on Ubuntu/Debian VPS:
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
4. **Configure `.env`** on the VPS from `.env.docker.example`:
   ```env
   CADDY_SITE_ADDRESS=praso.in, www.praso.in
   FRONTEND_URL=https://praso.in
   NEXT_PUBLIC_SITE_URL=https://praso.in
   NEXT_PUBLIC_API_URL=/api/v1
   ```
   Fill in strong `POSTGRES_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and your live Razorpay / MSG91 / Gmail / Google credentials.
5. **Start the stack**:
   ```bash
   docker compose up -d --build
   ```
   Caddy will automatically issue and renew SSL certificates for `praso.in` and `www.praso.in`.

---

## 3. Migrating Existing Data from Supabase (Optional)

If you already have orders/users/products in Supabase:
```bash
# Export from Supabase
pg_dump "postgresql://postgres:<PASSWORD>@<SUPABASE_HOST>:5432/postgres" --no-owner --no-acl -F c -f supabase.dump

# Restore into Docker Postgres
cat supabase.dump | docker compose exec -T postgres pg_restore -U praso -d praso --clean --if-exists --no-owner --no-acl
```

---

## 4. Automated Daily Backups

Make `scripts/backup-db.sh` executable and add a daily 3:00 AM cron job:
```bash
chmod +x scripts/backup-db.sh
crontab -e
# Add:
0 3 * * * cd /path/to/repo && ./scripts/backup-db.sh >> /var/log/praso-backup.log 2>&1
```
