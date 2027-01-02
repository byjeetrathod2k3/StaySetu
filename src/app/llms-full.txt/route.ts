import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb, schema } from "@/db";
import {
  getAllLandmarks,
  getAllLocalities,
  getPublishedArticles,
} from "@/lib/queries";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = BRAND_CONFIG.siteUrl;
  const db = await getDb();

  const [localities, landmarks, articles, propRows] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
    getPublishedArticles(),
    db
      .select({
        title: schema.properties.title,
        slug: schema.properties.slug,
        propertyType: schema.properties.propertyType,
        genderPolicy: schema.properties.genderPolicy,
        localityId: schema.properties.localityId,
        minRent: schema.properties.minRent,
        maxRent: schema.properties.maxRent,
        foodIncluded: schema.properties.foodIncluded,
        availableBeds: schema.properties.availableBeds,
      })
      .from(schema.properties)
      .where(
        and(
          eq(schema.properties.status, "published"),
          eq(schema.properties.isDemo, false)
        )
      )
      .limit(200),
  ]);

  const locNameMap = new Map(localities.map((l) => [l.id, l.name]));

  const lines = [
    `# ${BRAND_CONFIG.name} — Full Ahmedabad PG & Hostel Knowledge Index`,
    `> ${BRAND_CONFIG.description} Zero-brokerage direct-owner listings across Ahmedabad, Gujarat.`,
    "",
    "## Live Platform Snapshot",
    `- City Covered: Ahmedabad, Gujarat, India`,
    `- Active Published Listings: ${propRows.length}`,
    `- Indexed Localities: ${localities.length}`,
    `- Transit & Campus Landmarks: ${landmarks.length}`,
    `- Published Living Guides: ${articles.length}`,
    "",
    "## Ahmedabad Locality Rent & PIN Guide",
    ...localities.map((l) => {
      const rentRange =
        l.avgRentMin && l.avgRentMax
          ? `Typical rent: ${formatINR(l.avgRentMin)}–${formatINR(l.avgRentMax)}/month.`
          : "";
      return `- [${l.name}](${base}/ahmedabad/pg/${l.slug}): ${l.description || `PGs and hostels in ${l.name}.`} ${rentRange}`;
    }),
    "",
    "## Campus & Transit Hubs",
    ...landmarks.map(
      (lm) =>
        `- [${lm.name}](${base}/ahmedabad/pg-near/${lm.slug}) (${lm.category}): ${lm.description || `PGs near ${lm.name}, Ahmedabad.`}`
    ),
    "",
    "## Featured Direct-Owner Listings",
    ...propRows.slice(0, 60).map((p) => {
      const locName = locNameMap.get(p.localityId) || "Ahmedabad";
      const rentLabel =
        p.minRent > 0
          ? `${formatINR(p.minRent)}–${formatINR(Math.max(p.minRent, p.maxRent))}/mo`
          : "Rent on request";
      return `- [${p.title}](${base}/property/${p.slug}): ${p.propertyType.toUpperCase()} (${p.genderPolicy}) in ${locName} · ${rentLabel} · ${p.foodIncluded ? "Meals included" : "Meals optional"} · ${p.availableBeds} beds open`;
    }),
    "",
    "## Ahmedabad Guides & FAQs",
    ...articles.map(
      (a) => `- [${a.title}](${base}/guides/${a.slug}): ${a.excerpt}`
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
