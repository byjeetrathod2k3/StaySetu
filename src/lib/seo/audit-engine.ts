import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { isIndexableLocalityPage } from "@/lib/seo-index";
import { countWords, extractInternalLinksFromMarkdown } from "./quality";
import { ensureSeoBootstrap } from "./bootstrap";

export interface AuditFinding {
  id: string;
  severity: "critical" | "warning" | "info";
  category:
    | "metadata"
    | "thin_content"
    | "cannibalization"
    | "orphan_page"
    | "internal_linking"
    | "image_seo"
    | "technical"
    | "schema";
  path: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface AuditReport {
  snapshotId: string;
  overallScore: number;
  totalUrls: number;
  indexableUrls: number;
  issuesCount: number;
  criticalCount: number;
  warningCount: number;
  findings: AuditFinding[];
  createdAt: string;
}

export async function runLiveSeoAudit(actorId?: string | null): Promise<AuditReport> {
  await ensureSeoBootstrap();
  const db = await getDb();

  const [articles, localities, landmarks, props, pages, clusters, internalLinks, redirects] =
    await Promise.all([
      db.select().from(schema.articles).orderBy(desc(schema.articles.publishedAt)),
      db.select().from(schema.localities),
      db.select().from(schema.landmarks),
      db
        .select({
          id: schema.properties.id,
          slug: schema.properties.slug,
          title: schema.properties.title,
          localityId: schema.properties.localityId,
          description: schema.properties.description,
          images: schema.properties.images,
          status: schema.properties.status,
          isDemo: schema.properties.isDemo,
        })
        .from(schema.properties)
        .where(eq(schema.properties.status, "published")),
      db.select().from(schema.seoPages),
      db.select().from(schema.seoClusters),
      db.select().from(schema.seoInternalLinks),
      db.select().from(schema.seoRedirects),
    ]);

  const findings: AuditFinding[] = [];
  const publishedProps = props.filter((p) => !p.isDemo);
  const propCountByLocality = new Map<string, number>();
  for (const p of publishedProps) {
    propCountByLocality.set(p.localityId, (propCountByLocality.get(p.localityId) || 0) + 1);
  }

  let indexableLocalityCount = 0;
  for (const loc of localities) {
    const count = propCountByLocality.get(loc.id) || 0;
    const indexable = isIndexableLocalityPage(count, Boolean(loc.description));
    if (indexable) {
      indexableLocalityCount++;
    } else {
      findings.push({
        id: newId("fnd"),
        severity: "info",
        category: "thin_content",
        path: `/ahmedabad/pg/${loc.slug}`,
        title: `Thin locality page (${loc.name}) excluded from sitemap`,
        description: `0 published non-demo listings and no locality description; currently set to noindex, follow.`,
        recommendation: `Add a rich locality description and onboard verified PGs in ${loc.name} to unlock indexability.`,
      });
    }
  }

  // Check properties for missing descriptions or images
  for (const prop of publishedProps) {
    if (prop.description.trim().length < 60) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "thin_content",
        path: `/property/${prop.slug}`,
        title: `Short property description on "${prop.title}"`,
        description: `Description is only ${prop.description.trim().length} characters.`,
        recommendation: "Expand description with transit landmarks, meal policy, and room highlights (120+ chars).",
      });
    }
    try {
      const imgs = JSON.parse(prop.images || "[]") as unknown[];
      if (!Array.isArray(imgs) || imgs.length === 0) {
        findings.push({
          id: newId("fnd"),
          severity: "warning",
          category: "image_seo",
          path: `/property/${prop.slug}`,
          title: `No property photos on "${prop.title}"`,
          description: "Listings without photos have lower CTR and weaker LodgingBusiness schema.",
          recommendation: "Upload at least 2 verified room/building photos with descriptive alt text.",
        });
      }
    } catch {
      // ignore malformed JSON
    }
  }

  // Check articles for SEO metadata, focus keyword cannibalization, internal links, and image alt
  const focusKeywordMap = new Map<string, string[]>();
  const inboundGuideTargets = new Set<string>();

  for (const art of articles) {
    for (const link of extractInternalLinksFromMarkdown(art.content)) {
      inboundGuideTargets.add(link);
    }
  }
  for (const il of internalLinks) {
    if (il.status === "applied") {
      inboundGuideTargets.add(il.targetPath);
    }
  }

  for (const art of articles) {
    const path = `/guides/${art.slug}`;
    const words = countWords(art.content);

    if (!art.seoTitle || art.seoTitle.length < 30 || art.seoTitle.length > 65) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "metadata",
        path,
        title: `Suboptimal SEO title on "${art.title}"`,
        description: `SEO title is ${art.seoTitle ? `${art.seoTitle.length} chars` : "not set (falling back to H1)"}.`,
        recommendation: "Set a dedicated SEO title between 35 and 60 characters.",
      });
    }

    if (!art.metaDescription || art.metaDescription.length < 110) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "metadata",
        path,
        title: `Missing or short meta description on "${art.title}"`,
        description: "Articles without a tailored 120–160 char meta description lose SERP CTR.",
        recommendation: "Write a compelling meta description with primary intent and CTA.",
      });
    }

    if (!art.focusKeyword) {
      findings.push({
        id: newId("fnd"),
        severity: "info",
        category: "metadata",
        path,
        title: `No focus keyword assigned to "${art.title}"`,
        description: "Assigning a focus keyword enables cannibalization and cluster tracking.",
        recommendation: "Assign a primary keyword from the Keyword Research Engine.",
      });
    } else {
      const kw = art.focusKeyword.trim().toLowerCase();
      const list = focusKeywordMap.get(kw) || [];
      list.push(path);
      focusKeywordMap.set(kw, list);
    }

    if (art.featuredImageUrl && !art.featuredImageAlt) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "image_seo",
        path,
        title: `Missing featured image alt text on "${art.title}"`,
        description: "Featured image has no alt attribute.",
        recommendation: "Add descriptive, keyword-relevant alt text for accessibility and image search.",
      });
    }

    if (words < 350 && art.isPublished) {
      findings.push({
        id: newId("fnd"),
        severity: "critical",
        category: "thin_content",
        path,
        title: `Thin published guide (${words} words): "${art.title}"`,
        description: "Published articles under 350 words risk low helpfulness and poor rankings.",
        recommendation: "Expand with actionable local examples, tables, or FAQs (target 700+ words).",
      });
    }

    const outLinks = extractInternalLinksFromMarkdown(art.content);
    if (outLinks.length < 2) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "internal_linking",
        path,
        title: `Low outbound internal links (${outLinks.length}) on "${art.title}"`,
        description: "Articles should link contextually to relevant locality hubs, tools, or pillar guides.",
        recommendation: "Add 2–4 contextual internal links to strengthen topic cluster authority.",
      });
    }

    if (art.isPublished && !inboundGuideTargets.has(path) && articles.length > 1) {
      findings.push({
        id: newId("fnd"),
        severity: "info",
        category: "orphan_page",
        path,
        title: `Potential orphan guide: "${art.title}"`,
        description: "No other guide markdown or applied internal link currently points to this article.",
        recommendation: "Link to this guide from a related cluster article or pillar page.",
      });
    }
  }

  // Keyword cannibalization check
  for (const [kw, paths] of focusKeywordMap.entries()) {
    if (paths.length > 1) {
      findings.push({
        id: newId("fnd"),
        severity: "critical",
        category: "cannibalization",
        path: paths[0],
        title: `Keyword cannibalization detected for "${kw}"`,
        description: `${paths.length} articles target the same focus keyword: ${paths.join(", ")}.`,
        recommendation: "Consolidate overlapping articles or differentiate search intent and canonicalize.",
      });
    }
  }

  // Check clusters without published articles
  for (const cluster of clusters) {
    const count = articles.filter((a) => a.clusterId === cluster.id && a.isPublished).length;
    if (count === 0) {
      findings.push({
        id: newId("fnd"),
        severity: "info",
        category: "internal_linking",
        path: cluster.pillarUrl,
        title: `Topic cluster "${cluster.name}" has 0 supporting articles`,
        description: "Topical authority requires supporting educational and comparison guides linked to the pillar.",
        recommendation: "Generate or assign supporting guides to this cluster.",
      });
    }
  }

  // Check landing page SEO overrides
  for (const pg of pages) {
    if (!pg.seoTitle || !pg.metaDescription) {
      findings.push({
        id: newId("fnd"),
        severity: "warning",
        category: "metadata",
        path: pg.path,
        title: `Incomplete SEO page configuration for ${pg.path}`,
        description: "SEO title or meta description is empty in Landing Page SEO manager.",
        recommendation: "Complete SEO metadata and FAQ schema entries in Admin > SEO > Landing Pages.",
      });
    }
  }

  // Check inactive redirects
  const inactiveRedirects = redirects.filter((r) => !r.isActive);
  if (inactiveRedirects.length > 0) {
    findings.push({
      id: newId("fnd"),
      severity: "info",
      category: "technical",
      path: "/admin",
      title: `${inactiveRedirects.length} inactive SEO redirect rule(s)`,
      description: "Inactive rules in seo_redirects are not forwarding traffic.",
      recommendation: "Review and remove obsolete redirect rules or activate required 301s.",
    });
  }

  const criticalCount = findings.filter((f) => f.severity === "critical").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  const infoCount = findings.filter((f) => f.severity === "info").length;

  const totalUrls =
    14 + // core static/category hubs
    localities.length +
    landmarks.length +
    publishedProps.length +
    articles.length;
  const indexableUrls =
    14 +
    indexableLocalityCount +
    landmarks.length +
    publishedProps.length +
    articles.filter((a) => a.isPublished).length;

  const overallScore = Math.max(
    35,
    Math.min(100, 100 - criticalCount * 10 - warningCount * 3 - Math.floor(infoCount * 0.5))
  );

  const snapshotId = newId("audsnap");
  await db.insert(schema.seoAuditSnapshots).values({
    id: snapshotId,
    overallScore,
    totalUrls,
    indexableUrls,
    issuesCount: findings.length,
    criticalCount,
    warningCount,
    findingsJson: JSON.stringify(findings),
    createdBy: actorId || null,
  });

  return {
    snapshotId,
    overallScore,
    totalUrls,
    indexableUrls,
    issuesCount: findings.length,
    criticalCount,
    warningCount,
    findings,
    createdAt: new Date().toISOString(),
  };
}

