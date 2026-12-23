import React from "react";
import type { Metadata } from "next";
import { getAllLocalities, searchProperties } from "@/lib/queries";
import { SearchExperience } from "@/components/search/SearchExperience";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Map Search — PGs & Hostels in Ahmedabad",
  description:
    "Explore verified PGs, hostels, and shared apartments on an interactive OpenStreetMap view of Ahmedabad.",
  alternates: { canonical: "/map" },
};

export default async function MapSearchPage() {
  const [result, localities] = await Promise.all([
    searchProperties({ limit: 40 }),
    getAllLocalities(),
  ]);

  return (
    <SearchExperience
      initialItems={result.items}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
      initialFilters={{}}
      defaultMapView={true}
      pageTitle="Map Search — Ahmedabad Stays"
      pageSubtitle="Click any pin to preview rent and open the listing."
    />
  );
}
