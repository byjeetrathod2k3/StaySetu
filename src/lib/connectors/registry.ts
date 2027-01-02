import type { DbInstance } from "@/db";
import { evaluateSourceAuthorization } from "@/lib/data-sources/manager";

export interface ConnectorDefinition {
  id: string;
  name: string;
  category: "spreadsheet" | "owner_direct" | "partner_api" | "places_api";
  enabled: boolean;
  configured: boolean;
  requiredEnvVars: string[];
  complianceNotes: string;
}

export function getConnectorStatuses(): ConnectorDefinition[] {
  const hasGooglePlaces = Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim());
  const hasPartnerFeed = Boolean(process.env.PARTNER_FEED_ENDPOINT?.trim());

  return [
    {
      id: "excel_csv_upload",
      name: "Admin Excel / CSV Lead & Property Importer",
      category: "spreadsheet",
      enabled: true,
      configured: true,
      requiredEnvVars: [],
      complianceNotes:
        "Supports .xlsx, .xls, and .csv with dynamic column mapping, custom metadata retention, duplicate detection, and source licensing quarantine.",
    },
    {
      id: "owner_whatsapp_claim",
      name: "Owner-Authorized WhatsApp Claim & Photo Portal",
      category: "owner_direct",
      enabled: true,
      configured: true,
      requiredEnvVars: [],
      complianceNotes:
        "Direct owner verification via phone confirmation and owner-uploaded photos stored in Supabase Storage with EXIF stripped.",
    },
    {
      id: "partner_json_feed",
      name: "Authorized Partner / Operator JSON Feed",
      category: "partner_api",
      enabled: hasPartnerFeed,
      configured: hasPartnerFeed,
      requiredEnvVars: ["PARTNER_FEED_ENDPOINT", "PARTNER_FEED_TOKEN"],
      complianceNotes:
        "Requires an approved data_sources record with valid license and non-expired permission before records can publish.",
    },
    {
      id: "google_places_api",
      name: "Google Places API (Official)",
      category: "places_api",
      enabled: false,
      configured: hasGooglePlaces,
      requiredEnvVars: ["GOOGLE_PLACES_API_KEY"],
      complianceNotes:
        "Disabled by default. Google Places Terms prohibit permanent bulk copying of Place photos/descriptions; only Place IDs and live attributed lookups are permitted when enabled.",
    },
  ];
}

export async function fetchAuthorizedPartnerFeed(
  db: DbInstance,
  params: {
    sourceId: string;
    endpointUrl: string;
    authToken?: string;
    maxPages?: number;
  }
): Promise<{
  ok: boolean;
  rows: Record<string, unknown>[];
  error?: string;
}> {
  const authCheck = await evaluateSourceAuthorization(db, params.sourceId);
  if (!authCheck.allowedToPublish) {
    return {
      ok: false,
      rows: [],
      error: authCheck.quarantineReason || "Data source is not approved for API sync.",
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(params.endpointUrl);
    if (parsedUrl.protocol !== "https:") {
      return { ok: false, rows: [], error: "Partner feed endpoint must use HTTPS." };
    }
  } catch {
    return { ok: false, rows: [], error: "Invalid partner feed URL." };
  }

  const maxPages = Math.min(Math.max(params.maxPages ?? 3, 1), 10);
  const allRows: Record<string, unknown>[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const pageUrl = new URL(parsedUrl.toString());
    pageUrl.searchParams.set("page", String(page));

    let attempt = 0;
    let res: Response | null = null;
    while (attempt < 3) {
      try {
        res = await fetch(pageUrl.toString(), {
          headers: {
            Accept: "application/json",
            ...(params.authToken
              ? { Authorization: `Bearer ${params.authToken}` }
              : {}),
          },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok || res.status < 500) break;
      } catch {
        // retry transient network failure with exponential backoff
      }
      attempt++;
      await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt)));
    }

    if (!res || !res.ok) {
      return {
        ok: false,
        rows: allRows,
        error: `Partner feed request failed on page ${page} (status ${res?.status ?? "timeout"}).`,
      };
    }

    const payload = (await res.json()) as
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[]; data?: Record<string, unknown>[] };

    const items = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.items)
        ? payload.items
        : Array.isArray(payload.data)
          ? payload.data
          : [];

    if (items.length === 0) break;
    allRows.push(...items);
  }

  return { ok: true, rows: allRows };
}
