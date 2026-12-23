# Production Launch Checklist

- [ ] Set `DATABASE_URL` to production PostgreSQL and apply `supabase/migrations/001_initial_schema.sql`.
- [ ] Set strong 32+ char `AUTH_SESSION_SECRET` and production `NEXT_PUBLIC_SITE_URL`.
- [ ] Remove or exclude all `is_demo = true` listings before public launch.
- [ ] Create real `admin` account and disable/remove dev seed accounts (`@pgmitra.local`).
- [ ] Verify `robots.txt` and `sitemap.xml` return production domain URLs.
- [ ] Submit `sitemap.xml` to Google Search Console.
- [ ] Keep `ads_global_enabled = false` until Google AdSense site review & approval is granted.
- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`.
