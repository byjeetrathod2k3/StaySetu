import React from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAllLocalities, searchProperties } from "@/lib/queries";
import { SearchExperience } from "@/components/search/SearchExperience";
import { AeoFaqSection, type AeoFaqItem } from "@/components/seo/AeoFaqSection";
import { BRAND_CONFIG } from "@/config/brand";

export const dynamic = "force-dynamic";

const CATEGORY_MAP: Record<
  string,
  { title: string; type?: string; gender?: string; maxRent?: number; description: string }
> = {
  pg: {
    title: "PG Accommodations in Ahmedabad",
    type: "pg",
    description:
      "Discover Paying Guest (PG) accommodations in Ahmedabad with transparent monthly rent, food details, and zero brokerage.",
  },
  hostels: {
    title: "Hostels in Ahmedabad",
    type: "hostel",
    description:
      "Explore student and working-professional hostels across Navrangpura, Chandkheda, Satellite, and Paldi in Ahmedabad.",
  },
  coliving: {
    title: "Co-Living Spaces in Ahmedabad",
    type: "coliving",
    description:
      "Modern plug-and-play co-living spaces near SG Highway, Prahlad Nagar, and Bodakdev in Ahmedabad.",
  },
  "rooms-for-rent": {
    title: "Private Rooms for Rent in Ahmedabad",
    type: "private_room",
    description:
      "Find furnished and semi-furnished private rooms for rent directly from owners in Ahmedabad.",
  },
  "shared-apartments": {
    title: "Shared Apartments & Flatshares in Ahmedabad",
    type: "shared_apartment",
    description:
      "Browse 2BHK and 3BHK shared flats in Ahmedabad with zero brokerage.",
  },
  "boys-pg": {
    title: "Boys PG in Ahmedabad",
    type: "pg",
    gender: "boys",
    description:
      "Find Boys PGs in Ahmedabad near Gujarat University, GTU Chandkheda, and SG Highway.",
  },
  "girls-pg": {
    title: "Girls PG in Ahmedabad",
    type: "pg",
    gender: "girls",
    description:
      "Explore safe, warden-supervised Girls PGs in Satellite, Navrangpura, Paldi, and Thaltej.",
  },
  "pg-under-5000": {
    title: "PG & Hostels Under ₹5,000 in Ahmedabad",
    maxRent: 5000,
    description:
      "Budget-friendly PG and hostel beds under ₹5,000/month in Ahmedabad.",
  },
  "pg-under-6000": {
    title: "PG & Hostels Under ₹6,000 in Ahmedabad",
    maxRent: 6000,
    description:
      "Affordable student PGs and hostels under ₹6,000/month in Chandkheda, Sabarmati, and Maninagar.",
  },
  "pg-under-8000": {
    title: "PG & Hostels Under ₹8,000 in Ahmedabad",
    maxRent: 8000,
    description:
      "Value PG accommodations under ₹8,000/month across Navrangpura, Naranpura, and CG Road.",
  },
  "pg-under-10000": {
    title: "PG & Hostels Under ₹10,000 in Ahmedabad",
    maxRent: 10000,
    description:
      "AC and food-included PGs under ₹10,000/month in Ahmedabad.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cfg = CATEGORY_MAP[category];
  if (!cfg) return { title: "Ahmedabad Accommodations" };
  return {
    title: cfg.title,
    description: cfg.description,
    alternates: { canonical: `/ahmedabad/${category}` },
  };
}

export default async function AhmedabadCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (category === "roommates" || category === "flatmates") {
    redirect("/roommates");
  }
  const cfg = CATEGORY_MAP[category];
  if (!cfg) notFound();

  const [result, localities] = await Promise.all([
    searchProperties({ type: cfg.type, gender: cfg.gender, maxRent: cfg.maxRent, limit: 24 }),
    getAllLocalities(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: cfg.title,
    description: cfg.description,
    url: `${BRAND_CONFIG.siteUrl}/ahmedabad/${category}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: result.items.length,
      itemListElement: result.items.slice(0, 12).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${BRAND_CONFIG.siteUrl}/property/${item.slug}`,
        name: item.title,
      })),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
      { "@type": "ListItem", position: 2, name: "Ahmedabad", item: `${BRAND_CONFIG.siteUrl}/ahmedabad` },
      { "@type": "ListItem", position: 3, name: cfg.title, item: `${BRAND_CONFIG.siteUrl}/ahmedabad/${category}` },
    ],
  };

  const faqs: AeoFaqItem[] = [
    {
      question: `How much does ${cfg.title.toLowerCase()} cost per month?`,
      answer: cfg.maxRent
        ? `Listings in this category start under ₹${cfg.maxRent.toLocaleString("en-IN")}/month depending on sharing type (single, double, or triple), AC availability, and meal inclusion.`
        : `Monthly rent typically ranges from ₹5,000 to ₹15,000+ depending on the Ahmedabad locality, room sharing, AC, and whether meals are included.`,
    },
    {
      question: `Is brokerage charged on ${BRAND_CONFIG.name} for ${cfg.title.toLowerCase()}?`,
      answer: `No. ${BRAND_CONFIG.name} is 100% zero-brokerage. Renters connect directly with PG owners, hostel wardens, and co-living operators.`,
    },
    {
      question: `Which Ahmedabad localities are best for ${cfg.title.toLowerCase()}?`,
      answer: `Popular student and professional hubs include Navrangpura, Satellite, Vastrapur, Prahlad Nagar, SG Highway, Chandkheda, Bopal, and Paldi.`,
    },
    {
      question: `Are meals, WiFi, and security deposit details shown upfront?`,
      answer: `Yes. Every StaySetu listing displays security deposit, electricity billing terms, food type (Veg / Veg+Non-Veg), house rules, and available beds before you visit.`,
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SearchExperience
        initialItems={result.items}
        total={result.total}
        page={result.page}
        totalPages={result.totalPages}
        localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
        initialFilters={{
          type: cfg.type,
          gender: cfg.gender,
          maxRent: cfg.maxRent ? String(cfg.maxRent) : undefined,
        }}
        pageTitle={cfg.title}
        pageSubtitle={cfg.description}
      />
      <AeoFaqSection
        heading={`Quick Answers: ${cfg.title}`}
        summary={`${cfg.description} Currently showing ${result.total} active zero-brokerage stay(s) across Ahmedabad.`}
        faqs={faqs}
      />
    </>
  );
}
