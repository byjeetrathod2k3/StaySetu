export const CONSENT_POLICY_VERSION = "2026-12-20.1";
export const CONSENT_STORAGE_KEY = "staysetu_consent_v1";
export const CONSENT_TTL_DAYS = 180;

export type ConsentCategory =
  | "strictly_necessary"
  | "functional"
  | "analytics"
  | "advertising";

export interface ConsentPreferences {
  version: string;
  updatedAt: string;
  expiresAt: string;
  token: string;
  categories: {
    strictly_necessary: true;
    functional: boolean;
    analytics: boolean;
    advertising: boolean;
  };
}

export const DEFAULT_CONSENT_CATEGORIES = {
  strictly_necessary: true as const,
  functional: false,
  analytics: false,
  advertising: false,
};

export function createConsentPreferences(
  input: {
    functional: boolean;
    analytics: boolean;
    advertising: boolean;
    token?: string;
  },
  now = new Date()
): ConsentPreferences {
  const expiresAt = new Date(
    now.getTime() + CONSENT_TTL_DAYS * 24 * 60 * 60 * 1000
  );
  const randomToken =
    input.token ||
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `st_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`);

  return {
    version: CONSENT_POLICY_VERSION,
    updatedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    token: randomToken,
    categories: {
      strictly_necessary: true,
      functional: Boolean(input.functional),
      analytics: Boolean(input.analytics),
      advertising: Boolean(input.advertising),
    },
  };
}

export function isConsentValid(
  prefs: ConsentPreferences | null | undefined,
  now = new Date()
): prefs is ConsentPreferences {
  if (!prefs) return false;
  if (prefs.version !== CONSENT_POLICY_VERSION) return false;
  if (!prefs.expiresAt) return false;
  const exp = new Date(prefs.expiresAt).getTime();
  if (Number.isNaN(exp) || exp <= now.getTime()) return false;
  return Boolean(prefs.categories?.strictly_necessary);
}

export function parseConsentJson(
  raw: string | null | undefined,
  now = new Date()
): ConsentPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ConsentPreferences;
    return isConsentValid(parsed, now) ? parsed : null;
  } catch {
    return null;
  }
}

export function cleanupWithdrawnStorage(prefs: ConsentPreferences): void {
  if (typeof window === "undefined") return;
  try {
    if (!prefs.categories.functional) {
      localStorage.removeItem("staysetu_compare");
      localStorage.removeItem("pgmitra_compare");
      localStorage.removeItem("staysetu_locale");
    }
    if (!prefs.categories.analytics) {
      // Remove any GA/analytics cookies if previously set
      const cookies = document.cookie.split(";");
      for (const c of cookies) {
        const name = c.split("=")[0]?.trim();
        if (name && (name.startsWith("_ga") || name.startsWith("_gid") || name.startsWith("_cl"))) {
          document.cookie = `${name}=; Max-Age=0; path=/`;
        }
      }
    }
  } catch {
    // ignore browser storage restrictions
  }
}

export interface CookieStorageItem {
  name: string;
  mechanism: "Cookie" | "localStorage" | "First-party API";
  provider: string;
  category: ConsentCategory;
  purpose: string;
  expiration: string;
  attributes: string;
  consentRequired: boolean;
}

