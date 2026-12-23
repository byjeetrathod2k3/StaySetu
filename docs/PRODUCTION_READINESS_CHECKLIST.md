# Production Readiness Checklist — StaySetu

- [x] `npm run lint` passes (0 errors)
- [x] `npm run typecheck` passes (0 errors)
- [x] `npm test` passes (10/10 Vitest unit & PGlite integration tests)
- [x] `npm run build` passes (all 58 routes compiled)
- [x] `npx playwright test` passes (18/18 tests across `1280x800`, `375x812`, and `320x568`)
- [x] `npm audit --omit=dev` reports 0 vulnerabilities
- [x] HTTP security headers configured (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
- [x] Official StaySetu logo pack & `favicon.ico` integrated
- [x] Google AdSense disabled by default (`ads_global_enabled = false`)
- [ ] **Pre-launch operator action:** Set production `DATABASE_URL` & `AUTH_SESSION_SECRET`, apply `supabase/migrations/001_initial_schema.sql` and `002_enterprise_account_admin.sql`, remove/exclude `is_demo = true` listings, and submit `/sitemap.xml` to Google Search Console.
