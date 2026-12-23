# Reference Research Report — Accommodation Discovery & Roommate Marketplace

**Project:** PGMitra (Configurable Brand) — Free & Open-Source Accommodation Discovery Platform (Ahmedabad Initial Launch)  
**Date:** 2026-12-20  
**Scope:** 36+ platforms, open-source repositories, UI/UX patterns, location datasets, regulatory compliance, and monetization standards.

---

## 1. Executive Summary

To design an original, high-trust, zero-brokerage accommodation discovery platform tailored for Ahmedabad, Gujarat, we analyzed 18+ commercial accommodation/roommate marketplaces, 10+ Indian PG/co-living operators, 6+ open-source marketplace/UI references, and official Ahmedabad transit/regulatory sources.

Key industry insight:
- **Global roommate platforms** (Flatmates.com.au, SpareRoom, Roomies) excel at **human compatibility, Room Wanted profiles, and privacy-preserving messaging**.
- **Indian portals** (NoBroker, MagicBricks, 99acres, Housing.com) excel at **per-bed pricing clarity, gender/food/sharing filters, and landmark/college proximity**, but suffer from **ad clutter, broker spam, and aggressive lead-capture popups**.
- **Managed co-living brands** (Stanza Living, Zolo, HelloWorld) excel at **visual polish and amenity transparency**, but only list their own inventory.

**PGMitra Opportunity:** Combine the clean, trustworthy roommate-first UX of Flatmates/SpareRoom with the localized Indian PG/Hostel filter precision (Veg/Non-Veg food, Boys/Girls/Unisex, AC/Non-AC, Sharing capacity, College/Metro proximity) — with **100% free listings, zero brokerage, explicit owner contact consent, and strict demo-vs-verified separation**.

---

## 2. Commercial Marketplace & Product References (32 Platforms)

### A. Global Roommate & Share-House Platforms
1. **Flatmates.com.au** (`https://flatmates.com.au/`) — Dual-sided marketplace (Rooms + Roommates/Room Wanted), lifestyle tags, response-rate indicators, mobile-first card carousel, privacy-first in-app messaging.
2. **Roomies.com** (`https://www.roomies.com/`) — Clean flatmate cards, transparent budget/move-in badges, quick-filter chips, strong empty-state prompts.
3. **Roomies.co.in** (`https://www.roomies.co.in/`) — India-focused roommate discovery, city/locality filter pills, budget-per-month formatting in INR.
4. **SpareRoom.co.uk** (`https://www.spareroom.co.uk/`) — "Rooms" vs "Roommates" toggle, "Team Up" feature for seekers finding a flat together, rigorous moderation queue.
5. **Roomgo.net** (`https://www.roomgo.net/`) — Rapid onboarding flow, minimal card density, multi-city URL taxonomy.
6. **Diggz** (`https://www.diggz.co/`) — Algorithmic compatibility percentage, lifestyle habit sliders (cleanliness, sleep schedule, guests).
7. **Badi** (`https://badi.com/`) — Map-split desktop UX, card hover-to-pin highlight sync, clean typography.

### B. Indian Real Estate & PG Portals
8. **NoBroker.in** (`https://www.nobroker.in/`) — "Direct Owner / Zero Brokerage" positioning, PG/Hostel dedicated tab, locality autocomplete with property counts.
9. **Housing.com** (`https://housing.com/`) — Modern card hierarchy, map-driven discovery, clean bottom-sheet filters on mobile.
10. **MagicBricks.com** (`https://www.magicbricks.com/`) — Granular PG filters (Single/Double/Triple sharing, Food Included, Boys/Girls/Co-ed, Power Backup, Laundry).
11. **99acres.com** (`https://www.99acres.com/`) — Locality insights, price-per-bed ranges, sticky contact bar on mobile detail pages.
12. **FlatMate.in** (`https://www.flatmate.in/`) — Indian flatmate & shared-room discovery, occupation/company/college tags.
13. **NestAway** (`https://www.nestaway.com/`) — Furnishing & deposit transparency, room-type breakdown tables.
14. **Sulekha PG** (`https://www.sulekha.com/`) — SEO-focused city/locality landing pages (`/pg-hostels-in-ahmedabad`).

### C. Managed Co-Living & Student Housing (India & Global)
15. **Stanza Living** (`https://www.stanzaliving.com/`) — High-trust visual design, clear meal/amenity icons, student-centric campus proximity.
16. **Zolostays** (`https://www.zolostays.com/`) — Zero-brokerage messaging, lock-in/notice period clarity, clean room-sharing selector.
17. **HelloWorld** (`https://www.helloworld.co.in/`) — Plug-and-play co-living cards, minimal border styling.
18. **Coliving.com** (`https://coliving.com/`) — Verified badge standards, community/WFH amenities (coworking, high-speed Wi-Fi), flexible stay durations.
19. **YourSpace** (`https://www.yourspace.in/`) — Parent/student safety reassurance, CCTV/security guard highlights, curfew transparency.
20. **Settl.** (`https://www.thesettl.com/`) — Working-professional positioning, SG Highway/IT hub focus.
21. **University Living** (`https://www.universityliving.com/`) — Campus-anchored search ("PG near Gujarat University"), distance/transit time indicators.
22. **Amberstudent** (`https://amberstudent.com/`) — Side-by-side property comparison, transparent utility breakdown ("Electricity included vs extra").
23. **Student.com** (`https://www.student.com/`) — Structured FAQ & student accommodation guides driving organic SEO traffic.
24. **Uniplaces** (`https://www.uniplaces.com/`) — Verified landlord/property workflow, clear house-rules iconography.
25. **Airbnb** (`https://www.airbnb.com/`) — Gold standard for horizontal category pills, photo gallery grids, sticky booking/inquiry card, map-list toggle on mobile.

