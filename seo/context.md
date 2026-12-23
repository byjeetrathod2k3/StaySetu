# StaySetu SEO & GEO Context

- **Production URL:** `https://staysetu.cypraon.com`
- **Product:** StaySetu — zero-brokerage PG, hostel, co-living, private room, shared apartment, and roommate discovery platform for Ahmedabad, Gujarat (`src/config/brand.ts`, `src/app/page.tsx`).
- **Target Audience:** Students (Gujarat University, GTU Chandkheda, HL College, LD Engineering, NID, Nirma, CEPT), working professionals (SG Highway, Prahlad Nagar, Bodakdev, GIFT City commuters), and direct property owners/PG operators.
- **Primary Conversion Actions:**
  1. Property inquiry submission (`/property/[slug]`, `/api/properties/[id]/inquire`)
  2. Free property listing (`/list-property`, `/owner`)
  3. Roommate profile discovery & connection (`/roommates`)
- **Tech Stack:** Next.js 16.5.3 (App Router, SSR `force-dynamic`), Drizzle ORM + PostgreSQL (Supabase in production, PGlite in local dev), Cloudflare Workers via `@opennextjs/cloudflare` (`wrangler.jsonc`, `open-next.config.ts`).
- **Key SEO/GEO Surfaces:**
  - `src/app/sitemap.ts` + `src/app/sitemaps/properties.xml/route.ts` + `src/app/sitemaps/localities.xml/route.ts`
  - `src/app/robots.ts` (explicitly allows Googlebot + OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot)
  - `src/app/llms.txt/route.ts` (serves `/llms.txt` for AI search / agent discovery)
  - `src/app/ads.txt/route.ts` (serves `/ads.txt` from AdSense config)
