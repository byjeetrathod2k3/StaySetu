# StaySetu Master SEO, GEO & Production Readiness Report

- **Target Production URL:** `https://staysetu.cypraon.com`
- **Brand:** StaySetu (`src/config/brand.ts`)
- **Architecture:** Next.js 16.5.3 (App Router, SSR), Drizzle ORM + PostgreSQL (Supabase in production, PGlite in local dev), Cloudflare Workers via `@opennextjs/cloudflare` (`wrangler.jsonc`, `open-next.config.ts`).
- **Scope:** Source-code, build, unit tests, and Playwright E2E/SEO verification on local production build. Live Google Search Console, CrUX field CWV, and external backlink metrics are **not yet available** until deployed to `https://staysetu.cypraon.com`.

## 1. Scorecard (Evidence-Based)

| Audit Category | Status | Evidence |
|---|---|---|
| Public URL discovery & inventory | Passed | `seo/SEO_URL_INVENTORY.csv` (41 route patterns) |
| Crawl accessibility (`robots.txt`, `llms.txt`) | Passed | `src/app/robots.ts`, `src/app/llms.txt/route.ts` |
| XML Sitemaps & thin-page filtering | Passed | `src/app/sitemap.ts`, `src/app/sitemaps/localities.xml/route.ts`, `src/app/sitemaps/properties.xml/route.ts` |
| Indexability (`index` vs `noindex`) | Passed | Verified in `tests/e2e/seo.spec.ts` |
| Metadata & Canonicals | Passed | Unique titles, descriptions, self-referencing canonicals on all indexable routes |
| Structured Data (JSON-LD) | Passed | `Organization`, `WebSite`, `FAQPage`, `BreadcrumbList`, `CollectionPage`, `ItemList`, `LodgingBusiness`, `Article` |
| GEO / AI Search Readiness | Passed | `/llms.txt`, explicit `OAI-SearchBot`/`ChatGPT-User`/`ClaudeBot`/`PerplexityBot` allow rules, SSR content |
| Security & CSP | Passed | `next.config.ts` security headers + CSP updated for GA4/Ads/AdSense/Cloudflare |
| Cloudflare + Supabase Production Wiring | Passed | `wrangler.jsonc`, `open-next.config.ts`, `src/db/index.ts` (`prepare: false`, dynamic PGlite) |
| Live Search Console & Field CWV | Blocked (External) | Requires deployment to `https://staysetu.cypraon.com` + GSC verification |

## 2. Key Fixes Implemented
1. **GEO & Crawler Governance:** Added `src/app/llms.txt/route.ts`; updated `src/app/robots.ts` for AI search bots and `/property/*/poster` exclusion.
2. **Programmatic SEO & Thin-Page Protection:** Added `isIndexableLocalityPage` filtering to `src/app/sitemaps/localities.xml/route.ts` and `noindex, follow` fallback to `src/app/ahmedabad/[category]/[locality]/page.tsx`.
3. **Structured Data Coverage:** Added `CollectionPage` + `ItemList` + `BreadcrumbList` JSON-LD to `/ahmedabad/[category]` and `/ahmedabad/[category]/[locality]`; added `Article` JSON-LD to `/guides/[slug]`; added `BreadcrumbList` + `url`/`image` to `/property/[slug]`.
4. **Metadata & Canonical Hygiene:** Added `alternates.canonical` across all indexable static and dynamic pages; fixed duplicate `| StaySetu` title suffixes on `/cookie-policy`, `/copyright`, `/verification-policy`; added `noindex` to `/compare`, `/recover`, `/saved`, and `/property/[slug]/poster`.
5. **Cloudflare + Supabase:** Configured `wrangler.jsonc` with `staysetu.cypraon.com` custom domain route, `nodejs_compat`, observability, and `src/db/index.ts` pooler support.
