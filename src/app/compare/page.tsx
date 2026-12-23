"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { GitCompare, Trash2 } from "lucide-react";
import { useCompare } from "@/components/providers/CompareProvider";
import type { PropertyCardDTO } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useCompare();
  const [items, setItems] = useState<PropertyCardDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/properties?limit=48")
      .then((r) => r.json())
      .then((d) => {
        const all: PropertyCardDTO[] = d.items || [];
        setItems(all.filter((p) => compareIds.includes(p.id)));
      })
      .finally(() => setLoading(false));
  }, [compareIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#e7e5e4] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#1c1917]">
            Compare Properties ({items.length}/4)
          </h1>
          <p className="mt-1 text-sm text-[#57534e]">
            Side-by-side comparison of rent, deposit, food, curfew, and amenities.
          </p>
        </div>
        {items.length > 0 && (
          <Button variant="outline" size="sm" onClick={clearCompare}>
            <Trash2 className="h-4 w-4" />
            Clear All
          </Button>
        )}
      </div>

      {loading ? (
        <div className="mt-8 h-64 animate-pulse rounded-xl bg-[#ede9e3]" />
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<GitCompare className="h-6 w-6" />}
            title="No properties selected for comparison"
            description="Tap the Compare icon on any property card in search results to compare up to 4 accommodations side-by-side."
            action={
              <Link href="/search">
                <Button>Browse Accommodations</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-[#e7e5e4] bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#e7e5e4] bg-[#faf9f6]">
              <tr>
                <th className="p-4 font-semibold text-[#57534e]">Feature</th>
                {items.map((p) => (
                  <th key={p.id} className="p-4 align-top">
                    <Link
                      href={`/property/${p.slug}`}
                      className="font-bold text-[#1c1917] hover:text-[#c2410c]"
                    >
                      {p.title}
                    </Link>
                    <div className="mt-1 text-xs font-normal text-[#57534e]">
                      {p.localityName}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(p.id)}
                      className="mt-2 text-xs font-medium text-[#b91c1c] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e5e4]">
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Monthly Rent</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-mono font-bold text-[#1c1917]">
                    {formatINR(p.minRent)} – {formatINR(p.maxRent)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Security Deposit</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-mono">
                    {formatINR(p.securityDeposit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Type &amp; Gender</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 capitalize">
                    {p.propertyType.replace("_", " ")} · {p.genderPolicy}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Meals Included</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4">
                    {p.foodIncluded
                      ? p.foodType === "veg_only"
                        ? "Yes (Pure Veg)"
                        : "Yes"
                      : "No"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Curfew</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4">{p.curfewTime || "No curfew"}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Available Beds</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-semibold text-[#0f766e]">
                    {p.availableBeds} open
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#57534e]">Amenities</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 text-xs text-[#57534e]">
                    {p.amenities.map((a) => a.name).join(", ")}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