### D. Design, SEO & Reference Marketplaces
26. **Zillow** (`https://www.zillow.com/`) — URL-persisted search state, save-search alerts, split-screen map/list layout.
27. **Rightmove** (`https://www.rightmove.co.uk/`) — Breadcrumb hierarchy, clean locality directory, similar-properties rail.
28. **Idealista** (`https://www.idealista.com/`) — Fast static/ISR SEO city/neighborhood pages, compact density.
29. **Spotahome** (`https://www.spotahome.com/`) — Honest landlord rules & neighbourhood guides.
30. **Gumtree** (`https://www.gumtree.com/`) — Simple "Report this ad" and safety guidelines banner.
31. **Justdial** (`https://www.justdial.com/`) — Local landmark & PIN-code search patterns in India.
32. **Google Maps** (`https://maps.google.com/`) — Accessible map pins, transit station clustering.

---

## 3. Open-Source & Technical References (8+ Repositories & Standards)

33. **PropPulse (`saidMounaim/prop-pulse`)** — Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui + PostgreSQL pattern for property search, filters, and owner listing management.
34. **RentNest (`ashikurahman1/RentNest-Frontend`)** — Role-based rental marketplace architecture (Tenant, Landlord, Admin).
35. **shadcn/ui (`shadcn-ui/ui`)** — Accessible Radix UI + Tailwind component primitives (MIT License).
36. **Leaflet & React-Leaflet (`PaulLeCam/react-leaflet`)** — Free, open-source interactive maps using OpenStreetMap tiles (BSD-2-Clause / MIT).
37. **OpenStreetMap & Overpass API** — Openly licensed (ODbL) geographic coordinates for Ahmedabad localities, metro stations, and colleges.
38. **Gujarat Metro Rail Corporation (GMRC)** (`https://www.gujaratmetrorail.com/`) — Official Blue Line (Thaltej Gam – Vastral Gam) & Red Line (APMC – Motera Stadium) station list.
39. **PGlite (`electric-sql/pglite`)** — Full PostgreSQL compiled to WASM (Apache-2.0), enabling real PostgreSQL migrations and queries locally without Docker.
40. **Drizzle ORM (`drizzle-team/drizzle-orm`)** — Type-safe SQL schema & query builder for PostgreSQL (Apache-2.0).

---

## 4. Synthesized UX & Architecture Patterns for PGMitra

| Area | Discovered Best Practice | PGMitra Implementation |
| :--- | :--- | :--- |
| **Homepage** | Intent-first search bar + quick category pills + popular localities | Search by Locality/College/Metro/PIN + PG/Hostel/Co-living/Room/Roommate tabs + Ahmedabad neighborhood cards |
| **Property Card** | Scannable density: photo, ₹/month per bed, sharing type, gender badge, 3–4 key amenity pills, save heart | Clean white card with `Demo` vs `Verified` badge, per-bed rent, deposit, food/AC/Wi-Fi pills, Compare & Save toggles |
| **Search & Map** | URL-persisted filters, desktop split-view (list + map), mobile bottom-sheet filters + map/list toggle | Full URL query-param sync, responsive filter drawer, Leaflet + OpenStreetMap interactive pins |
| **Roommates** | Transparent compatibility score with breakdown + Room Wanted vs Room Available | Rule-based 0–100% compatibility engine explaining exact match factors (budget, locality, food, sleep, cleanliness, WFH) |
| **Trust & Safety** | Explicit owner contact consent, no invented stats, report-abuse button | `contact_consent` flag controls Call/WhatsApp visibility; zero fabricated counts; honest `Demo Listing` labeling |
| **SEO** | Clean semantic URLs, non-thin locality/college pages, JSON-LD, segmented sitemaps | `/ahmedabad/pg`, `/ahmedabad/pg/[locality]`, `/ahmedabad/girls-pg/[locality]`, `/ahmedabad/pg-near/[landmark]`, `sitemap.xml` |
| **AdSense** | Disabled by default, fixed `min-height` containers (CLS ≤ 0.1), away from CTA buttons | Configurable `AdSlot` component + `/ads.txt` route + admin toggle (OFF by default) |
| **DPDP Act 2023** | Unbundled consent, easy account deletion, data export, no Aadhaar collection | Privacy center in user dashboard, consent log, one-click data export & account deletion, zero sensitive ID storage |
