# Backup & Rollback Guide — StaySetu

## 1. Database Backup (PostgreSQL / Supabase / Neon)
Before applying any schema migration (`supabase/migrations/*.sql`):
```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="backup_$(date +%Y%m%d_%H%M%S).dump"
```

## 2. Database Restore
```bash
pg_restore --dbname="$DATABASE_URL" --clean --if-exists backup_YYYYMMDD_HHMMSS.dump
```

## 3. Application Rollback
- **Vercel / Cloudflare / Managed Hosting:** Promote the previous immutable deployment in the hosting dashboard.
- **Self-Hosted Node.js:** Check out the previous release tag, run `npm ci && npm run build`, and restart the process manager (`pm2 restart staysetu` or `systemd`).
