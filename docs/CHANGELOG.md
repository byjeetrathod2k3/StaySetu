# Changelog — StaySetu

## [1.0.0] — 2026-12-20
### Added
- Full **StaySetu** brand identity (`#40243B`, `#DCE78A`, `#FFFAF1`, `#D9E4F2`, `#AE432E`, `#6A5864`, `#E7E0D7`) and official logo pack integration.
- PostgreSQL + Drizzle ORM + PGlite dual-mode database with migrations `001_initial_schema.sql` and `002_enterprise_account_admin.sql`.
- Ahmedabad Location Intelligence (26+ localities, 16+ colleges/IT parks/Metro stations, Gujarati/Hindi/typo-tolerant search).
- Interactive Leaflet + OpenStreetMap discovery, comparison table, roommate compatibility engine, and `/tools` calculators/checklists.
- Profile-based user workspace (`/dashboard`), Owner Portal (`/owner`), and dedicated Enterprise Admin Console (`/admin` without public header/footer).
- Multi-role RBAC (`src/lib/rbac.ts`), in-app Notification Centre, Audit Logs, SEO hub (`/ahmedabad`), segmented XML sitemaps, and disabled-by-default AdSense readiness.
- HTTP security headers (`next.config.ts`), global `error.tsx` & `loading.tsx`, and 28 automated tests (10 Vitest + 18 Playwright E2E).
