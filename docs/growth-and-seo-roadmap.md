# StaySetu — Growth, Organic SEO & Outreach Roadmap (30 / 60 / 90 Days)

## 1. Competitive Gap Analysis (Ahmedabad Market)
| Competitor | Strengths | Unmet User Needs StaySetu Solves |
| :--- | :--- | :--- |
| **NoBroker / MagicBricks / 99acres** | Large inventory, brand recall | Broker spam, lead-capture popups, outdated PG availability, no roommate compatibility |
| **Flatmates / Roomies** | Good roommate matching | Weak Ahmedabad locality/college/metro intelligence and PG-specific filters (pure veg, AC sub-meter) |
| **Stanza Living / Zolo / HelloWorld** | Polished UX, managed ops | Only list their own inventory; higher price points; no P2P flatmates |

## 2. Content & AEO/GEO Roadmap
- **Rent & Locality Guides:** Navrangpura, Satellite, Prahlad Nagar, Chandkheda, Vastrapur, Paldi, Bopal.
- **Methodology for Rent Insights:** Compute observed min/median/max only from active, non-demo listings with `n >= 5` per locality; disclose sample size and update date.
- **Downloadable Utilities:** True Monthly Cost Calculator, Locality Comparison, Flatmate Bill Splitter, and Printable Inspection Checklists (`/tools`) to earn organic student/relocation backlinks.

## 3. Google Search Console & Monitoring Setup
1. Verify domain ownership in Google Search Console via `NEXT_PUBLIC_GSC_VERIFICATION` meta tag or DNS TXT record.
2. Submit `/sitemap.xml`, `/sitemaps/properties.xml`, and `/sitemaps/localities.xml`.
3. Monitor Coverage (Indexed vs Excluded `noindex` `/search?*` URLs), Core Web Vitals (75th percentile LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1), and high-impression / low-CTR queries.

## 4. College & Community Outreach Toolkit (Non-Spam, Opt-In)
- **Property Owner Onboarding:** Share `/list-property` and printable QR posters (`/property/[slug]/poster`) with local hostel wardens and independent PG owners.
- **Campus & HR Partnerships:** Provide direct campus landing links (`/ahmedabad/pg-near/gujarat-university`, `/ahmedabad/pg-near/cept-university`, `/ahmedabad/pg-near/prahlad-nagar-corporate-hub`) for student orientation groups and HR relocation packets.

## 5. 30 / 60 / 90-Day Execution Plan
- **Days 1–30:** Onboard first verified Ahmedabad owners in Navrangpura, Satellite, and Chandkheda; remove all `is_demo` listings from production; verify GSC indexing.
- **Days 31–60:** Expand Gujarati & Hindi translated guides; publish observed Ahmedabad PG Rent Index (with sample sizes & dates); partner with 5+ student clubs.
- **Days 61–90:** Review GSC CTR & zero-match search queries; launch Gandhinagar (GIFT City / DAIICT / PDEU) expansion using existing multi-city schema; evaluate AdSense readiness only after sustained organic traffic.