export const COOKIE_AND_STORAGE_INVENTORY: CookieStorageItem[] = [
  {
    name: "staysetu_session",
    mechanism: "Cookie",
    provider: "StaySetu (First-party)",
    category: "strictly_necessary",
    purpose: "Maintains authenticated session state via hashed opaque token.",
    expiration: "14 days",
    attributes: "HttpOnly; SameSite=Lax; Path=/; Secure (production)",
    consentRequired: false,
  },
  {
    name: "staysetu_consent_v1",
    mechanism: "localStorage",
    provider: "StaySetu (First-party)",
    category: "strictly_necessary",
    purpose: "Persists visitor cookie/storage consent choices and policy version.",
    expiration: "180 days",
    attributes: "First-party browser storage (no PII)",
    consentRequired: false,
  },
  {
    name: "staysetu_owner_draft",
    mechanism: "localStorage",
    provider: "StaySetu (First-party)",
    category: "strictly_necessary",
    purpose: "Temporary autosave of in-progress property listing form for logged-in owners.",
    expiration: "Until submitted or cleared",
    attributes: "First-party browser storage",
    consentRequired: false,
  },
  {
    name: "staysetu_compare",
    mechanism: "localStorage",
    provider: "StaySetu (First-party)",
    category: "functional",
    purpose: "Remembers selected property IDs for side-by-side comparison across pages.",
    expiration: "Until cleared or consent withdrawn",
    attributes: "First-party browser storage",
    consentRequired: true,
  },
  {
    name: "staysetu_locale",
    mechanism: "localStorage",
    provider: "StaySetu (First-party)",
    category: "functional",
    purpose: "Remembers selected interface language (English, Gujarati, Hindi).",
    expiration: "Until cleared or consent withdrawn",
    attributes: "First-party browser storage",
    consentRequired: true,
  },
  {
    name: "analytics_events (First-party API)",
    mechanism: "First-party API",
    provider: "StaySetu (First-party)",
    category: "analytics",
    purpose: "Aggregated, PII-free page/search usage events. Blocked until analytics consent is granted.",
    expiration: "90 days DB retention",
    attributes: "No browser cookies set; pathname-only (no PII)",
    consentRequired: true,
  },
  {
    name: "Google AdSense (Disabled by default)",
    mechanism: "Cookie",
    provider: "Google LLC (Third-party)",
    category: "advertising",
    purpose: "Reserved for future AdSense monetization; inactive until Google approval and explicit consent.",
    expiration: "N/A (disabled)",
    attributes: "Blocked before advertising consent + admin activation",
    consentRequired: true,
  },
];

export const VENDOR_REGISTER = [
  {
    provider: "OpenStreetMap / Leaflet",
    purpose: "Interactive locality & property map tiles",
    dataTransmitted: "Tile coordinates & standard HTTP headers (no PII)",
    region: "Global CDN",
    licenseOrTerms: "ODbL (OSM data) / BSD-2-Clause (Leaflet)",
    status: "Active (Strictly functional on user map views)",
  },
  {
    provider: "Google Fonts (next/font)",
    purpose: "Self-hosted/cached Plus Jakarta Sans, Manrope & JetBrains Mono",
    dataTransmitted: "Bundled at build time via next/font/google",
    region: "Self-served from app origin",
    licenseOrTerms: "SIL Open Font License 1.1",
    status: "Active (Zero runtime third-party font tracking)",
  },
  {
    provider: "PostgreSQL / PGlite",
    purpose: "Primary relational accommodation & governance database",
    dataTransmitted: "Platform records encrypted at rest/in transit in production",
    region: "Local / Configured Cloud Region",
    licenseOrTerms: "PostgreSQL / Apache-2.0",
    status: "Active",
  },
  {
    provider: "Google AdSense",
    purpose: "Future non-intrusive display advertising",
    dataTransmitted: "None while globally disabled",
    region: "Global",
    licenseOrTerms: "Google AdSense Program Policies",
    status: "Disabled by default (Requires approval + consent)",
  },
];

export const RETENTION_SCHEDULE = [
  { category: "Authentication Sessions", retention: "14 days (auto-expiring)", deletionMethod: "DB cleanup & logout revocation" },
  { category: "Analytics Events (PII-free)", retention: "90 days", deletionMethod: "Scheduled aggregation/purge" },
  { category: "Consent Audit Records", retention: "3 years (accountability)", deletionMethod: "Anonymized token only; no raw IP" },
  { category: "Owner Drafts", retention: "Until published or discarded", deletionMethod: "Cleared on submit or manual discard" },
  { category: "Deleted User Accounts", retention: "Immediate cascade / 30d backup cycle", deletionMethod: "DPDP erasure workflow + audit stub" },
  { category: "Security & Governance Audit Logs", retention: "1 year", deletionMethod: "Append-only immutable audit log" },
];
