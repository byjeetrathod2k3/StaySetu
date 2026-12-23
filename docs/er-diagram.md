# Database Architecture & Entity-Relationship Diagram

PGMitra uses a normalized PostgreSQL schema (`supabase/migrations/001_initial_schema.sql` and `src/db/schema.ts`) designed to support multi-city expansion starting with Ahmedabad, Gujarat.

## ER Diagram

```mermaid
erDiagram
    users ||--o| owner_profiles : "has"
    users ||--o{ sessions : "authenticates"
    users ||--o{ properties : "owns"
    users ||--o{ roommate_profiles : "creates"
    users ||--o{ favorites : "saves"
    users ||--o{ saved_searches : "stores"
    users ||--o{ inquiries : "sends/receives"

    cities ||--o{ localities : "contains"
    cities ||--o{ landmarks : "contains"
    localities ||--o{ landmarks : "hosts"
    localities ||--o{ properties : "located_in"

    properties ||--o{ room_types : "offers"
    properties ||--o{ property_amenities : "has"
    amenities ||--o{ property_amenities : "assigned_to"
    properties ||--o{ verification_requests : "verifies"
    properties ||--o{ inquiries : "receives"
    data_sources ||--o{ properties : "originates"
    data_sources ||--o{ data_imports : "tracks"

    articles }o--|| cities : "guides"
```

## Key Design Decisions

1. **Zero-Brokerage & Contact Privacy:** `properties.contact_consent` (and `owner_profiles.contact_consent`) explicitly gates whether phone/WhatsApp details are exposed on public pages.
2. **Demo vs. Genuine Data Separation:** `properties.is_demo` and `roommate_profiles.is_demo` allow clear UI badging (`Demo Listing`) in development while ensuring production deployments can filter or exclude demo rows cleanly.
3. **Listing Lifecycle:** `properties.status` enforces `draft`, `pending_review`, `published`, `rejected`, `expired`, `suspended`, and `archived`.
4. **Source Attribution:** `data_sources` and `data_imports` maintain license, authorization status, and import auditability.
5. **DPDP Act 2023 Alignment:** `users.dpdp_consent_at` and `users.marketing_consent` record explicit, unbundled consent; `ON DELETE CASCADE` / `SET NULL` ensures clean account erasure.
