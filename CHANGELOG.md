# Changelog

## 2026-12-20 — Pre-Production Release Candidate
- Imported 558 deduplicated, noise-filtered Ahmedabad accommodations from uploaded directory spreadsheets across 33 localities (`src/db/import-leads.ts`).
- Removed all demo properties and demo roommate profiles from the live database and gated demo seeding in `src/db/seed-data.ts` to test environments.
- Replaced continuous search pagination with responsive windowed `<Pagination />` (`src/components/ui/pagination.tsx`) and StaySetu brand styling.
- Updated `formatINR` and `PropertyCard` to display `"Rent on request"` and `"Deposit: On request"` when pricing is undisclosed, and updated `maxRent` filtering to exclude undisclosed `0`-rent listings.
- Added `Content-Security-Policy` and `Strict-Transport-Security` headers in `next.config.ts`, escaped JSON-LD `<script>` tags, and fixed `sitemaps/properties.xml` to include all published non-demo listings.
