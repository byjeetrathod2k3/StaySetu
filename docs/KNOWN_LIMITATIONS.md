# Known Limitations & External Dependencies — StaySetu

1. **Email Delivery for Account Recovery:** `/api/auth/recover` validates emails, logs recovery events to `audit_logs`, and returns an enumeration-safe response. Connect an SMTP/transactional email provider (e.g., Resend, Postmark, or Nodemailer) before production launch to send actual reset links.
2. **Demo Seed Data:** Local development auto-seeds 12 clearly badged `Demo Listing` properties and 3 `Demo Profile` roommates via `src/db/seed-data.ts`. Production deployments must not run demo seeding.
3. **OpenStreetMap Tile Usage:** Interactive maps use Leaflet with public OpenStreetMap tiles. At high production traffic, configure a dedicated OSM-compatible tile provider or self-hosted Protomaps.
4. **Legal Compliance Review:** DPDP Act 2023 workflows (unbundled consent, JSON export, account deletion, zero Aadhaar storage) are implemented technically, but final legal sign-off by counsel is recommended prior to public launch.
