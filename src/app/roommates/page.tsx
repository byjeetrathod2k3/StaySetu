import React from "react";
import type { Metadata } from "next";
import { getAllLocalities, getRoommateProfiles } from "@/lib/queries";
import { RoommatesClient } from "@/components/roommates/RoommatesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find Roommates & Flatmates in Ahmedabad",
  description:
    "Discover compatible roommates and flatmates in Ahmedabad with transparent lifestyle matching, budget alignment, and zero brokerage.",
  alternates: { canonical: "/roommates" },
};

export default async function RoommatesPage() {
  const [profiles, localities] = await Promise.all([
    getRoommateProfiles(),
    getAllLocalities(),
  ]);

  return (
    <RoommatesClient
      profiles={profiles}
      localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
    />
  );
}
