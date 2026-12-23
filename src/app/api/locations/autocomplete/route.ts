import { NextRequest, NextResponse } from "next/server";
import { getAllLandmarks, getAllLocalities } from "@/lib/queries";
import { fuzzyMatch, normalizeSearchQuery } from "@/lib/search-intelligence";

export async function GET(req: NextRequest) {
  const rawQ = req.nextUrl.searchParams.get("q") || "";
  const q = normalizeSearchQuery(rawQ);
  const [localities, landmarks] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
  ]);

  const locMatches = localities
    .filter((l) => {
      if (!q) return l.isPopular;
      const aliases: string[] = JSON.parse(l.aliases || "[]");
      const pins: string[] = JSON.parse(l.pinCodes || "[]");
      return (
        fuzzyMatch(q, l.name) ||
        l.slug.includes(q) ||
        aliases.some((a) => fuzzyMatch(q, a)) ||
        pins.some((p) => p.includes(q))
      );
    })
    .slice(0, 6)
    .map((l) => ({
      kind: "locality" as const,
      slug: l.slug,
      label: l.name,
      sublabel: `Ahmedabad · PIN ${JSON.parse(l.pinCodes || "[]")[0] || "380009"}`,
      lat: l.lat,
      lng: l.lng,
    }));

  const lmMatches = landmarks
    .filter((lm) => {
      if (!q) return lm.category === "university" || lm.category === "metro";
      return fuzzyMatch(q, lm.name) || lm.slug.includes(q);
    })
    .slice(0, 5)
    .map((lm) => ({
      kind: "landmark" as const,
      slug: lm.slug,
      label: lm.name,
      sublabel: lm.category.replace("_", " ").toUpperCase(),
      lat: lm.lat,
      lng: lm.lng,
    }));

  return NextResponse.json({
    results: [...locMatches, ...lmMatches].slice(0, 10),
  });
}
