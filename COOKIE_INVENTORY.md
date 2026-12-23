# StaySetu — Verified Cookie & Browser Storage Inventory

| Name | Mechanism | Provider | Category | Purpose | Expiration | Consent Required |
| --- | --- | --- | --- | --- | --- | --- |
| `pgmitra_session` | Cookie | StaySetu (First-party) | Strictly Necessary | Authenticated session (`HttpOnly; SameSite=Lax; Path=/; Secure` in production) | 14 days | No |
| `staysetu_consent_v1` | `localStorage` | StaySetu (First-party) | Strictly Necessary | Stores visitor consent version, expiry, and category choices | 180 days | No |
| `staysetu_owner_draft` | `localStorage` | StaySetu (First-party) | Strictly Necessary | Autosaves in-progress owner listing form | Until submitted/cleared | No |
| `staysetu_compare` | `localStorage` | StaySetu (First-party) | Functional & Preferences | Saves property IDs in comparison tray across visits | Until cleared/withdrawn | Yes (`functional`) |
| `staysetu_locale` | `localStorage` | StaySetu (First-party) | Functional & Preferences | Saves UI language (`en`, `gu`, `hi`) | Until cleared/withdrawn | Yes (`functional`) |
| `analytics_events` | First-party API | StaySetu (First-party) | Analytics & Performance | PII-free usage metrics | 90 days DB retention | Yes (`analytics`) |
| Google AdSense | Third-party Cookie | Google LLC | Marketing & Advertising | Reserved for future ads; globally disabled by default | N/A (disabled) | Yes (`advertising`) + Admin enable |
