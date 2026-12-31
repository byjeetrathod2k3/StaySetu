import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPropertyBySlug } from "@/lib/queries";
import { BRAND_CONFIG } from "@/config/brand";
import { formatINR } from "@/lib/utils";
import { PrintButton } from "@/components/property/PrintButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Printable Property Flyer",
  robots: { index: false, follow: false },
};

export default async function PropertyPosterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const prop = await getPropertyBySlug(slug);
  if (!prop) notFound();

  const shareUrl = `${BRAND_CONFIG.siteUrl}/property/${prop.slug}`;

  const hasPinInAddress = prop.pinCode && prop.addressLine.includes(prop.pinCode);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/property/${prop.slug}`}
          className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[#40243B] hover:underline sm:min-h-0"
        >
          ← Back to Property
        </Link>
        <PrintButton />
      </div>

      <div className="rounded-2xl border-2 border-[#40243B] bg-white p-4 space-y-5 sm:p-8 sm:space-y-6">
        <div className="flex flex-col gap-3 border-b border-[#E7E0D7] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/brand/icon-light.png" alt="StaySetu" className="h-10 w-10 shrink-0 object-contain" />
            <div className="min-w-0">
              <div className="text-lg font-extrabold text-[#40243B] leading-tight">StaySetu</div>
              <div className="text-[11px] font-medium text-[#6A5864] leading-snug">
                Find your space. Find your people.
              </div>
            </div>
          </div>
          <span className="self-start sm:self-auto shrink-0 whitespace-nowrap rounded-full bg-[#DCE78A] px-3 py-1 text-xs font-bold text-[#40243B]">
            Zero Brokerage
          </span>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#AE432E]">
            {prop.propertyType.replace("_", " ")} · {prop.genderPolicy}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#40243B] sm:text-3xl break-words">
            {prop.title}
          </h1>
          <p className="mt-1 text-sm text-[#6A5864] break-words">
            {prop.addressLine}
            {!hasPinInAddress && prop.pinCode ? ` · PIN ${prop.pinCode}` : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#FFFAF1] border border-[#E7E0D7] p-4 sm:grid-cols-3 sm:gap-4">
          <div className="flex items-baseline justify-between gap-2 border-b border-[#E7E0D7]/70 pb-2.5 sm:block sm:border-b-0 sm:pb-0">
            <div className="text-xs text-[#6A5864]">Monthly Rent</div>
            <div className="font-mono text-base font-bold text-[#40243B] sm:mt-0.5 sm:text-xl">
              {formatINR(prop.minRent)}
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-b border-[#E7E0D7]/70 pb-2.5 sm:block sm:border-b-0 sm:pb-0">
            <div className="text-xs text-[#6A5864]">Deposit</div>
            <div className="font-mono text-base font-bold text-[#40243B] sm:mt-0.5 sm:text-xl">
              {formatINR(prop.securityDeposit)}
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:block">
            <div className="text-xs text-[#6A5864]">Open Beds</div>
            <div className="text-base font-bold text-[#126859] sm:mt-0.5 sm:text-xl">
              {prop.availableBeds}
            </div>
          </div>
        </div>

        <div className="text-sm text-[#162B2B]">
          <strong>Amenities:</strong>{" "}
          {prop.amenities.length > 0 ? (
            prop.amenities.map((a) => a.name).join(" · ")
          ) : (
            <span className="text-[#6A5864]">Confirm directly with owner</span>
          )}
        </div>

        <div className="flex flex-col items-start gap-3 border-t border-[#E7E0D7] pt-4 text-xs text-[#6A5864] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 w-full sm:w-auto">
            <div className="font-bold text-[#40243B]">View full details &amp; photos:</div>
            <div className="mt-0.5 font-mono text-[#126859] [overflow-wrap:anywhere]">
              {shareUrl}
            </div>
          </div>
          <div className="shrink-0 whitespace-nowrap rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-2 text-center font-mono text-[11px] text-[#40243B]">
            StaySetu Verified URL
          </div>
        </div>
      </div>
    </div>
  );
}
