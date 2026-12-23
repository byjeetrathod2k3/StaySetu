# StaySetu — Governance Master Audit & Remediation Register

**Audit Date:** 2026-12-20  
**Policy Version:** `2026-12-20.1`  
**Scope:** Full-stack audit of cookies, browser storage, consent enforcement, legal pages, DPDP readiness, copyright/provenance, third-party vendors, and admin governance.

## Governance Decisions (ADD / MODIFY / REMOVE / RESTRICT / RETAIN)

| ID | Decision | Module / File | Reason | Implemented Action & Verification |
| --- | --- | --- | --- | --- |
| `GOV-01` | **ADD** | `src/lib/consent.ts`, `src/components/providers/ConsentProvider.tsx`, `src/app/api/consent/route.ts`, `supabase/migrations/003_governance.sql` | No Consent Management Platform or versioned consent audit trail existed. | Implemented 4-category CMP (`strictly_necessary`, `functional`, `analytics`, `advertising`) with 180-day expiration, policy versioning, equal-weight `Reject Optional` / `Accept All`, `Customize`, `Withdraw`, and DB audit (`consent_records`). Verified via Vitest & Playwright E2E. |
| `GOV-02` | **RESTRICT** | `src/components/providers/CompareProvider.tsx`, `src/components/providers/LanguageProvider.tsx`, `src/components/ads/AdSlot.tsx` | Optional `localStorage` (`staysetu_compare`, `staysetu_locale`) and ad slots were not gated behind visitor consent. | Gated optional persistence behind `consent.categories.functional`, cleaned up legacy `pgmitra_compare`, and gated `AdSlot` behind `consent.categories.advertising` + admin `globalEnabled`. |
| `GOV-03` | **ADD** | `src/app/cookie-policy/page.tsx`, `src/app/copyright/page.tsx`, `src/app/verification-policy/page.tsx`, `src/components/layout/SiteFooter.tsx` | Missing dedicated Cookie Policy, Copyright/Takedown Policy, Verification Policy, and persistent footer `Cookie Settings` control. | Created all three legal pages and added footer links + `<CookieSettingsButton />`. Verified `200 OK` across all routes in Playwright. |
| `GOV-04` | **ADD** | `src/app/api/user/data-rights/route.ts`, `src/components/dashboard/PrivacyCentreCard.tsx`, `src/app/api/admin/governance/route.ts`, `src/components/admin/AdminGovernancePanel.tsx` | Users lacked a formal DPDP data rights / grievance queue and admins lacked a centralized Governance Centre. | Added `data_rights_requests` & `policy_acceptances` tables, user Privacy Centre in `/dashboard`, and Governance & Privacy tab in `/admin` with audit logging and expired-session purge. |
| `GOV-05` | **MODIFY** | `src/components/layout/SiteFooter.tsx` | Legacy footer copy referenced demo badges after demo units were removed. | Updated footer copy to reflect MIT license and directory listings awaiting owner verification. |
| `GOV-06` | **RETAIN** | `src/lib/auth.ts`, `src/app/api/auth/register/route.ts` | Session cookie (`pgmitra_session`) is `HttpOnly`, `SameSite=Lax`, `Secure` in production, and registration separates `dpdpConsentAt` from `marketingConsent`. | Retained with added `policy_acceptances` version logging on registration. |

## Remaining Items Requiring Legal / Business Sign-Off
- **REQUIRES LEGAL REVIEW:** Confirm final legal entity name, registered office address, and designated Data Protection / Grievance Officer contact details before public launch.
- **BLOCKED (Manual Infra):** Google AdSense remains disabled globally (`adsEnabled = false`); if activated post-launch, verify Google CMP requirements for applicable regions.
