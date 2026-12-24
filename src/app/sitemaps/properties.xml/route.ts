import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb } from "@/db";
import { properties } from "@/db/schema";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getSupabaseAdmin();
  let rows: { slug: string; updatedAt: Date }[] = [];

  if (sb) {
    const { data, error } = await sb
      .from("properties")
      .select("slug, updated_at")
      .eq("status", "published")
      .eq("is_demo", false)
      .limit(5000);
    if (error) throw error;
    rows = (data || []).map((p) => ({
      slug: String(p.slug),
      updatedAt: p.updated_at ? new Date(String(p.updated_at)) : new Date(),
    }));
  } else {
    const db = await getDb();
    rows = await db
      .select({ slug: properties.slug, updatedAt: properties.updatedAt })
      .from(properties)
      .where(and(eq(properties.status, "published"), eq(properties.isDemo, false)))
      .limit(5000);
  }

  const urls = rows
    .map(
      (p) => `  <url>
    <loc>${BRAND_CONFIG.siteUrl}/property/${encodeURIComponent(p.slug)}</loc>
    <lastmod>${new Date(p.updatedAt).toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
