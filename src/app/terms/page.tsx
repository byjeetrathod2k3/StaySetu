import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Terms of use for ${BRAND_CONFIG.name} accommodation discovery platform.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold text-[#1c1917]">Terms &amp; Conditions</h1>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-4 text-sm text-[#57534e]">
        <p>
          {BRAND_CONFIG.name} is an open discovery platform connecting property
          owners and accommodation seekers. We do not act as a broker, landlord,
          or payment intermediary.
        </p>
        <p>
          Users are responsible for verifying property conditions, legal
          agreements, and payment receipts in person before entering any rental
          arrangement.
        </p>
        <p>
          If you encounter inaccurate information or abuse, please report it via
          the listing&apos;s report button or contact{" "}
          <Link href="/help" className="text-[#c2410c] underline">
            Help Centre
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
