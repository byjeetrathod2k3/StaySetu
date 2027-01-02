import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getPublishedArticles } from "@/lib/queries";
import { BRAND_CONFIG } from "@/config/brand";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Ahmedabad Accommodation & PG Guides",
  description:
    "Practical local guides on finding PGs, hostels, metro commutes, and deposit safety in Ahmedabad.",
  alternates: { canonical: "/guides" },
  openGraph: {
    title: "Ahmedabad Accommodation & PG Guides",
    description:
      "Practical local guides on finding PGs, hostels, metro commutes, and deposit safety in Ahmedabad.",
    url: "/guides",
  },
};

export default async function GuidesIndexPage() {
  const articles = await getPublishedArticles();

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Ahmedabad Accommodation & PG Guides",
    description:
      "Research-backed guides on PGs, hostels, co-living, metro commutes, and tenant deposit safety in Ahmedabad.",
    url: `${BRAND_CONFIG.siteUrl}/guides`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: articles.map((art, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${BRAND_CONFIG.siteUrl}/guides/${art.slug}`,
        name: art.title,
      })),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${BRAND_CONFIG.siteUrl}/guides` },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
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
      <h1 className="text-3xl font-bold text-[#1c1917]">
        Ahmedabad Accommodation Guides
      </h1>
      <p className="mt-2 text-sm text-[#57534e]">
        Research-backed guides for students and working professionals moving to Ahmedabad.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        {articles.map((art) => (
          <Link
            key={art.id}
            href={`/guides/${art.slug}`}
            className="flex flex-col rounded-xl border border-[#e7e5e4] bg-white p-6 transition-shadow hover:shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#c2410c]">
              <BookOpen className="h-4 w-4" />
              <span className="uppercase">{art.category}</span>
              <span className="text-[#78716c]">· {art.readingTimeMins} min read</span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#1c1917]">{art.title}</h2>
            <p className="mt-2 text-sm text-[#57534e]">{art.excerpt}</p>
            <span className="mt-4 text-xs font-semibold text-[#c2410c]">
              Read article →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
