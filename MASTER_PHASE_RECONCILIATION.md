# StaySetu — Master Phase Reconciliation Matrix

**Assessment Date:** 2026-12-20  
**Release Candidate:** StaySetu v0.1.0 (64 Next.js App Router routes, 558 real Ahmedabad properties, 33 localities)

| Phase | Core Scope | Status | Primary Evidence | Remaining / External Blockers |
| --- | --- | --- | --- | --- |
| **Phase 1** | Initial architecture, PG/hostel/roommate discovery, Leaflet map, PostgreSQL/PGlite schema | **IMPLEMENTED AND VERIFIED** | `src/db/schema.ts`, `src/lib/queries.ts`, `src/app/search/page.tsx`, `src/app/map/page.tsx`, `tests/unit/core.test.ts` | None |
| **Phase 2** | StaySetu branding (`#40243B` / `#DCE78A` / `#FFFAF1` / `#AE432E`), logo pack, local SEO, AEO/GEO, cost/comparison tools | **IMPLEMENTED AND VERIFIED** | `public/brand/*`, `src/config/brand.ts`, `src/app/ahmedabad/*`, `src/app/tools/page.tsx`, `src/app/sitemap.ts`, `src/app/sitemaps/*` | Search Console domain verification requires live production domain |
| **Phase 3** | Unified RBAC accounts, user dashboard, multi-step owner portal, enterprise admin panel (no public header/footer) | **IMPLEMENTED AND VERIFIED** | `src/lib/rbac.ts`, `src/components/dashboard/UserDashboardClient.tsx`, `src/components/owner/OwnerPortalClient.tsx`, `src/components/admin/AdminPortalClient.tsx` | None |
| **Phase 4** | Real Ahmedabad directory import (558 deduplicated listings), demo removal, windowed pagination, default fallback images | **IMPLEMENTED AND VERIFIED** | `src/db/import-leads.ts`, `src/components/ui/pagination.tsx`, `public/brand/no-property-photo.jpg`, `public/brand/photo-unavailable.jpg` | None |
| **Phase 5** | Security hardening (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`), JSON-LD escaping, 0 npm vulnerabilities, clean build | **IMPLEMENTED AND VERIFIED** | `next.config.ts`, `npm.cmd audit` (0 vulns), `npm.cmd run build` (64 routes) | External TLS termination, DNS, & managed `DATABASE_URL` |
| **Phase 6** | Cookie Consent Platform (`ConsentProvider`), storage/ad enforcement, legal pages, DPDP Data Rights queue, Admin Governance Centre | **IMPLEMENTED AND VERIFIED** | `src/lib/consent.ts`, `src/components/providers/ConsentProvider.tsx`, `/cookie-policy`, `/copyright`, `/verification-policy`, `/api/admin/governance` | **REQUIRES LEGAL REVIEW** (registered entity name, address, Grievance Officer) |
| **AdSense Readiness** | Global toggle (disabled by default), Publisher ID validation, `/ads.txt`, consent-gated singleton `AdSlot`, Admin Ads panel | **TECHNICALLY PREPARED — GOOGLE APPROVAL PENDING** | `src/components/ads/AdSlot.tsx`, `src/app/ads.txt/route.ts`, `src/app/api/admin/moderation/route.ts` | Requires live domain ownership verification & Google AdSense site approval |
