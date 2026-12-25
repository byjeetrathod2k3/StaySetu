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

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#1c1917]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderGuideContent(markdown: string): React.ReactNode[] {
  const blocks = markdown.trim().split(/\n\s*\n/);
  return blocks.map((block, idx) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    if (lines.length === 1 && lines[0].startsWith("### ")) {
      return (
        <h3 key={idx} className="pt-2 text-lg font-bold text-[#40243B]">
          {renderInlineBold(lines[0].slice(4))}
        </h3>
      );
    }
    if (lines.length === 1 && lines[0].startsWith("## ")) {
      return (
        <h2 key={idx} className="pt-3 text-xl font-bold text-[#1c1917]">
          {renderInlineBold(lines[0].slice(3))}
        </h2>
      );
    }
    if (lines.every((l) => l.startsWith("- "))) {
      return (
        <ul key={idx} className="list-disc space-y-2 pl-5 text-[#44403c]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineBold(l.slice(2))}</li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      return (
        <ol key={idx} className="list-decimal space-y-2.5 pl-5 text-[#44403c]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineBold(l.replace(/^\d+\.\s+/, ""))}</li>
          ))}
        </ol>
      );
    }
    return (
      <p key={idx} className="leading-relaxed text-[#44403c]">
        {renderInlineBold(lines.join(" "))}
      </p>
    );
  });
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

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${BRAND_CONFIG.siteUrl}/guides` },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: `${BRAND_CONFIG.siteUrl}/guides/${article.slug}`,
      },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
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

      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#1c1917]">
        {renderGuideContent(article.content)}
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
