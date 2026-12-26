import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getAdConfig,
  getArticleBySlug,
  getPublishedArticles,
} from "@/lib/queries";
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

  const title = article.seoTitle || article.title;
  const description = article.metaDescription || article.excerpt;
  const canonical = article.canonicalUrl || `/guides/${article.slug}`;
  const ogImages = article.featuredImageUrl
    ? [{ url: article.featuredImageUrl, alt: article.featuredImageAlt || article.title }]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      publishedTime: new Date(article.publishedAt).toISOString(),
      modifiedTime: new Date(article.updatedAt || article.publishedAt).toISOString(),
      ...(ogImages ? { images: ogImages } : {}),
    },
  };
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return tokens.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href.startsWith("/")) {
        return (
          <Link
            key={idx}
            href={href}
            className="font-semibold text-[#126859] underline decoration-[#126859]/40 underline-offset-2 hover:text-[#40243B]"
          >
            {label}
          </Link>
        );
      }
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#126859] underline underline-offset-2"
        >
          {label}
        </a>
      );
    }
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
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return null;

    if (lines.length === 1 && lines[0].startsWith("### ")) {
      return (
        <h3 key={idx} className="pt-2 text-lg font-bold text-[#40243B]">
          {renderInlineMarkdown(lines[0].slice(4))}
        </h3>
      );
    }
    if (lines.length === 1 && lines[0].startsWith("## ")) {
      return (
        <h2 key={idx} className="pt-3 text-xl font-bold text-[#1c1917]">
          {renderInlineMarkdown(lines[0].slice(3))}
        </h2>
      );
    }
    if (lines.every((l) => l.startsWith("- "))) {
      return (
        <ul key={idx} className="list-disc space-y-2 pl-5 text-[#44403c]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineMarkdown(l.slice(2))}</li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      return (
        <ol key={idx} className="list-decimal space-y-2.5 pl-5 text-[#44403c]">
          {lines.map((l, li) => (
            <li key={li}>{renderInlineMarkdown(l.replace(/^\d+\.\s+/, ""))}</li>
          ))}
        </ol>
      );
    }
    return (
      <p key={idx} className="leading-relaxed text-[#44403c]">
        {renderInlineMarkdown(lines.join(" "))}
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
  const [article, adConfig, allArticles] = await Promise.all([
    getArticleBySlug(slug),
    getAdConfig(),
    getPublishedArticles(),
  ]);
  if (!article) notFound();

  const relatedGuides = allArticles
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);

  const articleAd = adConfig.placements.find(
    (p) => p.slotKey === "guide_article"
  );

  const publishedIso = new Date(article.publishedAt).toISOString();
  const modifiedIso = new Date(
    article.updatedAt || article.publishedAt
  ).toISOString();

  const faqs: Array<{ question: string; answer: string }> = (() => {
    try {
      const parsed = JSON.parse(article.faqJson || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": article.schemaType === "BlogPosting" ? "BlogPosting" : "Article",
    headline: article.title,
    description: article.metaDescription || article.excerpt,
    datePublished: publishedIso,
    dateModified: modifiedIso,
    ...(article.featuredImageUrl
      ? { image: `${BRAND_CONFIG.siteUrl}${article.featuredImageUrl}` }
      : {}),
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

  const faqJsonLd =
    faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        }
      : null;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BRAND_CONFIG.siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Guides",
        item: `${BRAND_CONFIG.siteUrl}/guides`,
      },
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
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}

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
          {formatDateShort(article.updatedAt || article.publishedAt)}
        </div>
        <h1 className="mt-2 text-3xl font-bold leading-tight text-[#1c1917]">
          {article.title}
        </h1>
        <p className="mt-3 text-base text-[#57534e]">{article.excerpt}</p>
        {article.featuredImageUrl && (
          <div className="mt-5 overflow-hidden rounded-xl border border-[#e7e5e4] bg-[#FFFAF1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.featuredImageUrl}
              alt={article.featuredImageAlt || article.title}
              className="h-56 w-full object-cover"
              loading="eager"
            />
          </div>
        )}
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

      {relatedGuides.length > 0 && (
        <section className="mt-10 border-t border-[#e7e5e4] pt-6">
          <h2 className="text-base font-bold text-[#40243B]">
            Related Ahmedabad Guides
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {relatedGuides.map((rg) => (
              <Link
                key={rg.id}
                href={`/guides/${rg.slug}`}
                className="rounded-xl border border-[#e7e5e4] bg-white p-3.5 text-xs transition-colors hover:border-[#40243B]"
              >
                <div className="font-semibold text-[#40243B]">{rg.title}</div>
                <div className="mt-1 text-[#6A5864]">
                  {rg.readingTimeMins} min read →
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-[#e7e5e4] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-bold text-[#1c1917]">Ready to explore stays?</h2>
          <p className="text-xs text-[#57534e]">
            Browse zero-brokerage PGs and hostels across Ahmedabad.
          </p>
        </div>
        <Link
          href="/ahmedabad/pg"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#c2410c] px-4 text-xs font-semibold text-white hover:bg-[#9a3412]"
        >
          Browse Ahmedabad PGs
        </Link>
      </div>
    </article>
  );
}
