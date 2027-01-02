import { BRAND_CONFIG } from "@/config/brand";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";

export interface IntegrationStatusItem {
  key: "gsc" | "ga4" | "pagespeed" | "bing";
  name: string;
  connected: boolean;
  mode: string;
  missingEnvVars: string[];
  notes: string;
}

export function getIntegrationStatuses(): IntegrationStatusItem[] {
  const gscSiteUrl = process.env.GSC_SITE_URL || BRAND_CONFIG.siteUrl;
  const hasGsc = Boolean(
    process.env.GSC_ACCESS_TOKEN ||
      (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)
  );
  const gaMeasurementId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "G-229CNGZ95M";
  const hasGa4 = Boolean(
    gaMeasurementId &&
      (process.env.GA4_PROPERTY_ID && process.env.GA4_ACCESS_TOKEN)
  );
  const hasGa4TagOnly = Boolean(gaMeasurementId);
  const hasPsi = Boolean(process.env.GOOGLE_PAGESPEED_API_KEY);
  const hasBing = Boolean(process.env.BING_WEBMASTER_API_KEY);

  return [
    {
      key: "gsc",
      name: "Google Search Console API",
      connected: hasGsc,
      mode: hasGsc ? "Live API Connected" : "Awaiting Credentials",
      missingEnvVars: hasGsc
        ? []
        : ["GSC_ACCESS_TOKEN (or GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)", "GSC_SITE_URL"],
      notes: hasGsc
        ? `Configured for property ${gscSiteUrl}`
        : `Verification tag: ${process.env.NEXT_PUBLIC_GSC_VERIFICATION ? "Present" : "Not set (NEXT_PUBLIC_GSC_VERIFICATION)"}. Connect API credentials to sync clicks, impressions, CTR, and positions.`,
    },
    {
      key: "ga4",
      name: "Google Analytics 4 (GA4)",
      connected: hasGa4,
      mode: hasGa4
        ? `Tag (${gaMeasurementId}) + Data API Connected`
        : hasGa4TagOnly
          ? `Measurement Tag Active (${gaMeasurementId})`
          : "Not Configured",
      missingEnvVars: hasGa4
        ? []
        : [
            ...(!hasGa4TagOnly ? ["NEXT_PUBLIC_GA_MEASUREMENT_ID"] : []),
            "GA4_PROPERTY_ID",
            "GA4_ACCESS_TOKEN",
          ],
      notes: hasGa4
        ? `GA4 Measurement (${gaMeasurementId}) & Data API active.`
        : `Tag ${gaMeasurementId} + GTM-TNV7ZJB6 active on all pages. Set GA4_PROPERTY_ID and GA4_ACCESS_TOKEN to pull Data API metrics into /admin.`,
    },
    {
      key: "pagespeed",
      name: "Google PageSpeed Insights API",
      connected: true,
      mode: hasPsi ? "API Key Configured" : "Public Quota Mode",
      missingEnvVars: hasPsi ? [] : ["GOOGLE_PAGESPEED_API_KEY (optional for higher quota)"],
      notes: "Can run live Core Web Vitals checks against any publicly reachable production URL.",
    },
    {
      key: "bing",
      name: "Bing Webmaster Tools API",
      connected: hasBing,
      mode: hasBing ? "API Connected" : "Not Configured",
      missingEnvVars: hasBing ? [] : ["BING_WEBMASTER_API_KEY"],
      notes: hasBing
        ? "Bing Webmaster API ready."
        : "Optional: add BING_WEBMASTER_API_KEY for Bing & IndexNow insights.",
    },
  ];
}

