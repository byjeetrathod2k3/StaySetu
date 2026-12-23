# Free-Tier Deployment & Infrastructure Cost Report

## Recommended Free-Tier Stack ($0/month initial launch)

| Component | Recommended Free Provider | Free-Tier Limits (Verify before launch) | Self-Hosted Migration Path |
| :--- | :--- | :--- | :--- |
| **Web / SSR App** | Vercel Hobby or Cloudflare Pages / Coolify | Generous bandwidth & serverless invocations | Standard `next build && next start` on any Node 20+ VPS |
| **PostgreSQL** | Supabase Free or Neon Free | 500 MB storage, 50k MAU / 0.5 GB branch | Standard PostgreSQL 15+ using `supabase/migrations/001_initial_schema.sql` |
| **Maps & Geocoding** | Leaflet + OpenStreetMap Tiles | Free open-source (respect OSM tile usage policy; switch to Protomaps/MapTiler at high scale) | Self-hosted OpenMapTiles / Protomaps PMTiles |
| **Local Dev / CI DB** | `@electric-sql/pglite` | 100% local in-process PostgreSQL WASM, $0 | Automatic via `DATABASE_URL` |

## Production Deployment Steps
1. Provision a PostgreSQL database (Supabase, Neon, or self-hosted).
2. Run `supabase/migrations/001_initial_schema.sql` against your database.
3. Configure environment variables from `.env.example` (generate a strong `AUTH_SESSION_SECRET`).
4. **Do NOT run `db:seed` demo properties in production** — instead seed only `cities`, `localities`, `landmarks`, and `amenities`, or import verified owner listings via `/admin`.
5. Build and start: `npm run build && npm run start`.
