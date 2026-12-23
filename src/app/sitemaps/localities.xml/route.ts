import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb, schema } from "@/db";
import { getAllLandmarks, getAllLocalities } from "@/lib/queries";
import { isIndexableLocalityPage } from "@/lib/seo-index";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await getDb();
  const [propRows, localities, landmarks] = await Promise.all([
    db
      .select({ localityId: schema.properties.localityId })
      .from(schema.properties)
      .where(
        and(
          eq(schema.properties.status, "published"),
          eq(schema.properties.isDemo, false)
        )
      ),
    getAllLocalities(),
    getAllLandmarks(),
  ]);
  const countsByLoc = new Map<string, number>();
  for (const p of propRows) {
    countsByLoc.set(p.localityId, (countsByLoc.get(p.localityId) || 0) + 1);
  }
  const now = new Date().toISOString();

  const locUrls = localities
    .filter((l) =>
      isIndexableLocalityPage(countsByLoc.get(l.id) || 0, Boolean(l.description))
    )
    .map(
      (l) => `  <url>
    <loc>${BRAND_CONFIG.siteUrl}/ahmedabad/pg/${l.slug}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.75</priority>
  </url>`
    );

  const lmUrls = landmarks.map(
    (lm) => `  <url>
    <loc>${BRAND_CONFIG.siteUrl}/ahmedabad/pg-near/${lm.slug}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.70</priority>
  </url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...locUrls, ...lmUrls].join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
