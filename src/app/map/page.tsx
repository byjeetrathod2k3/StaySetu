import React from "react";
import type { Metadata } from "next";
import { getAllLocalities, searchProperties } from "@/lib/queries";
import { SearchExperience } from "@/components/search/SearchExperience";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const hasFilters = Object.keys(sp).length > 0;
  return {
    title: "Map Search — PGs & Hostels in Ahmedabad",
    description:
      "Explore verified PGs, hostels, and shared apartments on an interactive OpenStreetMap view of Ahmedabad.",
    robots: hasFilters ? { index: false, follow: true } : { index: true, follow: true },
    alternates: { canonical: "/map" },
  };
}

export default async function MapSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const [result, localities] = await Promise.all([
    searchProperties({
      q: str("q"),
      locality: str("locality"),
      landmark: str("landmark"),
      type: str("type"),
      gender: str("gender"),
      minRent: str("minRent") ? Number(str("minRent")) : undefined,
      maxRent: str("maxRent") ? Number(str("maxRent")) : undefined,
      food: str("food"),
      furnished: str("furnished"),
      amenities: str("amenities"),
      sharing: str("sharing") ? Number(str("sharing")) : undefined,
      verifiedOnly: str("verifiedOnly") === "true",
      ownerOnly: str("ownerOnly") === "true",
      sort: str("sort"),
      page: str("page") ? Number(str("page")) : 1,
      limit: 40,
      lat: str("lat") ? Number(str("lat")) : undefined,
      lng: str("lng") ? Number(str("lng")) : undefined,
      radiusKm: str("radiusKm") ? Number(str("radiusKm")) : undefined,
    }),
    getAllLocalities(),
  ]);

  return (
    <SearchExperience
      initialItems={result.items}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      pageSize={40}
      localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
      initialFilters={{
        q: str("q"),
        locality: str("locality"),
        landmark: str("landmark"),
        type: str("type"),
        gender: str("gender"),
        minRent: str("minRent"),
        maxRent: str("maxRent"),
        food: str("food"),
        sharing: str("sharing"),
        furnished: str("furnished"),
        amenities: str("amenities"),
        sort: str("sort"),
        verifiedOnly: str("verifiedOnly"),
        ownerOnly: str("ownerOnly"),
        lat: str("lat"),
        lng: str("lng"),
        radiusKm: str("radiusKm"),
      }}
      defaultMapView={true}
      basePath="/map"
      pageTitle="Map Search — Ahmedabad Stays"
      pageSubtitle="Click any pin to preview rent and open the listing."
    />
  );
}
