import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  getAllLandmarks,
  getAllLocalities,
  getPublishedArticles,
} from "@/lib/queries";
import { isIndexableLocalityPage } from "@/lib/seo-index";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BRAND_CONFIG.siteUrl;
  const now = new Date();
  const sb = getSupabaseAdmin();

  const [propRows, localities, landmarks, articles] = await Promise.all([
    (async () => {
      if (sb) {
        const { data, error } = await sb
          .from("properties")
          .select("slug, locality_id, updated_at")
          .eq("status", "published")
          .eq("is_demo", false)
          .limit(5000);
        if (error) throw error;
        return (data || []).map((r) => ({
          slug: String(r.slug),
          localityId: String(r.locality_id),
          updatedAt: r.updated_at ? new Date(String(r.updated_at)) : now,
        }));
      }
      const db = await getDb();
      return db
        .select({
          slug: schema.properties.slug,
          localityId: schema.properties.localityId,
          updatedAt: schema.properties.updatedAt,
        })
        .from(schema.properties)
        .where(
          and(
            eq(schema.properties.status, "published"),
            eq(schema.properties.isDemo, false)
          )
        )
        .limit(5000);
    })(),
    getAllLocalities(),
    getAllLandmarks(),
    getPublishedArticles(),
  ]);

  const locIdToSlug = new Map(localities.map((l) => [l.id, l.slug]));
  const countsByLoc = new Map<string, number>();
  for (const p of propRows) {
    const slug = locIdToSlug.get(p.localityId);
    if (slug) countsByLoc.set(slug, (countsByLoc.get(slug) || 0) + 1);
  }
  const props = {
    items: propRows.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
  };

  const staticRoutes = [
    "",
    "/ahmedabad",
    "/map",
    "/roommates",
    "/locations",
    "/tools",
    "/guides",
    "/list-property",
    "/ahmedabad/pg",
    "/ahmedabad/hostels",
    "/ahmedabad/coliving",
    "/ahmedabad/rooms-for-rent",
    "/ahmedabad/shared-apartments",
    "/ahmedabad/boys-pg",
    "/ahmedabad/girls-pg",
    "/ahmedabad/pg-under-5000",
    "/ahmedabad/pg-under-6000",
    "/ahmedabad/pg-under-8000",
    "/ahmedabad/pg-under-10000",
    "/about",
    "/safety",
    "/community-guidelines",
    "/help",
    "/privacy",
    "/cookie-policy",
    "/copyright",
    "/verification-policy",
    "/terms",
  ].map((p) => ({
    url: `${base}${p}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: p === "" || p === "/ahmedabad" ? 1.0 : 0.8,
  }));

  // Index-eligibility filter: exclude thin locality pages from sitemap
  const localityRoutes = localities
    .filter((l) =>
      isIndexableLocalityPage(countsByLoc.get(l.slug) || 0, Boolean(l.description))
    )
    .map((l) => ({
      url: `${base}/ahmedabad/pg/${l.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.75,
    }));

  const landmarkRoutes = landmarks.map((lm) => ({
    url: `${base}/ahmedabad/pg-near/${lm.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const propertyRoutes = props.items.map((p) => ({
    url: `${base}/property/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "daily" as const,
    priority: 0.85,
  }));

  const guideRoutes = articles.map((a) => ({
    url: `${base}/guides/${a.slug}`,
    lastModified: a.updatedAt || a.publishedAt,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  return [
    ...staticRoutes,
    ...localityRoutes,
    ...landmarkRoutes,
    ...propertyRoutes,
    ...guideRoutes,
  ];
}
