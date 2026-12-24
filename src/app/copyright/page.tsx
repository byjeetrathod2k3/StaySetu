import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Copyright, IP & Content Removal Policy",
  description:
    "Intellectual property, third-party attribution, and content takedown procedures on StaySetu.",
  alternates: { canonical: "/copyright" },
};

export default function CopyrightPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AE432E]">
          Policy Version 2026-12-20.1
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#40243B] sm:text-3xl">
          Copyright, Intellectual Property &amp; Content Removal
        </h1>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#6A5864]">
          <section>
            <h2 className="text-base font-bold text-[#40243B]">
              1. Platform Assets &amp; Attribution
            </h2>
            <p className="mt-1">
              All StaySetu brand marks, logos, and &ldquo;No property photo
              available&rdquo; placeholder illustrations are original StaySetu
              visual assets. Map data is powered by OpenStreetMap contributors
              (ODbL) via Leaflet (BSD-2-Clause).
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-[#40243B]">
              2. Property Listings &amp; Photographs
            </h2>
            <p className="mt-1">
              Property owners and managers who upload photographs or listing
              copy warrant that they hold the rights or authorization to publish
              them. StaySetu does not copy or republish third-party platform
              reviews or protected photographs. Listings without authorized
              photographs display StaySetu&apos;s clearly labeled placeholder
              illustration.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-[#40243B]">
              3. Takedown, Correction &amp; Grievance Process
            </h2>
            <p className="mt-1">
              If you believe a listing, photograph, or contact detail infringes
              your copyright or was listed without authorization, you can report
              it directly from the property page
              {BRAND_CONFIG.contactEmail ? (
                <>
                  {" "}
                  or contact our Grievance Officer at{" "}
                  <a
                    href={`mailto:${BRAND_CONFIG.contactEmail}`}
                    className="font-semibold text-[#40243B] underline"
                  >
                    {BRAND_CONFIG.contactEmail}
                  </a>
                </>
              ) : null}
              . Validated requests are logged in our governance queue and acted
              on promptly.
            </p>
            <p className="mt-3">
              <Link href="/dashboard" className="font-semibold text-[#40243B] underline">
                Submit a Data Rights or Removal Request in your Dashboard
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
