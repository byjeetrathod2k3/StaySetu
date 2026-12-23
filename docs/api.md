# API Documentation — PGMitra

All mutating endpoints validate payloads with **Zod**, enforce server-side session & role authorization (`seeker`, `owner`, `admin`), and apply sliding-window rate limiting on sensitive routes.

## Authentication
- `POST /api/auth/register` — Create seeker or owner account (requires `dpdpConsent: true`). Sets HTTP-only `pgmitra_session` cookie.
- `POST /api/auth/login` — Authenticate with email + password (`scrypt` + timing-safe comparison).
- `POST /api/auth/logout` — Revoke session token and clear cookie.
- `GET /api/auth/me` — Return current authenticated user or `null`.
- `POST /api/auth/recover` — Queue account recovery (enumeration-safe generic response).

## Public Discovery & Search
- `GET /api/health` — Database connectivity & service health check.
- `GET /api/locations/autocomplete?q=` — Autocomplete across Ahmedabad localities, aliases, PIN codes, colleges, metro stations, and IT parks.
- `GET /api/properties` — Paginated, filtered property search (`q`, `locality`, `landmark`, `type`, `gender`, `minRent`, `maxRent`, `food`, `amenities`, `sharing`, `verifiedOnly`, `ownerOnly`, `sort`, `page`, `limit`).
- `POST /api/properties/[id]/inquire` — Submit visit request or inquiry to property owner.
- `GET /api/roommates` — List visible published roommate profiles.
- `POST /api/reports` — Report incorrect listing details or abuse.
- `POST /api/analytics` — Privacy-safe aggregate event logging (no PII).

## Authenticated User (`/api/user/*`)
- `GET /api/user/favorites` / `POST /api/user/favorites` — List or toggle saved properties.
- `GET /api/user/saved-searches` / `POST` / `DELETE` — Manage saved searches.
- `GET /api/user/account` — Export personal data as JSON (DPDP Act 2023).
- `DELETE /api/user/account` — Permanently delete account and cascade/unlink data.
- `POST /api/roommates` — Create or update user's roommate profile.

## Owner Portal (`/api/owner/*`, requires `owner` or `admin`)
- `GET /api/owner/properties` — List owner's properties.
- `POST /api/owner/properties` — Create new property (duplicate title+locality check, forced `verificationStatus: "unverified"`).
- `PATCH /api/owner/properties` — Update rent, available beds, or status (`draft`, `pending_review`, `archived`).
- `GET /api/owner/inquiries` / `PATCH` — View and reply to seeker inquiries.
- `POST /api/owner/verification` — Request admin verification review.

## Administration (`/api/admin/*`, requires `admin`)
- `GET /api/admin/moderation` — Fetch properties, reports, verification requests, AdSense config, and audit logs.
- `PATCH /api/admin/moderation` — Moderate/verify properties, resolve reports, toggle global AdSense or individual ad slots.
- `POST /api/admin/imports` — Authorized CSV bulk import with `data_sources` attribution & duplicate skipping.
