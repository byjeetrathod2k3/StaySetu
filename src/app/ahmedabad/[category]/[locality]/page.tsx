import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllLandmarks,
  getAllLocalities,
  searchProperties,
} from "@/lib/queries";
import { SearchExperience } from "@/components/search/SearchExperience";
import { BRAND_CONFIG } from "@/config/brand";
import { isIndexableLocalityPage } from "@/lib/seo-index";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; locality: string }>;
}): Promise<Metadata> {
  const { category, locality } = await params;
  const [localities, landmarks] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
  ]);

  if (category === "pg-near") {
    const lm = landmarks.find((l) => l.slug === locality);
    if (!lm) return { title: "Accommodations Near Landmark" };
    return {
      title: `PGs & Hostels near ${lm.name}, Ahmedabad`,
      description: `Find zero-brokerage PGs, hostels, and rooms near ${lm.name} in Ahmedabad sorted by distance.`,
      alternates: { canonical: `/ahmedabad/pg-near/${lm.slug}` },
    };
  }

  const loc = localities.find((l) => l.slug === locality);
  if (!loc) return { title: "Ahmedabad Accommodations" };
  const gender =
    category === "girls-pg"
      ? "girls"
      : category === "boys-pg"
        ? "boys"
        : undefined;
  const type = ["pg", "boys-pg", "girls-pg"].includes(category) ? "pg" : undefined;
  const countCheck = await searchProperties({
    locality: loc.slug,
    type,
    gender,
    limit: 1,
  });
  const indexable = isIndexableLocalityPage(
    countCheck.total,
    Boolean(loc.description)
  );
  const label =
    category === "girls-pg"
      ? "Girls PG"
      : category === "boys-pg"
        ? "Boys PG"
        : "PG & Hostels";

  return {
    title: `${label} in ${loc.name}, Ahmedabad`,
    description: `Browse ${label.toLowerCase()} in ${loc.name}, Ahmedabad. ${loc.description || ""}`,
    alternates: { canonical: `/ahmedabad/${category}/${loc.slug}` },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function AhmedabadLocalityOrLandmarkPage({
  params,
}: {
  params: Promise<{ category: string; locality: string }>;
}) {
  const { category, locality } = await params;
  const [localities, landmarks] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
  ]);

  if (category === "pg-near") {
    const lm = landmarks.find((l) => l.slug === locality);
    if (!lm) notFound();
    const result = await searchProperties({
      landmark: lm.slug,
      sort: "distance",
      limit: 24,
    });
    const lmTitle = `PGs & Hostels near ${lm.name}`;
    const lmCollectionJsonLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: lmTitle,
      description:
        lm.description ||
        `Browse PGs, hostels, and rooms near ${lm.name} in Ahmedabad sorted by distance.`,
      url: `${BRAND_CONFIG.siteUrl}/ahmedabad/pg-near/${lm.slug}`,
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
    const lmBreadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
        { "@type": "ListItem", position: 2, name: "Ahmedabad", item: `${BRAND_CONFIG.siteUrl}/ahmedabad` },
        { "@type": "ListItem", position: 3, name: lm.name, item: `${BRAND_CONFIG.siteUrl}/ahmedabad/pg-near/${lm.slug}` },
      ],
    };
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(lmCollectionJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(lmBreadcrumbJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <SearchExperience
          initialItems={result.items}
          total={result.total}
          page={result.page}
          totalPages={result.totalPages}
          localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
          initialFilters={{ landmark: lm.slug, sort: "distance" }}
          pageTitle={lmTitle}
          pageSubtitle={lm.description || `Sorted by distance from ${lm.name}, Ahmedabad.`}
        />
      </>
    );
  }

  const loc = localities.find((l) => l.slug === locality);
  if (!loc) notFound();

  const gender =
    category === "girls-pg"
      ? "girls"
      : category === "boys-pg"
        ? "boys"
        : undefined;
  const type = ["pg", "boys-pg", "girls-pg"].includes(category) ? "pg" : undefined;

  const result = await searchProperties({
    locality: loc.slug,
    type,
    gender,
    limit: 24,
  });

  const label =
    category === "girls-pg"
      ? "Girls PG"
      : category === "boys-pg"
        ? "Boys PG"
        : "PG & Hostels";

  const pageTitle = `${label} in ${loc.name}, Ahmedabad`;
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pageTitle,
    description: loc.description || `Browse ${label.toLowerCase()} in ${loc.name}, Ahmedabad.`,
    url: `${BRAND_CONFIG.siteUrl}/ahmedabad/${category}/${loc.slug}`,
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
      { "@type": "ListItem", position: 3, name: label, item: `${BRAND_CONFIG.siteUrl}/ahmedabad/${category}` },
      { "@type": "ListItem", position: 4, name: loc.name, item: `${BRAND_CONFIG.siteUrl}/ahmedabad/${category}/${loc.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c"),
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
        initialFilters={{ locality: loc.slug, type, gender }}
        pageTitle={pageTitle}
        pageSubtitle={loc.description || undefined}
      />
    </>
  );
}
