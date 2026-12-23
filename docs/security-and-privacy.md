# Security Audit & DPDP Act 2023 Privacy Compliance

## 1. Security Controls Implemented
- **Password Hashing:** Node.js `crypto.scryptSync` with 16-byte random salt and `crypto.timingSafeEqual` verification.
- **Session Management:** 256-bit random tokens hashed with HMAC-SHA256 (`AUTH_SESSION_SECRET`), stored in `sessions` table, delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies.
- **Input Validation:** Every `POST`/`PATCH` API route validates payloads via **Zod** schemas before database writes.
- **SQL Injection Prevention:** Parameterized queries via **Drizzle ORM**.
- **Authorization & Anti-Escalation:** Server-side role checks (`seeker`, `owner`, `admin`). Owners cannot self-approve `verificationStatus = "verified"` — only `admin` can grant verification.
- **Contact Privacy:** Owner phone and WhatsApp numbers are only returned on public pages when `contact_consent === true`.
- **Rate Limiting:** Sliding-window rate limiter on `/api/auth/*`, `/api/properties/[id]/inquire`, and `/api/reports`.
- **Audit Logging:** `audit_logs` records registrations, logins, property creations, moderation actions, AdSense changes, and account deletions.

## 2. India DPDP Act 2023 Compliance Checklist
- [x] **Unbundled Consent:** Registration separates mandatory Privacy Policy consent from optional marketing consent (`dpdp_consent_at`, `marketing_consent`).
- [x] **Data Minimization:** Zero collection of Aadhaar numbers, PAN cards, or government IDs.
- [x] **Right to Access:** One-click JSON personal data export (`GET /api/user/account`) in User Dashboard.
- [x] **Right to Erasure:** One-click permanent account deletion (`DELETE /api/user/account`) with cascading session/favorite/profile cleanup.
- [x] **Grievance Officer:** Contact email published on `/privacy` and `/help`.
