# StaySetu Baseline SEO & Content Architecture Audit

- **Date:** 2026-12-26
- **Target Production URL:** `https://staysetu.cypraon.com`
- **Stack:** Next.js 16.5.3 (App Router, SSR), React 19.3.1, Drizzle ORM 0.45.4, PostgreSQL (Supabase in prod, PGlite in local/CI), Cloudflare Workers (`@opennextjs/cloudflare`)
- **Verification Baseline:** `vitest run` (3 test files, 22 tests passing), `tsc --noEmit` (0 errors)

---

## 1. Existing Website Inventory & Business Context

- **Business Model:** Zero-brokerage PG, hostels, co-living spaces, rooms for rent, shared apartments, and compatibility-scored roommates platform.
- **Primary Market:** Ahmedabad, Gujarat, India (localities, universities/colleges, metro stations, IT parks).
- **Public Indexable Routes:**
  - Core & Hubs: `/`, `/ahmedabad`, `/ahmedabad/[category]` (11 category/budget hubs), `/ahmedabad/[category]/[locality]`, `/ahmedabad/pg-near/[landmark]`, `/locations`, `/map`, `/roommates`, `/tools`, `/list-property`
  - Listings: `/property/[slug]`
  - Editorial: `/guides`, `/guides/[slug]` (7 seeded articles)
  - Trust & Legal: `/about`, `/safety`, `/help`, `/privacy`, `/terms`, `/cookie-policy`, `/copyright`, `/community-guidelines`, `/verification-policy`
- **Non-Indexable Routes:** `/search`, `/compare`, `/saved`, `/login`, `/register`, `/recover`, `/owner`, `/dashboard`, `/admin`, `/property/*/poster`

## 2. Technical SEO Baseline

| Area | Current State | Gap / Action Needed |
|---|---|---|
| `robots.txt` (`src/app/robots.ts`) | Allows public routes & AI bots (`OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`); disallows `/admin`, `/owner`, `/dashboard`, `/api/`, `/search`, `/property/*/poster` | Healthy baseline |
| `llms.txt` (`src/app/llms.txt/route.ts`) | Dynamically lists hubs, localities, landmarks, guides | Extend to include topic clusters & newly published articles |
| XML Sitemaps (`sitemap.ts`, `sitemaps/localities.xml`, `sitemaps/properties.xml`) | Filters thin locality pages via `isIndexableLocalityPage`; includes published guides | Add dedicated `sitemaps/guides.xml` or ensure `sitemap.ts` reflects `status = 'published'` & `publishedAt <= now` |
| Structured Data (JSON-LD) | `Organization`, `WebSite`, `FAQPage`, `BreadcrumbList`, `CollectionPage`, `ItemList`, `LodgingBusiness`, `Article` | Add `BlogPosting` / conditional `FAQPage` / `Person` author on `/guides/[slug]`, and dynamic schema validation |
| `seo_redirects` Table | UI & DB table exist in Admin | **Gap:** No runtime redirect execution in `src/proxy.ts` or route fallback |
| Image Optimization & Alt | `next.config.ts` allows Unsplash/Pexels | **Gap:** No featured image + alt text + image SEO validation on articles |

## 3. Content, Keyword & Automation Gaps

1. **Minimal `articles` Schema:** Lacks editorial workflow (`draft`, `in_review`, `scheduled`, `published`, `archived`), SEO metadata (`seoTitle`, `metaDescription`, `canonicalUrl`, `focusKeyword`, `secondaryKeywords`), `clusterId`, `authorId`, `categoryId`, `tags`, `featuredImageUrl`, `featuredImageAlt`, `faqJson`, `qualityScore`, `seoScore`, `readabilityScore`, `scheduledAt`, `updatedAt`, and revision history (`article_revisions`).
2. **No Keyword Research Engine:** No DB-backed keyword repository with search intent, audience, geo relevance, content type, target URL, difficulty/volume (when verified), or daily opportunity scoring.
3. **No Topical Authority / Clusters:** No `seo_clusters` table linking pillar pages, supporting guides, and service/locality pages, and no cannibalization or orphan-page detection.
4. **No Daily Content Generation & Quality Gates:** No automated gap analysis, draft generator, originality/duplication checker, or internal linking recommender.
5. **No Landing Page SEO Overrides:** No DB-backed `seo_pages` metadata/FAQ/intro overrides for `/ahmedabad/[category]` or `/ahmedabad/[category]/[locality]`.
6. **No GSC / GA4 / PageSpeed Integration:** No API integration or Search Performance dashboard (only env vars `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, and raw `analytics_events`).
7. **No Competitor Tracking or Scheduling Engine:** No `seo_competitors`, `seo_automation_settings`, `seo_job_runs`, or `seo_audit_snapshots`.

---

## 4. Target Implementation Architecture (Phases 2–10)

1. **Database (`supabase/migrations/006_seo_growth_engine.sql` + `src/db/schema.ts`):**
   - Extend `articles` (backwards-compatible `ALTER TABLE` + `ADD COLUMN IF NOT EXISTS`)
   - Add `seo_authors`, `seo_categories`, `article_revisions`, `seo_clusters`, `seo_keywords`, `seo_pages`, `seo_competitors`, `seo_internal_links`, `seo_audit_snapshots`, `seo_search_metrics`, `seo_automation_settings`, `seo_job_runs`
   - Ensure `service_role` grants in migration for Supabase compatibility
2. **Core SEO Engine (`src/lib/seo/`):**
   - `audit-engine.ts`: Live codebase/DB SEO & technical auditor (metadata, headings, thin pages, orphan pages, cannibalization, broken links, image alt, schema checks)
   - `keyword-engine.ts`: Daily keyword opportunity discovery from Ahmedabad localities, landmarks, property inventory, user search analytics, and intent/gap scoring (never fabricating search volume)
   - `content-generator.ts`: Grounded daily content gap analyzer & structured article generator with originality/similarity check, readability score, SEO score, FAQ extraction, and internal link recommendations
   - `integrations.ts`: Real Google Search Console API, GA4 Data API, PageSpeed Insights API, and Bing Webmaster Tools clients (using env/secure settings, reporting exact connection status, never faking metrics)
   - `scheduler.ts`: Configurable automation runner with `manual_approval` (default), `scheduled_publishing`, and `controlled_automation` modes, dedup, retry, and `seo_job_runs` logging
3. **Admin SEO Growth Suite (`src/components/admin/seo/SeoGrowthSuite.tsx` + `/api/admin/seo/*`):**
   - Dedicated 12-module workspace inside the existing Admin Console: Overview, Daily Opportunities, Keyword Research, Content Calendar, Blog & Revisions, Content Clusters, SEO Audit, Internal Linking, Competitor Research, Search Performance, Automation Settings, Integration Settings.
4. **Public & Technical SEO Enhancements:**
   - Upgrade `/guides` and `/guides/[slug]` with categories, authors, tags, featured images, TOC, FAQs, `BlogPosting` + `FAQPage` + `BreadcrumbList` JSON-LD, and contextual internal links.
   - Implement `src/proxy.ts` (Next.js 16) / redirect lookup for active `seo_redirects` + clean URL handling.
   - Update `sitemap.ts` and `llms.txt` to reflect published articles, categories, and clusters.
