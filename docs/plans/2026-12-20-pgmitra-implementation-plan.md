# PGMitra Implementation Plan

> **Execution:** Autonomous full-stack implementation, 4-pass audit, and full QA verification in `d:\StaySetu`.

**Goal:** Build and verify **PGMitra**, a 100% free, zero-brokerage, mobile-first accommodation & roommate discovery platform focused on Ahmedabad, Gujarat, with full public discovery, Leaflet map search, roommate compatibility matching, user/owner/admin dashboards, technical SEO, AdSense readiness, and DPDPA-aligned security.

**Architecture:** Next.js App Router (TypeScript) with a centralized design system (Tailwind CSS + Radix UI + Lucide Icons), PostgreSQL database via Drizzle ORM supporting both `postgres` (Supabase/Neon/self-hosted PG) and `@electric-sql/pglite` (real in-process PostgreSQL for zero-Docker local dev & integration tests), Leaflet + OpenStreetMap for mapping, and custom `scrypt` + HMAC-SHA256 HTTP-only cookie authentication.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, Radix UI, Lucide React, Drizzle ORM, PGlite / PostgreSQL, Zod, Leaflet / React-Leaflet, Vitest, Playwright.

---

### Task 1: Project Scaffolding & Design System
- Initialize Next.js App Router TypeScript project in `d:\StaySetu` with Tailwind CSS, Lucide React, Radix UI primitives, Zod, Drizzle ORM, `@electric-sql/pglite`, `postgres`, `leaflet`, `react-leaflet`, `vitest`, `@playwright/test`.
- Create `LICENSE` (MIT), `.env.example`, `src/config/brand.ts` (configurable brand name `PGMitra`), and centralized design tokens (`src/app/globals.css`).
- Build reusable UI primitives (`Button`, `Input`, `Badge`, `Card`, `Select`, `Sheet/Modal`, `Tabs`, `Toast`, `EmptyState`, `Skeleton`).

### Task 2: Database Architecture, Migrations & Ahmedabad Seed Data
- Design normalized PostgreSQL schema in `src/db/schema.ts` and SQL migration `supabase/migrations/001_initial_schema.sql` covering: `users`, `sessions`, `owner_profiles`, `cities`, `localities`, `landmarks`, `properties`, `room_types`, `property_images`, `amenities`, `property_amenities`, `roommate_profiles`, `favorites`, `saved_searches`, `inquiries`, `messages`, `verification_requests`, `moderation_reports`, `notifications`, `articles`, `ad_placements`, `analytics_events`, `data_sources`, `data_imports`, `audit_logs`, `platform_settings`.
- Build `src/db/index.ts` supporting `DATABASE_URL` (PostgreSQL) with automatic fallback to local `.data/pglite` (real PostgreSQL WASM) so the app and tests run out-of-the-box.
- Create `docs/er-diagram.md` and `src/db/seed.ts` with 26+ verified Ahmedabad localities, 16+ colleges/IT hubs/metro stations, 14+ clearly-labeled `is_demo: true` sample properties, 8+ roommate profiles, 6+ local accommodation guides, and default AdSense placements (disabled by default).

### Task 3: Security, Auth & Core API Layer
- Implement `src/lib/auth.ts`: `scrypt` password hashing, HMAC-SHA256 signed HTTP-only session cookies, CSRF origin/token checks, RBAC helpers (`seeker`, `owner`, `admin`), and in-memory/DB rate limiting.
- Implement API routes with Zod validation:
  - `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/recover`
  - `/api/properties`, `/api/properties/[id]`, `/api/properties/[id]/inquire`
  - `/api/roommates`, `/api/roommates/[id]`
  - `/api/locations/autocomplete`
  - `/api/user/favorites`, `/api/user/saved-searches`, `/api/user/account` (export & delete)
  - `/api/owner/properties`, `/api/owner/inquiries`, `/api/owner/verification`
  - `/api/admin/moderation`, `/api/admin/reports`, `/api/admin/ads`, `/api/admin/imports`, `/api/admin/settings`
  - `/api/reports` (report incorrect listing / abuse)
  - `/api/analytics` (privacy-safe event tracking)
  - `/api/health`

### Task 4: Public Discovery, Search Engine & Map View
- Homepage (`/`) with intent-first search bar + autocomplete (locality, college, metro, PIN), quick category pills, Ahmedabad neighborhood cards, budget discovery, student/professional tracks, how it works, safety highlights, and local guides.
- Discovery & Search (`/search`, `/pg`, `/hostels`, `/coliving`, `/rooms`, `/shared-apartments`, `/map`) with URL-persisted filters (rent, deposit, gender, sharing, food, veg/non-veg, AC, Wi-Fi, attached bath, laundry, parking, curfew, owner/verified), sorting, pagination, mobile filter drawer, and Leaflet + OpenStreetMap interactive map.
- SEO Landing Pages: `/ahmedabad`, `/ahmedabad/[category]`, `/ahmedabad/[category]/[locality]`, `/ahmedabad/pg-near/[landmark]`, `/locations`, `/guides`, `/guides/[slug]`.

### Task 5: Property Details, Roommates, Compare & Saved
- Property Detail (`/property/[slug]`) with photo gallery, room-type pricing table, amenities, food & house rules, nearby landmarks, Leaflet location pin, conditional Call/WhatsApp buttons (only when `contact_consent` is true), inquiry form, Save/Share/Compare buttons, Report issue modal, and similar properties.
- Roommates (`/roommates`, `/roommates/[id]`) with Room Wanted & Room Available listings, transparent 0–100% compatibility score breakdown, lifestyle filters, and privacy-respecting contact.
- Compare (`/compare`) side-by-side comparison of up to 4 properties + Saved (`/saved`).
- Trust, Support & Legal pages: `/about`, `/contact`, `/help`, `/safety`, `/community-guidelines`, `/privacy`, `/terms`, `/report`.

### Task 6: Auth, User, Owner & Admin Dashboards
- Auth pages: `/login`, `/register`, `/recover`.
- User Dashboard (`/dashboard`): saved properties, saved searches, roommate profile editor, inquiries, privacy center (DPDP consent, data export JSON, account deletion).
- Owner Portal (`/owner`): multi-step property submission wizard (with autosave, validation, preview), manage properties/rooms/rent/availability, inquiry inbox, verification request, analytics.
- Admin Portal (`/admin`): moderation queue (approve/reject/suspend), verification workflow, abuse/incorrect-listing reports, locality/amenity/article management, AdSense placement manager (global toggle OFF by default), CSV data import with source registry, audit logs.

### Task 7: SEO, AdSense Readiness, Documentation & 4-Pass Audit
- `robots.txt` (`src/app/robots.ts`), segmented `sitemap.xml` (`src/app/sitemap.ts`), `ads.txt` (`src/app/ads.txt/route.ts`), dynamic `generateMetadata`, JSON-LD structured data (`Accommodation`, `BreadcrumbList`, `FAQPage`), canonical URLs.
- Complete documentation in `docs/`: `architecture.md`, `api.md`, `er-diagram.md`, `security-audit.md`, `privacy-compliance.md`, `deployment-guide.md`, `license-report.md`, `testing-report.md`, `launch-checklist.md`, and `README.md`.
- Execute 4-pass audit, Vitest unit/integration suite, Playwright E2E suite (375px mobile & 1280px desktop), ESLint, TypeScript check, and `next build`.