export async function runLivePageSpeedCheck(targetUrl: string): Promise<{
  ok: boolean;
  url: string;
  performanceScore?: number;
  seoScore?: number;
  accessibilityScore?: number;
  lcp?: string;
  cls?: string;
  inp?: string;
  error?: string;
}> {
  try {
    const parsed = new URL(targetUrl);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { ok: false, url: targetUrl, error: "Invalid URL protocol." };
    }
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1"
    ) {
      return {
        ok: false,
        url: targetUrl,
        error: "PageSpeed Insights requires a publicly reachable URL (cannot audit localhost).",
      };
    }

    const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
    const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
    endpoint.searchParams.set("url", targetUrl);
    endpoint.searchParams.set("strategy", "mobile");
    endpoint.searchParams.append("category", "performance");
    endpoint.searchParams.append("category", "seo");
    endpoint.searchParams.append("category", "accessibility");
    if (apiKey) endpoint.searchParams.set("key", apiKey);

    const res = await fetch(endpoint.toString(), { signal: AbortSignal.timeout(20000) });
    if (!res.ok) {
      return {
        ok: false,
        url: targetUrl,
        error: `PageSpeed API returned HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as {
      lighthouseResult?: {
        categories?: Record<string, { score?: number }>;
        audits?: Record<string, { displayValue?: string }>;
      };
    };

    const cats = data.lighthouseResult?.categories;
    const audits = data.lighthouseResult?.audits;
    return {
      ok: true,
      url: targetUrl,
      performanceScore: cats?.performance?.score ? Math.round(cats.performance.score * 100) : undefined,
      seoScore: cats?.seo?.score ? Math.round(cats.seo.score * 100) : undefined,
      accessibilityScore: cats?.accessibility?.score
        ? Math.round(cats.accessibility.score * 100)
        : undefined,
      lcp: audits?.["largest-contentful-paint"]?.displayValue,
      cls: audits?.["cumulative-layout-shift"]?.displayValue,
      inp: audits?.["interaction-to-next-paint"]?.displayValue,
    };
  } catch (err) {
    return {
      ok: false,
      url: targetUrl,
      error: err instanceof Error ? err.message : "Failed to reach PageSpeed API",
    };
  }
}

export async function syncSearchConsoleMetrics(): Promise<{
  ok: boolean;
  syncedRows: number;
  message: string;
}> {
  const token = process.env.GSC_ACCESS_TOKEN?.trim();
  const siteUrl = (process.env.GSC_SITE_URL || BRAND_CONFIG.siteUrl).trim();
  if (!token) {
    return {
      ok: false,
      syncedRows: 0,
      message:
        "Google Search Console API is not connected (missing GSC_ACCESS_TOKEN). No simulated metrics were inserted.",
    };
  }

  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const apiUrl = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions: ["page", "query"],
      rowLimit: 50,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    return {
      ok: false,
      syncedRows: 0,
      message: `Google Search Console API returned HTTP ${res.status}`,
    };
  }

  const payload = (await res.json()) as {
    rows?: {
      keys: string[];
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    }[];
  };

  const rows = payload.rows || [];
  const db = await getDb();
  for (const r of rows) {
    const pageUrl = r.keys[0] || "/";
    let pagePath = pageUrl;
    try {
      pagePath = new URL(pageUrl).pathname;
    } catch {
      // keep raw
    }
    await db.insert(schema.seoSearchMetrics).values({
      id: newId("gsc"),
      source: "gsc",
      metricDate: endDate,
      pagePath,
      query: r.keys[1] || null,
      clicks: Math.round(r.clicks),
      impressions: Math.round(r.impressions),
      ctr: r.ctr,
      avgPosition: r.position,
      device: "all",
      country: "IND",
    });
  }

  return {
    ok: true,
    syncedRows: rows.length,
    message: `Synced ${rows.length} verified Search Console rows (${startDate} to ${endDate}).`,
  };
}

export async function submitIndexNowUrls(paths: string[]): Promise<boolean> {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key || paths.length === 0) return false;
  const host = new URL(BRAND_CONFIG.siteUrl).host;
  const urlList = paths.map((p) =>
    p.startsWith("http") ? p : `${BRAND_CONFIG.siteUrl}${p}`
  );
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      host,
      key,
      urlList,
    }),
    signal: AbortSignal.timeout(5000),
  });
  return res.ok;
}
