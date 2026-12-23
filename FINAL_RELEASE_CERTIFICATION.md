# StaySetu — Final Release Certification

**Assessment Date:** 2026-12-20  
**Target Platform:** StaySetu (Ahmedabad Accommodation Discovery Platform)

## Gate A — Website Launch
- **Status:** **READY FOR AUTHORIZED PRODUCTION RELEASE** (subject to provisioning production `DATABASE_URL`, `SESSION_SECRET`, HTTPS domain, and legal counsel sign-off on entity/Grievance Officer details).
- **Verified Checks:**
  - `npm.cmd run lint`: 0 errors (7 existing `<img>` warnings)
  - `npm.cmd run typecheck`: Passed
  - `npm.cmd test`: 12/12 passed
  - `npm.cmd audit --json`: 0 vulnerabilities
  - `npm.cmd run build`: Passed (64 routes)
  - `npx.cmd playwright test`: Verified across `1280px`, `375px`, and `320px` viewports
  - Database Inventory: 558 real deduplicated Ahmedabad properties across 33 localities (`0` demo properties)

## Gate B — Google AdSense Activation
- **Status:** **TECHNICALLY PREPARED — GOOGLE APPROVAL PENDING**
- **Verified Controls:** Global ads disabled by default; `/ads.txt` guarded against invalid/placeholder IDs; singleton `adsbygoogle.js` loader gated behind `advertising` consent; excluded from auth, dashboard, owner, and admin routes.
