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

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link
          href={`/property/${prop.slug}`}
          className="text-xs font-semibold text-[#40243B] hover:underline"
        >
          ← Back to Property
        </Link>
        <PrintButton />
      </div>

      <div className="rounded-2xl border-2 border-[#40243B] bg-white p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#E7E0D7] pb-4">
          <div className="flex items-center gap-2.5">
            <img src="/brand/icon-light.png" alt="StaySetu" className="h-10 w-10 object-contain" />
            <div>
              <div className="text-lg font-extrabold text-[#40243B]">StaySetu</div>
              <div className="text-[11px] font-medium text-[#6A5864]">Find your space. Find your people.</div>
            </div>
          </div>
          <span className="rounded-full bg-[#DCE78A] px-3 py-1 text-xs font-bold text-[#40243B]">
            Zero Brokerage
          </span>
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#AE432E]">
            {prop.propertyType.replace("_", " ")} · {prop.genderPolicy}
          </div>
          <h1 className="mt-1 text-3xl font-bold text-[#40243B]">{prop.title}</h1>
          <p className="mt-1 text-sm text-[#6A5864]">
            {prop.addressLine} · PIN {prop.pinCode}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 rounded-xl bg-[#FFFAF1] border border-[#E7E0D7] p-4">
          <div>
            <div className="text-xs text-[#6A5864]">Monthly Rent</div>
            <div className="font-mono text-xl font-bold text-[#40243B]">
              {formatINR(prop.minRent)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6A5864]">Deposit</div>
            <div className="font-mono text-xl font-bold text-[#40243B]">
              {formatINR(prop.securityDeposit)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6A5864]">Open Beds</div>
            <div className="text-xl font-bold text-[#126859]">
              {prop.availableBeds}
            </div>
          </div>
        </div>

        <div className="text-sm text-[#162B2B]">
          <strong>Amenities:</strong>{" "}
          {prop.amenities.map((a) => a.name).join(" · ")}
        </div>

        <div className="flex items-center justify-between border-t border-[#E7E0D7] pt-4 text-xs text-[#6A5864]">
          <div>
            <div className="font-bold text-[#40243B]">View full details &amp; photos:</div>
            <div className="font-mono text-[#126859] break-all">{shareUrl}</div>
          </div>
          <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-2 text-center font-mono text-[11px] text-[#40243B]">
            StaySetu Verified URL
          </div>
        </div>
      </div>
    </div>
  );
}
