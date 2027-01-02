import { NextResponse } from "next/server";
import { BRAND_CONFIG } from "@/config/brand";
import { getDb, schema } from "@/db";
import { getAllLandmarks, getAllLocalities, getPublishedArticles } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = BRAND_CONFIG.siteUrl;
  const [localities, landmarks, articles, clusters] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
    getPublishedArticles(),
    (async () => {
      try {
        const db = await getDb();
        return await db.select().from(schema.seoClusters);
      } catch {
        return [];
      }
    })(),
  ]);

  const popularLocalities = localities.filter((l) => l.isPopular).slice(0, 12);
  const topLandmarks = landmarks.slice(0, 10);

  const lines = [
    `# ${BRAND_CONFIG.name}`,
    `> ${BRAND_CONFIG.description}`,
    "",
    "## Core Sections",
    `- [Full Knowledge Index (llms-full.txt)](${base}/llms-full.txt): Complete locality rent bands, campus hubs, and live Ahmedabad PG catalog for AI retrieval.`,
    `- [Ahmedabad PG & Hostel Directory](${base}/ahmedabad): Browse all Paying Guest accommodations, hostels, co-living spaces, and rooms in Ahmedabad.`,
    `- [PGs in Ahmedabad](${base}/ahmedabad/pg): Direct-owner and operator PG listings with transparent per-bed rent and food policies.`,
    `- [Boys PG in Ahmedabad](${base}/ahmedabad/boys-pg): Boys PG accommodations near universities and IT hubs.`,
    `- [Girls PG in Ahmedabad](${base}/ahmedabad/girls-pg): Warden-supervised and verified Girls PG accommodations in Ahmedabad.`,
    `- [Budget PGs Under ₹6,000](${base}/ahmedabad/pg-under-6000): Affordable student PGs and hostels under ₹6,000/month in Ahmedabad.`,
    `- [Budget PGs Under ₹8,000](${base}/ahmedabad/pg-under-8000): Value PGs across Navrangpura, Naranpura, and CG Road.`,
    `- [Hostels in Ahmedabad](${base}/ahmedabad/hostels): Student and working-professional hostels.`,
    `- [Co-Living Spaces in Ahmedabad](${base}/ahmedabad/coliving): Plug-and-play co-living spaces near SG Highway and Prahlad Nagar.`,
    `- [Find Roommates](${base}/roommates): Compatibility-scored roommate and flatmate profiles in Ahmedabad.`,
    `- [Cost of Living & Rent Tools](${base}/tools): Free Ahmedabad monthly living cost calculator and locality rent estimator.`,
    `- [Interactive Map](${base}/map): Map view of PGs, hostels, and transit landmarks in Ahmedabad.`,
    `- [List a Property Free](${base}/list-property): Zero-commission property listing portal for owners and hostel operators.`,
    "",
    "## Popular Ahmedabad Localities",
    ...popularLocalities.map(
      (l) => `- [${l.name} PGs](${base}/ahmedabad/pg/${l.slug}): ${l.description || `PGs and hostels in ${l.name}, Ahmedabad.`}`
    ),
    "",
    "## Nearby Landmarks & Campuses",
    ...topLandmarks.map(
      (lm) => `- [PGs near ${lm.name}](${base}/ahmedabad/pg-near/${lm.slug}): Accommodations sorted by distance from ${lm.name}.`
    ),
    "",
    "## Ahmedabad Living Guides",
    ...articles.map(
      (a) => `- [${a.title}](${base}/guides/${a.slug}): ${a.excerpt}`
    ),
    ...(clusters.length > 0
      ? [
          "",
          "## Topical Authority Pillars",
          ...clusters.map(
            (c) => `- [${c.pillarTitle}](${base}${c.pillarUrl}): ${c.description}`
          ),
        ]
      : []),
    "",
    "## Trust & Policies",
    `- [About ${BRAND_CONFIG.name}](${base}/about): Mission, zero-brokerage model, and Ahmedabad focus.`,
    `- [Verification Policy](${base}/verification-policy): How property and owner verification works.`,
    `- [Safety Tips](${base}/safety): Renter and roommate safety checklist.`,
    `- [Privacy Policy](${base}/privacy): DPDP Act aligned privacy notice.`,
    `- [Terms of Service](${base}/terms): Platform terms and conditions.`,
    "",
    "## Support",
    ...(BRAND_CONFIG.contactEmail ? [`- Email: ${BRAND_CONFIG.contactEmail}`] : []),
    ...(BRAND_CONFIG.grievanceEmail
      ? [`- Grievance Officer: ${BRAND_CONFIG.grievanceEmail}`]
      : []),
    `- [Help Centre](${base}/help): Report listing issues or submit a support request.`,
    `- [User Dashboard](${base}/dashboard): Submit data rights or grievance requests.`,
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
