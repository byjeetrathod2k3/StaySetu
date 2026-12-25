# StaySetu SEO & GEO Backlog

## Completed in Initial Production Pass (2026-12-23)
- [x] Added `/llms.txt` route (`src/app/llms.txt/route.ts`) for AI search & agent discovery.
- [x] Updated `src/app/robots.ts` to allow AI search crawlers (`OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`) and disallow `/property/*/poster` + `/search`.
- [x] Applied `isIndexableLocalityPage` filter to `src/app/sitemaps/localities.xml/route.ts` to match `src/app/sitemap.ts`.
- [x] Added `alternates.canonical` and `metadata` to homepage (`src/app/page.tsx`), `/list-property`, and all 13 static/guide/directory pages.
- [x] Fixed duplicate `| StaySetu` title suffixes on `/cookie-policy`, `/copyright`, and `/verification-policy`.
- [x] Added `robots: { index: false, follow: false }` to `/compare`, `/recover`, `/saved`, and `/property/[slug]/poster`.
- [x] Added `Article` JSON-LD + `openGraph.publishedTime` to `/guides/[slug]` and `BreadcrumbList` JSON-LD + `url`/`image` to `/property/[slug]`.
- [x] Updated CSP in `next.config.ts` to permit Google Analytics, Google Ads, AdSense, and Cloudflare Insights.
- [x] Wired Cloudflare Workers (`wrangler.jsonc`, `open-next.config.ts`) and Supabase Postgres pooler (`src/db/index.ts`).

## Next / Post-Launch Actions
- [x] Configured `https://staysetu.cypraon.com` custom domain route and `NEXT_PUBLIC_SITE_URL` in `wrangler.jsonc`.
- [ ] Add `DATABASE_URL` and `AUTH_SESSION_SECRET` secrets in Cloudflare Workers and run `npm run deploy:cf` (or connect Git auto-deploy).
- [ ] Submit `https://staysetu.cypraon.com/sitemap.xml`, `https://staysetu.cypraon.com/sitemaps/properties.xml`, and `https://staysetu.cypraon.com/sitemaps/localities.xml` in Google Search Console.
- [ ] Add `NEXT_PUBLIC_GA_MEASUREMENT_ID` and verify Google Ads conversion events on `/property/[slug]` inquiries and `/list-property` submissions.
- [ ] Publish 4–6 additional locality/university deep-dive guides under `/guides` (e.g., GTU Chandkheda, SG Highway, Navrangpura, GIFT City commute).
- [x] Added `CollectionPage` + `ItemList` + `BreadcrumbList` JSON-LD to `/ahmedabad/[category]`, `/ahmedabad/[category]/[locality]`, and `/ahmedabad/pg-near/[landmark]`.
- [x] Fixed `/guides/[slug]` Markdown rendering, added `BreadcrumbList` JSON-LD, expanded `art_1`–`art_3` (full 12-point deposit checklist), and added 4 new Ahmedabad guides (`art_4`–`art_7`).
- [x] Added `noindex, follow` for filtered `/map?...` URLs and conditionalized homepage Demo badge.
