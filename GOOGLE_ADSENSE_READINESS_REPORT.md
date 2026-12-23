# StaySetu — Google AdSense Readiness Report & Setup Guide

## Current Status
**Classification:** **TECHNICALLY PREPARED — GOOGLE APPROVAL PENDING**

- Global advertisements are **disabled by default** (`ads_global_enabled = "false"`).
- `/ads.txt` returns `# StaySetu ads.txt — AdSense publisher ID not yet configured.` until an administrator enters a valid `ca-pub-XXXXXXXXXXXXXXXX` Publisher ID.
- [AdSlot.tsx](file:///d:/StaySetu/src/components/ads/AdSlot.tsx) enforces four simultaneous gates before loading `adsbygoogle.js`:
  1. `globalEnabled === true`
  2. `slotEnabled === true`
  3. Valid `ca-pub-\d{16}` Publisher ID
  4. Visitor `consent.categories.advertising === true`
- Ads are excluded from `/admin`, `/owner`, `/dashboard`, `/login`, `/register`, `/recover`, and cookie preference dialogs, and are visually separated from Contact/Call/WhatsApp actions.

## Manual Launch & Activation Steps (For Site Owner)
1. Deploy StaySetu to your verified production HTTPS domain and set `NEXT_PUBLIC_SITE_URL` and `DATABASE_URL`.
2. Confirm legal pages (`/privacy`, `/cookie-policy`, `/copyright`, `/terms`, `/verification-policy`) with your registered business & Grievance Officer details.
3. Sign in to your authorized Google AdSense account and add your production domain.
4. Copy your `ca-pub-XXXXXXXXXXXXXXXX` Publisher ID into **Admin Console → Advertisements** (keeping the global toggle OFF during review, or configure Google's verification meta/ads.txt record).
5. Verify `/ads.txt` serves `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`.
6. Submit the site for Google AdSense review and wait for approval.
7. If serving visitors in regions requiring a Google-certified CMP (e.g., EEA/UK), configure an approved Google CMP before enabling live ads.
8. Once approved, create ad units, enter unit IDs in **Admin Console → Advertisements**, and enable placements conservatively.
