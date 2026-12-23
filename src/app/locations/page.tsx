import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, MapPin, TrainFront } from "lucide-react";
import { getAllLandmarks, getAllLocalities } from "@/lib/queries";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ahmedabad Location Directory — Localities, Colleges & Metro Stations",
  description:
    "Browse 26+ Ahmedabad neighbourhoods, universities, IT hubs, and Metro stations to find nearby PGs, hostels, and rooms.",
  alternates: { canonical: "/locations" },
};

export default async function LocationsDirectoryPage() {
  const [localities, landmarks] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
  ]);

  const colleges = landmarks.filter(
    (l) => l.category === "university" || l.category === "college"
  );
  const transitAndWork = landmarks.filter(
    (l) => l.category === "metro" || l.category === "it_park"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <Badge variant="brand">Ahmedabad Location Intelligence</Badge>
        <h1 className="mt-3 text-3xl font-bold text-[#1c1917]">
          Ahmedabad Localities, Colleges &amp; Metro Hubs
        </h1>
        <p className="mt-2 text-sm text-[#57534e]">
          Select any locality, campus, or metro station to view nearby PGs,
          hostels, and shared flats with zero brokerage.
        </p>
      </div>

      {/* 26+ Localities */}
      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#1c1917]">
          <MapPin className="h-5 w-5 text-[#c2410c]" />
          Ahmedabad Neighbourhoods ({localities.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {localities.map((loc) => {
            const pins: string[] = JSON.parse(loc.pinCodes || "[]");
            return (
              <Link
                key={loc.id}
                href={`/ahmedabad/pg/${loc.slug}`}
                className="rounded-xl border border-[#e7e5e4] bg-white p-4 transition-shadow hover:shadow-[var(--shadow-sm)]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1c1917]">{loc.name}</h3>
                  <span className="font-mono text-xs text-[#78716c]">
                    {pins[0]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#57534e] line-clamp-2">
                  {loc.description}
                </p>
                <div className="mt-3 text-xs font-medium text-[#0f766e]">
                  Avg Rent: {formatINR(loc.avgRentMin)} – {formatINR(loc.avgRentMax)}/mo
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Colleges */}
      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#1c1917]">
          <GraduationCap className="h-5 w-5 text-[#c2410c]" />
          Universities &amp; Colleges
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colleges.map((c) => (
            <Link
              key={c.id}
              href={`/ahmedabad/pg-near/${c.slug}`}
              className="rounded-xl border border-[#e7e5e4] bg-white p-4 hover:border-[#c2410c]"
            >
              <div className="font-semibold text-[#1c1917]">{c.name}</div>
              <p className="mt-1 text-xs text-[#57534e]">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Metro & IT Parks */}
      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#1c1917]">
          <TrainFront className="h-5 w-5 text-[#0f766e]" />
          Metro Stations &amp; IT Corridors
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {transitAndWork.map((m) => (
            <Link
              key={m.id}
              href={`/ahmedabad/pg-near/${m.slug}`}
              className="rounded-xl border border-[#e7e5e4] bg-white p-4 hover:border-[#0f766e]"
            >
              <div className="font-semibold text-[#1c1917]">{m.name}</div>
              <p className="mt-1 text-xs text-[#57534e]">{m.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Future Expansion */}
      <section className="mt-12 rounded-xl border border-[#e7e5e4] bg-white p-6">
        <h2 className="text-base font-bold text-[#1c1917]">
          Upcoming Gujarat Cities
        </h2>
        <p className="mt-1 text-sm text-[#57534e]">
          Our multi-city architecture is ready to expand beyond Ahmedabad to{" "}
          <strong>Gandhinagar, Vadodara, Surat, and Rajkot</strong>.
        </p>
      </section>
    </div>
  );
}
