# Docker Deployment Guide (Praso + Shared VPS Multi-Site)

This repository is configured with a single-host Docker Compose stack (`caddy` + `frontend` + `backend` + `postgres` + `redis`).
It also supports hosting a second independent project (such as **`sriraaj.com`**) on the **same 4 GB Ubuntu VPS** with:
- Isolated PostgreSQL databases & roles (zero Supabase pause limits)
- Shared Caddy automatic Let's Encrypt HTTPS (`80` / `443`)
- Separate Compose projects so deploying one site never restarts the other

---

## Architecture

- **`caddy`** (`80` / `443`): Reverse proxy & automatic Let's Encrypt HTTPS. Routes `/api/*` to `backend:5000` and all other traffic to `frontend:3000` for `praso.in`, plus imports `./caddy/sites/*.caddy` for additional domains (`sriraaj.com`).
- **`frontend`** (`3000`): Next.js 16 standalone production server. Uses `INTERNAL_API_URL=http://backend:5000/api/v1` for SSR and `NEXT_PUBLIC_API_URL=/api/v1` in the browser.
- **`backend`** (`5000`): Express 5 API + Prisma. Syncs schema on boot (`prisma db push --skip-generate`).
- **`postgres`**: PostgreSQL 16 with persistent `pgdata` volume (supports multiple isolated databases).
- **`redis`**: Redis 7 with AOF persistence (`redisdata` volume).

---

## 1. Fresh-Start Production Launch (`praso.in`) on Ubuntu 24.04 VPS

1. **DNS**: Point `A` records for `praso.in` and `www.praso.in` to your VPS IPv4 address.
2. **Firewall (UFW)**:
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 80
   sudo ufw allow 443
   sudo ufw enable
   ```
3. **Install Docker** on Ubuntu 24.04:
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   ```
4. **Clone repo & configure `.env`** from `.env.docker.example`:
   ```bash
   cp .env.docker.example .env
   nano .env
   ```
   Key values for first-boot fresh start:
   ```env
   CADDY_SITE_ADDRESS=praso.in, www.praso.in
   FRONTEND_URL=https://praso.in
   NEXT_PUBLIC_SITE_URL=https://praso.in
   NEXT_PUBLIC_API_URL=/api/v1

   POSTGRES_USER=praso
   POSTGRES_PASSWORD=<strong_random_db_password>
   POSTGRES_DB=praso
   RUN_DB_SEED=true
   ```
   Also fill `JWT_SECRET`, `JWT_REFRESH_SECRET`, live Razorpay keys, Resend/Gmail credentials (`RESEND_API_KEY`, `EMAIL_FROM=noreply@praso.in`, `SUPPORT_EMAIL=support.praso@gmail.com`), MSG91 keys, and Google OAuth credentials.
5. **First boot & seed**:
   ```bash
   docker compose up -d --build
   docker compose logs -f backend
   ```
6. **Turn off auto-seeding after first boot** (important so future restarts don't re-run seed):
   Set `RUN_DB_SEED=false` in `.env`, then run:
   ```bash
   docker compose up -d backend
   ```
7. **Admin check**: Sign in at `https://praso.in/admin` (`admin@praso.in` / `admin123` — change this password right after logging in, or update via Account/DB).

---

## 2. Hosting `sriraaj.com` on the Same VPS (Isolated & Modular)

Keep `sriraaj.com` in its own directory (e.g. `/opt/sriraaj`) with its own containers, while sharing `praso-postgres` and `praso-caddy`:

1. **Create an isolated DB + user for Sriraaj** from the Praso directory:
   ```bash
   chmod +x scripts/provision-db.sh
   ./scripts/provision-db.sh sriraaj sriraaj_user "<strong_sriraaj_db_password>"
   ```
   This creates a private `sriraaj` database owned by `sriraaj_user` (`postgres` cannot leak data between Praso and Sriraaj).
2. **In Sriraaj's own `docker-compose.yml`**:
   - Name its containers `sriraaj-frontend` and `sriraaj-backend`.
   - Attach them to the existing external `praso_net` network:
     ```yaml
     networks:
       praso_net:
         external: true
     ```
   - Point Sriraaj's backend `DATABASE_URL` to:
     `postgresql://sriraaj_user:<strong_sriraaj_db_password>@postgres:5432/sriraaj`
3. **Add `sriraaj.com` to Caddy** (point DNS `A` records for `sriraaj.com` & `www.sriraaj.com` to the same VPS IP first):
   ```bash
   cp caddy/sites/sriraaj.caddy.example caddy/sites/sriraaj.caddy
   # Edit caddy/sites/sriraaj.caddy if container names or ports differ
   docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

---

## 3. Automated Daily Backups (Praso + Sriraaj)

In `.env`, set `EXTRA_BACKUP_DBS=sriraaj` (comma-separated for additional DBs), make the script executable, and add a daily 3:00 AM cron job:
```bash
chmod +x scripts/backup-db.sh
crontab -e
# Add:
0 3 * * * cd /path/to/praso && ./scripts/backup-db.sh >> /var/log/praso-backup.log 2>&1
```
