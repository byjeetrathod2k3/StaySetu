import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, MapPin, ShieldCheck, TrainFront } from "lucide-react";
import {
  getAllLandmarks,
  getAllLocalities,
  getPublishedArticles,
  searchProperties,
} from "@/lib/queries";
import { PropertyCard } from "@/components/property/PropertyCard";
import { formatINR } from "@/lib/utils";
import { BRAND_CONFIG } from "@/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ahmedabad PG, Hostels, Co-Living & Flatmates Hub",
  description:
    "Explore verified PGs, student hostels, co-living spaces, and compatible flatmates across 26+ Ahmedabad localities with zero brokerage.",
  alternates: { canonical: "/ahmedabad" },
};

const AEO_FAQS = [
  {
    q: "How much does a PG cost in Ahmedabad?",
    a: "Based on StaySetu's Ahmedabad locality dataset, triple-sharing Non-AC PGs typically start around ₹4,500–₹7,500/month in areas like Chandkheda, Maninagar, and Naranpura, while AC single or double-sharing rooms in Navrangpura, Satellite, Prahlad Nagar, and Bodakdev generally range from ₹8,000–₹17,000/month.",
  },
  {
    q: "Which areas have PGs near Gujarat University?",
    a: "Navrangpura (PIN 380009), Commerce Six Road, Gulbai Tekra, and Vastrapur are the closest neighbourhoods to Gujarat University, CEPT University, and L.D. College of Engineering, with direct Blue Line Metro connectivity.",
  },
  {
    q: "What is included in monthly PG rent?",
    a: "Most PGs in Ahmedabad include a furnished bed, wardrobe, Wi-Fi, housekeeping, and 2–3 daily meals (often pure veg). AC electricity is frequently billed separately via a room sub-meter, and security deposit is typically equal to 1 month's rent.",
  },
  {
    q: "Where can I find rooms without food charges?",
    a: "Working professionals and students who prefer cooking or ordering tiffins can use StaySetu's Private Rooms, Shared Apartments, or Co-Living filters in Prahlad Nagar, Bodakdev, Thaltej, and Bopal.",
  },
  {
    q: "How can working professionals compare accommodation near their offices?",
    a: "Use StaySetu's landmark search (such as SG Highway IT Corridor or Prahlad Nagar Corporate Hub), the side-by-side Property Comparison table, and the free Monthly Cost Calculator under Tools.",
  },
  {
    q: "What should I check before paying a security deposit?",
    a: "Always visit the room in person, verify owner identity, confirm notice period and deposit refund terms in writing, check AC sub-meter rates, and inspect RO water and Wi-Fi speed before transferring any money.",
  },
];

export default async function AhmedabadHubPage() {
  const [props, localities, landmarks, articles] = await Promise.all([
    searchProperties({ limit: 6 }),
    getAllLocalities(),
    getAllLandmarks(),
    getPublishedArticles(),
  ]);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: AEO_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Ahmedabad",
        item: `${BRAND_CONFIG.siteUrl}/ahmedabad`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Header */}
      <header className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#DCE78A] px-3 py-1 text-xs font-bold text-[#40243B]">
          Ahmedabad City Hub · Zero Brokerage
        </div>
        <h1 className="mt-4 text-3xl font-bold text-[#40243B] sm:text-4xl">
          PGs, Hostels, Co-Living &amp; Flatmates in Ahmedabad
        </h1>
        <p className="mt-3 max-w-3xl text-base text-[#6A5864]">
          Explore {localities.length} Ahmedabad neighbourhoods, {landmarks.length} colleges,
          IT hubs, and Metro stations. Compare transparent per-bed rents and connect
          directly with owners.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { href: "/ahmedabad/pg", label: "All PGs" },
            { href: "/ahmedabad/boys-pg", label: "Boys PG" },
            { href: "/ahmedabad/girls-pg", label: "Girls PG" },
            { href: "/ahmedabad/hostels", label: "Hostels" },
            { href: "/ahmedabad/coliving", label: "Co-Living" },
            { href: "/ahmedabad/flatmates", label: "Flatmates" },
            { href: "/ahmedabad/pg-under-6000", label: "PG Under ₹6,000" },
            { href: "/ahmedabad/pg-under-8000", label: "PG Under ₹8,000" },
            { href: "/ahmedabad/pg-under-10000", label: "PG Under ₹10,000" },
          ].map((pill) => (
            <Link
              key={pill.href}
              href={pill.href}
              className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-semibold text-[#40243B] hover:border-[#40243B] hover:bg-[#DCE78A]"
            >
              {pill.label}
            </Link>
          ))}
        </div>
      </header>

      {/* Featured Inventory */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold text-[#40243B]">
            Featured Ahmedabad Accommodations
          </h2>
          <Link href="/search" className="text-sm font-semibold text-[#AE432E] hover:underline">
            Browse all →
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {props.items.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* Localities & Landmarks */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#40243B]">
            <MapPin className="h-5 w-5 text-[#AE432E]" />
            Browse by Ahmedabad Locality
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            {localities.map((l) => (
              <Link
                key={l.id}
                href={`/ahmedabad/pg/${l.slug}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E0D7] px-3 py-2 hover:border-[#40243B]"
              >
                <span className="min-w-0 truncate font-medium text-[#162B2B]">{l.name}</span>
                <span className="shrink-0 font-mono text-[#126859]">
                  {l.avgRentMin ? formatINR(l.avgRentMin) : ""}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E0D7] bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#40243B]">
            <GraduationCap className="h-5 w-5 text-[#126859]" />
            Near Colleges, IT Parks &amp; Metro
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            {landmarks.map((lm) => (
              <Link
                key={lm.id}
                href={`/ahmedabad/pg-near/${lm.slug}`}
                className="flex items-center gap-2 rounded-lg border border-[#E7E0D7] px-3 py-2 hover:border-[#126859]"
              >
                <TrainFront className="h-3.5 w-3.5 shrink-0 text-[#126859]" />
                <span className="truncate font-medium text-[#162B2B]">{lm.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AEO / GEO Authoritative FAQ Section */}
      <section className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#126859]">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-xl font-bold text-[#40243B]">
            Frequently Asked Questions — Ahmedabad PGs &amp; Hostels
          </h2>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {AEO_FAQS.map((faq) => (
            <div key={faq.q} className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#40243B]">{faq.q}</h3>
              <p className="text-sm leading-relaxed text-[#6A5864]">{faq.a}</p>
            </div>
          ))}
        </div>
        {articles.length > 0 && (
          <div className="mt-6 border-t border-[#E7E0D7] pt-4 text-xs text-[#6A5864]">
            Related guides:{" "}
            {articles.map((a, idx) => (
              <React.Fragment key={a.id}>
                {idx > 0 && " · "}
                <Link href={`/guides/${a.slug}`} className="font-semibold text-[#AE432E] hover:underline">
                  {a.title}
                </Link>
              </React.Fragment>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
