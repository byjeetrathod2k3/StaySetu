# StaySetu — DPDP Act 2023 Applicability & Readiness Matrix

> Note: Automated engineering controls cannot replace qualified Indian legal counsel review. Below is the verified technical mapping and remaining legal review items.

| DPDP Principle / Obligation | StaySetu Technical Implementation | Status |
| --- | --- | --- |
| Clear privacy & cookie notice | `/privacy`, `/cookie-policy`, `/copyright`, `/verification-policy`, and non-intrusive CMP banner | **PASS** (Requires legal entity details confirmation) |
| Purpose limitation & data minimization | Registration collects only name, email, password, role, optional phone/occupation; no Aadhaar/govt IDs collected | **PASS** |
| Granular, unbundled consent & easy withdrawal | CMP has unpreselected optional categories, equal `Reject Optional` / `Accept All`, footer `Cookie Settings`, and instant `Withdraw` | **PASS** |
| Right to access & data portability | `/api/user/account` JSON export + `/dashboard` Privacy Centre | **PASS** |
| Right to correction, erasure & grievance | `/dashboard` account deletion + `data_rights_requests` queue + `/admin` Governance review workflow | **PASS** |
| Security safeguards & breach accountability | `scrypt` password hashing, `HttpOnly` opaque session tokens, RBAC, CSP/HSTS headers, `audit_logs` | **PASS** |
| Data retention & cleanup | Retention schedule (`RETENTION_SCHEDULE`) + admin expired-session purge (`POST /api/admin/governance`) | **PASS** |
| Legal entity, DPO/Grievance Officer & age-gating sign-off | Placeholder contact uses `BRAND_CONFIG.contactEmail`; formal legal counsel review required prior to public launch | **REQUIRES LEGAL REVIEW** |
