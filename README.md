# PGMitra — Free & Open-Source Accommodation Discovery Platform (Ahmedabad)

**PGMitra** is a modern, mobile-first, zero-brokerage accommodation & roommate discovery platform initially focused on **Ahmedabad, Gujarat, India**.

- **100% Free Listings & Discovery:** No brokerage, no subscriptions, no booking commissions.
- **Direct Owner-Seeker Connection:** Explicit owner contact consent (`contact_consent`) before displaying Call/WhatsApp buttons, plus built-in inquiry forms.
- **Ahmedabad Location Intelligence:** 26+ localities, PIN codes, universities/colleges, IT parks, and Ahmedabad Blue & Red Line Metro stations.
- **Transparent Roommate Matching:** Rule-based compatibility scoring with clear match reasons and conflict notes.
- **AdSense Ready (Disabled by Default):** Admin-controlled placements with reserved `min-height` containers to prevent CLS.
- **Open-Source Stack:** Next.js App Router, TypeScript, Tailwind CSS, Radix UI, Drizzle ORM, PostgreSQL (`postgres` in production, `@electric-sql/pglite` for zero-Docker local dev), Leaflet + OpenStreetMap, Vitest, and Playwright.

---

## Quick Start (Local Development)

No external database or Docker is required for local development — PGMitra automatically runs embedded **PGlite** (real PostgreSQL in WASM) under `.data/pglite/` and seeds Ahmedabad demo data on first boot.

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Seed database (optional — auto-seeds on first boot too)
npm run db:seed

# 4. Start development server
npm run dev
```

Open `http://localhost:3000`.

### Local Dev & Seeding (Non-Production)
Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ chars) in `.env.local` before running `npm run db:seed`, or register a new seeker/owner account directly at `/register`.

> **Production Note:** Do not seed demo listings or demo accounts into production. Set `DATABASE_URL` to your PostgreSQL / Supabase / Neon instance, set a strong 32+ char `AUTH_SESSION_SECRET`, and run `supabase/migrations/001_initial_schema.sql`.

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & integration tests |
| `npm run test:e2e` | Run Playwright end-to-end browser tests |
| `npm run db:seed` | Seed Ahmedabad localities, landmarks, and demo data |

---

## Documentation

- [Reference Research Report](docs/research-report.md)
- [Implementation Plan](docs/plans/2026-12-20-pgmitra-implementation-plan.md)
- [ER Diagram & Schema](docs/er-diagram.md)
- [API Documentation](docs/api.md)
- [Security & DPDP Compliance](docs/security-and-privacy.md)
- [Deployment & Free-Tier Cost Report](docs/deployment-and-costs.md)
- [Dependency License Report](docs/license-report.md)
- [Production Launch Checklist](docs/launch-checklist.md)

## License

MIT License — see [LICENSE](LICENSE).