export async function scanAndRecommendInternalLinks(): Promise<{
  createdCount: number;
  totalLinks: number;
}> {
  await ensureSeoBootstrap();
  const db = await getDb();
  const [articles, localities, existingLinks] = await Promise.all([
    db.select().from(schema.articles),
    db.select().from(schema.localities),
    db.select().from(schema.seoInternalLinks),
  ]);

  const existingPairs = new Set(
    existingLinks.map((l) => `${l.sourcePath}->${l.targetPath}`)
  );

  let createdCount = 0;
  for (const art of articles) {
    const sourcePath = `/guides/${art.slug}`;
    const bodyLower = art.content.toLowerCase();
    const currentLinks = new Set(extractInternalLinksFromMarkdown(art.content));

    // Recommend locality links when locality name is mentioned in guide body
    for (const loc of localities) {
      const targetPath = `/ahmedabad/pg/${loc.slug}`;
      const pairKey = `${sourcePath}->${targetPath}`;
      if (
        bodyLower.includes(loc.name.toLowerCase()) &&
        !currentLinks.has(targetPath) &&
        !existingPairs.has(pairKey)
      ) {
        existingPairs.add(pairKey);
        await db.insert(schema.seoInternalLinks).values({
          id: newId("lnk"),
          sourcePath,
          targetPath,
          anchorText: `PGs in ${loc.name}`,
          contextSnippet: `Article mentions "${loc.name}" without linking to ${targetPath}.`,
          linkType: "contextual",
          status: "recommended",
          priority: loc.isPopular ? 85 : 65,
        });
        createdCount++;
      }
    }

    // Recommend core tool/safety links when relevant terms appear
    const utilityRules = [
      { term: "deposit", target: "/safety", anchor: "PG Security & Deposit Checklist" },
      { term: "budget", target: "/tools", anchor: "Ahmedabad Cost of Living Calculator" },
      { term: "roommate", target: "/roommates", anchor: "Find Compatible Roommates in Ahmedabad" },
    ];
    for (const rule of utilityRules) {
      const pairKey = `${sourcePath}->${rule.target}`;
      if (
        bodyLower.includes(rule.term) &&
        !currentLinks.has(rule.target) &&
        !existingPairs.has(pairKey)
      ) {
        existingPairs.add(pairKey);
        await db.insert(schema.seoInternalLinks).values({
          id: newId("lnk"),
          sourcePath,
          targetPath: rule.target,
          anchorText: rule.anchor,
          contextSnippet: `Article discusses "${rule.term}" without linking to ${rule.target}.`,
          linkType: "contextual",
          status: "recommended",
          priority: 75,
        });
        createdCount++;
      }
    }
  }

  return { createdCount, totalLinks: existingLinks.length + createdCount };
}
