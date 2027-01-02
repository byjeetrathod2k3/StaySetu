import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAllAmenities, getAllLocalities } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { PropertyListingForm } from "@/components/owner/PropertyListingForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "List Your PG, Hostel, or Room Free in Ahmedabad",
  description:
    "List your PG, hostel, co-living space, or shared apartment in Ahmedabad for free with zero platform commission.",
  alternates: { canonical: "/list-property" },
};

export default async function ListPropertyPage() {
  const user = await getCurrentUser();

  if (user) {
    const [localities, amenities] = await Promise.all([
      getAllLocalities(),
      getAllAmenities(),
    ]);
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <PropertyListingForm
          localities={localities.map((l) => ({
            id: l.id,
            name: l.name,
            pinCodes: (() => {
              try {
                const parsed = JSON.parse(l.pinCodes);
                return Array.isArray(parsed) ? parsed.map(String) : [];
              } catch {
                return [];
              }
            })(),
          }))}
          amenities={amenities.map((a) => ({ id: a.id, name: a.name }))}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-10">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1 text-xs font-semibold text-[#AE432E]">
          100% Free Property Listing · Zero Commission
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#40243B] sm:text-3xl">
          List Your PG, Hostel, or Room in Ahmedabad
        </h1>
        <p className="mt-3 text-sm text-[#6A5864] sm:text-base">
          Reach students and working professionals searching across Navrangpura,
          Satellite, Prahlad Nagar, Chandkheda, and 26+ Ahmedabad localities —
          without paying brokerage or listing fees.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            "No listing fees or commissions ever",
            "Update available beds and rent anytime",
            "Upload and order your property photos",
            "Control whether your phone number is public",
          ].map((point) => (
            <div key={point} className="flex items-center gap-2 text-sm text-[#162B2B]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#126859]" />
              <span>{point}</span>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/register">
            <Button size="lg">Create Free Account</Button>
          </Link>
          <Link href="/login?next=/list-property">
            <Button variant="outline" size="lg">
              Sign in to List Property
            </Button>
          </Link>
        </div>

        <div className="mt-7 flex items-start gap-2.5 rounded-xl border border-[#b6ded6] bg-[#eef7f5] p-4 text-xs text-[#126859]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            All new listings go through moderation review before publishing.
            Verification badges are only granted after admin review.
          </span>
        </div>
      </div>
    </div>
  );
}
