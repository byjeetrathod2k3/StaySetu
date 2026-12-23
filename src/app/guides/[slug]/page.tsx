import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdConfig, getArticleBySlug } from "@/lib/queries";
import { AdSlot } from "@/components/ads/AdSlot";
import { BRAND_CONFIG } from "@/config/brand";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Guide Not Found" };
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/guides/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt,
      url: `/guides/${article.slug}`,
      publishedTime: new Date(article.publishedAt).toISOString(),
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, adConfig] = await Promise.all([
    getArticleBySlug(slug),
    getAdConfig(),
  ]);
  if (!article) notFound();

  const articleAd = adConfig.placements.find(
    (p) => p.slotKey === "guide_article"
  );

  const publishedIso = new Date(article.publishedAt).toISOString();
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: publishedIso,
    dateModified: publishedIso,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${BRAND_CONFIG.siteUrl}/guides/${article.slug}`,
    },
    author: {
      "@type": "Organization",
      name: `${BRAND_CONFIG.name} Editorial`,
      url: BRAND_CONFIG.siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: BRAND_CONFIG.name,
      url: BRAND_CONFIG.siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${BRAND_CONFIG.siteUrl}/brand/logo-mark.svg`,
      },
    },
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Link
        href="/guides"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534e] hover:text-[#c2410c]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Ahmedabad Guides
      </Link>

      <header className="mt-4 border-b border-[#e7e5e4] pb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#c2410c]">
          {article.category} · {article.readingTimeMins} min read · Updated{" "}
          {formatDateShort(article.publishedAt)}
        </div>
        <h1 className="mt-2 text-3xl font-bold text-[#1c1917] leading-tight">
          {article.title}
        </h1>
        <p className="mt-3 text-base text-[#57534e]">{article.excerpt}</p>
      </header>

      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#1c1917] whitespace-pre-line">
        {article.content}
      </div>

      <AdSlot
        slotKey="guide_article"
        globalEnabled={adConfig.globalEnabled}
        slotEnabled={articleAd?.isEnabled ?? false}
        publisherId={adConfig.publisherId}
        adUnitId={articleAd?.adUnitId}
        minHeightPx={articleAd?.minHeightPx ?? 90}
      />

      <div className="mt-10 rounded-xl border border-[#e7e5e4] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-[#1c1917]">Ready to explore stays?</h2>
          <p className="text-xs text-[#57534e]">
            Browse zero-brokerage PGs and hostels across Ahmedabad.
          </p>
        </div>
        <Link
          href="/search"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#c2410c] px-4 text-xs font-semibold text-white hover:bg-[#9a3412]"
        >
          Search Ahmedabad Stays
        </Link>
      </div>
    </article>
  );
}
