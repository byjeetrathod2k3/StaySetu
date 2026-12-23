import React from "react";
import type { Metadata } from "next";
import { getAllLocalities, searchProperties } from "@/lib/queries";
import { ToolsClient } from "@/components/tools/ToolsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "PG Cost Calculator, Locality Comparison & Moving Checklists",
  description:
    "Free tools for Ahmedabad students and professionals: calculate true monthly PG cost, compare localities, split flatshare bills, and download inspection checklists.",
  alternates: { canonical: "/tools" },
};

export default async function ToolsPage() {
  const [localities, allProps] = await Promise.all([
    getAllLocalities(),
    searchProperties({ limit: 100 }),
  ]);

  const countsByLoc = new Map<string, number>();
  for (const p of allProps.items) {
    countsByLoc.set(p.localitySlug, (countsByLoc.get(p.localitySlug) || 0) + 1);
  }

  return (
    <ToolsClient
      localities={localities.map((l) => ({
        slug: l.slug,
        name: l.name,
        pinCode: (JSON.parse(l.pinCodes || "[]") as string[])[0] || "380009",
        avgRentMin: l.avgRentMin,
        avgRentMax: l.avgRentMax,
        description: l.description,
        listingCount: countsByLoc.get(l.slug) || 0,
      }))}
    />
  );
}
