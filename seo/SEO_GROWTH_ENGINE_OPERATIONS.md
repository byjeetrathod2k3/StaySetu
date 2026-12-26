# StaySetu Dynamic SEO Growth Engine — Operational Handover

## 1. System Overview
The StaySetu SEO Growth Engine is integrated directly into the Next.js 16 + Drizzle ORM + PostgreSQL/Supabase/PGlite architecture and managed via `/admin` → **Content & SEO**.

### Key Modules
- **Database Schema (`supabase/migrations/006_seo_growth_engine.sql`, `src/db/schema.ts`):**
  - Extended `articles` with editorial workflow (`draft`, `in_review`, `scheduled`, `published`, `archived`), `seo_title`, `meta_description`, `canonical_url`, `focus_keyword`, `secondary_keywords`, `cluster_id`, `author_id`, `category_id`, `featured_image_url`, `featured_image_alt`, `schema_type`, `faq_json`, `internal_links_json`, `seo_score`, `readability_score`, `originality_score`, `word_count`, `scheduled_at`, `updated_at`.
  - Added `seo_authors`, `seo_categories`, `seo_clusters`, `article_revisions`, `seo_keywords`, `seo_pages`, `seo_competitors`, `seo_internal_links`, `seo_audit_snapshots`, `seo_search_metrics`, `seo_automation_settings`, `seo_job_runs`.
- **Core Engines (`src/lib/seo/`):**
  - `bootstrap.ts`: Idempotent seeding of default authors, categories, 5 Ahmedabad topic clusters, landing page SEO records, and `manual_approval` automation defaults.
  - `quality.ts`: Evaluates SEO score (0–100), readability score, word count, heading hierarchy, internal link count, and shingle-based originality score against existing articles.
  - `audit-engine.ts`: Audits live DB & route inventory for thin pages, missing metadata, missing image alt text, keyword cannibalization, orphan guides, and inactive redirects; stores snapshots in `seo_audit_snapshots`.
  - `keyword-engine.ts`: Discovers high-intent commercial, informational, comparison, landmark, and locality keywords from StaySetu's Ahmedabad data and on-site search logs (never fabricates search volumes or difficulty).
  - `content-generator.ts`: Selects uncovered keyword opportunities, drafts locally grounded guides with H2/H3 structure, FAQs, contextual internal links, and image alt attributes, creates revision v1, and recommends internal links.
  - `integrations.ts`: Honest status & live API connectors for Google Search Console, GA4, Google PageSpeed Insights, and Bing Webmaster Tools.
  - `scheduler.ts`: Executes `daily_pipeline`, `keyword_discovery`, `content_generation`, `scheduled_publish`, and `technical_audit` with same-day cron deduplication and execution logging.
- **Public Technical SEO:**
  - `src/app/guides/[slug]/page.tsx`: Renders `seoTitle`, `metaDescription`, `canonicalUrl`, inline Markdown internal links, featured image + `alt`, `BlogPosting`/`Article` + conditional `FAQPage` + `BreadcrumbList` JSON-LD, and Related Guides.
  - `src/proxy.ts`: Executes active 301/302 rules from `seo_redirects` with a 60s cache.

---

## 2. Production Configuration Checklist

### Required for Automated Daily Cron
Set `CRON_SECRET` in your environment / Cloudflare Workers secrets, then schedule a daily `POST` request:
```bash
curl -X POST https://staysetu.cypraon.com/api/cron/seo-daily \
  -H "Authorization: Bearer $CRON_SECRET"
```

### Optional External Search & Analytics APIs
Add these environment variables when ready to connect live external metrics:
- **Google Search Console API:** `GSC_SITE_URL`, `GSC_ACCESS_TOKEN` (or `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`)
- **Google Analytics 4:** `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `GA4_PROPERTY_ID`, `GA4_ACCESS_TOKEN`
- **Google PageSpeed Insights:** `GOOGLE_PAGESPEED_API_KEY` (optional; public quota works without key)
- **Bing Webmaster Tools:** `BING_WEBMASTER_API_KEY`

### Publishing Policy Safety
- Default mode is **`manual_approval`** (all generated articles are saved as `draft` for editorial review).
- Switch to `scheduled_publishing` or `controlled_automation` in **Admin → Content & SEO → Automation & APIs** only after reviewing initial drafts and confirming quality thresholds.
