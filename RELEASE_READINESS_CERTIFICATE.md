# StaySetu — Release Readiness Certificate

**Release Candidate:** StaySetu v0.1.0 (Ahmedabad Accommodation Discovery Platform)  
**Assessment Date:** 2026-12-20  
**Database Inventory:** 558 real deduplicated Ahmedabad accommodations across 33 localities (`0` demo properties)

## Release Readiness Gates

| Gate | Status | Evidence |
| --- | --- | --- |
| Clean production build | **PASS** | `npm.cmd run build` succeeded (58 routes, Turbopack) |
| TypeScript type checking | **PASS** | `npm.cmd run typecheck` (`tsc --noEmit`) exited 0 |
| ESLint checks | **PASS** | `npm.cmd run lint` exited 0 (0 errors, 7 `<img>` warnings) |
| Unit & integration tests | **PASS** | `npm.cmd test` — 11/11 passed (`tests/unit/core.test.ts`) |
| End-to-end browser tests | **PASS** | `npx.cmd playwright test` — 18/18 passed (`1280px`, `375px`, `320px`) |
| Dependency vulnerability scan | **PASS** | `npm.cmd audit` — 0 known vulnerabilities |
| Security headers & RBAC | **PASS** | CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS, `/api/admin/*` & `/api/owner/*` `403` isolation verified |
| Demo data removal | **PASS** | `0` `is_demo = true` rows in `.data/pglite`; demo seeding gated to test mode |
| Responsive overflow check | **PASS** | Zero horizontal overflow on `/` and `/search?page=29` across `1280px`, `375px`, `320px` |
| SEO & sitemap configuration | **PASS** | `/robots.txt`, `/sitemap.xml`, `/sitemaps/properties.xml`, `/sitemaps/localities.xml` return `200` |
| AdSense disabled by default | **PASS** | `adsEnabled = false` in `ad_settings` |
| Production domain, TLS & managed Postgres | **BLOCKED (Manual Infra)** | Requires user's verified production domain, DNS, HTTPS, and managed PostgreSQL (`DATABASE_URL`) before public launch |

## Final Release Decision
**READY FOR STAGING / CONTROLLED PRODUCTION DEPLOYMENT** once external domain DNS, HTTPS termination, and production `DATABASE_URL` / `SESSION_SECRET` environment variables are provisioned.
