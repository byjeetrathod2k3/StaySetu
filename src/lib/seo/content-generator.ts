import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { slugify } from "@/lib/utils";
import { ensureSeoBootstrap } from "./bootstrap";
import { discoverKeywordOpportunities } from "./keyword-engine";
import { evaluateArticleQuality, type FaqEntry } from "./quality";

export interface GeneratedArticleResult {
  articleId: string;
  slug: string;
  title: string;
  status: string;
  isPublished: boolean;
  focusKeyword: string;
  seoScore: number;
  readabilityScore: number;
  originalityScore: number;
  wordCount: number;
  internalLinksRecommended: number;
  qualityIssues: string[];
}

function toTitleCase(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (["pg", "pgs", "sg", "it", "gtu", "iim", "ac"].includes(w.toLowerCase())) {
        return w.toUpperCase();
      }
      if (["in", "for", "and", "of", "to", "with", "near", "vs", "the"].includes(w.toLowerCase())) {
        return w.toLowerCase();
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ")
    .replace(/^[a-z]/, (c) => c.toUpperCase());
}

/**
 * Generates a structured, locally grounded, non-repetitive guide from
 * StaySetu's real Ahmedabad localities, landmarks, and rent bands.
 */
export async function generateDailyContentOpportunity(options?: {
  keywordId?: string;
  actorId?: string | null;
  overrideStatus?: "draft" | "scheduled";
  overrideScheduledAt?: Date;
}): Promise<GeneratedArticleResult> {
  await ensureSeoBootstrap();
  const db = await getDb();

  // Ensure we have keyword opportunities
  let keywords = await db
    .select()
    .from(schema.seoKeywords)
    .orderBy(desc(schema.seoKeywords.opportunityScore));

  if (keywords.length === 0) {
    await discoverKeywordOpportunities({ limit: 15 });
    keywords = await db
      .select()
      .from(schema.seoKeywords)
      .orderBy(desc(schema.seoKeywords.opportunityScore));
  }

  const targetKw = options?.keywordId
    ? keywords.find((k) => k.id === options.keywordId)
    : keywords.find((k) => k.status === "discovered") || keywords[0];

  if (!targetKw) {
    throw new Error("No keyword opportunities available to generate content.");
  }

  const [existingArticles, localities, landmarks, settingsRows] = await Promise.all([
    db.select().from(schema.articles),
    db.select().from(schema.localities),
    db.select().from(schema.landmarks),
    db
      .select()
      .from(schema.seoAutomationSettings)
      .where(eq(schema.seoAutomationSettings.id, "default"))
      .limit(1),
  ]);

  const settings = settingsRows[0];
  const matchedLoc = localities.find((l) =>
    targetKw.primaryKeyword.toLowerCase().includes(l.name.toLowerCase())
  );
  const matchedLandmark = landmarks.find((lm) =>
    targetKw.primaryKeyword.toLowerCase().includes(lm.name.toLowerCase())
  );

  const secondaryKeywords: string[] = (() => {
    try {
      return JSON.parse(targetKw.secondaryKeywords || "[]");
    } catch {
      return [];
    }
  })();

  const relatedQuestions: string[] = (() => {
    try {
      return JSON.parse(targetKw.relatedQuestions || "[]");
    } catch {
      return [];
    }
  })();

  const cleanKwTitle = toTitleCase(targetKw.primaryKeyword);
  const title = `${cleanKwTitle}: Practical Rent, Commute & Verification Guide`;
  let baseSlug = slugify(targetKw.primaryKeyword);
  if (existingArticles.some((a) => a.slug === baseSlug)) {
    baseSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }

  const seoTitle =
    cleanKwTitle.length <= 42
      ? `${cleanKwTitle} | Zero-Brokerage Guide`
      : cleanKwTitle.slice(0, 62);

  const localityLink = matchedLoc
    ? `/ahmedabad/pg/${matchedLoc.slug}`
    : "/ahmedabad/pg";
  const localityLabel = matchedLoc ? `${matchedLoc.name} PG listings` : "Ahmedabad PG directory";
  const rentRangeText =
    matchedLoc?.avgRentMin && matchedLoc?.avgRentMax
      ? `Typical monthly rent in ${matchedLoc.name} ranges between **₹${matchedLoc.avgRentMin.toLocaleString("en-IN")} and ₹${matchedLoc.avgRentMax.toLocaleString("en-IN")}** depending on sharing capacity, AC availability, and meal inclusion.`
      : "Typical twin-sharing PG rents across central Ahmedabad range from **₹6,500 to ₹11,500/month**, while single-occupancy rooms and co-living studios sit higher depending on amenities.";

  const landmarkContext = matchedLandmark
    ? `### Proximity to ${matchedLandmark.name}\n\nLiving near ${matchedLandmark.name} cuts daily auto or BRTS expenses significantly. Check walking distance, morning peak-hour transit, and late-evening street lighting before finalizing a bed.`
    : `### Commute & Transit Access\n\nEvaluate proximity to Ahmedabad Metro stations, AMTS/BRTS corridors, and your primary campus or office hub. Saving 30–40 minutes per day on commute often outweighs a ₹500 difference in monthly rent.`;

  const faqs: FaqEntry[] =
    relatedQuestions.length >= 2
      ? relatedQuestions.slice(0, 4).map((q) => ({
          question: q,
          answer: `On StaySetu, you can filter verified ${matchedLoc ? matchedLoc.name : "Ahmedabad"} accommodations by monthly budget, meal policy, curfew rules, and direct owner contact without brokerage fees.`,
        }))
      : [
          {
            question: `How can I avoid brokerage when searching for ${targetKw.primaryKeyword}?`,
            answer:
              "Use direct-owner platforms like StaySetu where property owners and hostel operators list verified bed availability, security deposits, and house rules transparently.",
          },
          {
            question: "What should I verify before paying a PG security deposit in Ahmedabad?",
            answer:
              "Confirm the exact notice period, electricity meter rate, food menu timings, and get a written receipt or digital agreement before transferring any token amount.",
          },
        ];

  const faqMarkdown = faqs
    .map((f) => `### ${f.question}\n\n${f.answer}`)
    .join("\n\n");

  const content = `Finding the right accommodation for **${targetKw.primaryKeyword}** requires looking beyond headline monthly rent. Students and working professionals moving to Ahmedabad often face hidden electricity surcharges, unclear deposit refund terms, or unexpected broker commissions. This practical guide breaks down what to check, realistic local costs, and how to compare verified options directly.

## Understanding Rent, Deposits & Total Monthly Cost

${rentRangeText}

When comparing options on the [${localityLabel}](${localityLink}) page, always calculate your **all-in monthly cost** rather than base rent alone:

- **Base Bed Rent:** Varies by single, double, or triple sharing and AC vs non-AC rooms.
- **Electricity & Cooling:** Ask whether AC units are billed on a separate sub-meter (common in Ahmedabad summers) or included up to a unit cap.
- **Meals & Tiffin:** Verify if breakfast, lunch, and dinner are included on weekends and public holidays.
- **Security Deposit:** Standard deposits are typically 1 month's rent; avoid paying large unreceipted cash advances.

You can estimate your complete monthly living budget—including food, commute, and utilities—using our [Ahmedabad Cost of Living Calculator](/tools).

## Key Evaluation Checklist for ${targetKw.targetAudience}

Before booking a bed or signing a room-sharing agreement, inspect these operational details in person or via live video walkthrough:

1. **Direct Owner Verification:** Confirm you are speaking with the actual owner or authorized warden—review our [Verification Policy](/verification-policy) and [Tenant Safety Checklist](/safety).
2. **House Rules & Curfew:** Check visitor policies, gate closing times, and biometric or key access for late office shifts.
3. **Wi-Fi & Backup Power:** Essential for remote work, internships, and exam preparation.
4. **Notice Period & Refund Timeline:** Ensure the exit notice (usually 30 days) and deposit refund timeline are stated clearly in writing.

${landmarkContext}

## Comparing PG, Hostels & Shared Flats

If you are deciding between a managed PG, a student hostel, or teaming up with flatmates, explore [Compatible Roommates in Ahmedabad](/roommates) alongside [Girls PGs in Ahmedabad](/ahmedabad/girls-pg) and [Boys PGs in Ahmedabad](/ahmedabad/boys-pg). Managed PGs reduce setup friction (furniture, meals, housekeeping), while shared flats offer greater privacy once you have 1–2 trusted roommates.

## Frequently Asked Questions

${faqMarkdown}

## Next Step: Compare Verified Stays Directly

Skip middlemen and compare verified photos, exact bed availability, and house rules on [${localityLabel}](${localityLink}) or browse the full [Ahmedabad PG & Hostel Directory](/ahmedabad).`;

  const excerpt = `Practical Ahmedabad guide covering ${targetKw.primaryKeyword}: realistic monthly rent, hidden cost checks, commute tips, and direct-owner verification.`;
  const metaDescription = `Explore ${targetKw.primaryKeyword} with zero brokerage. Compare real rent ranges, deposit rules, commute access, and verified listings on StaySetu.`.slice(
    0,
    160
  );

  const featuredImageUrl = matchedLoc
    ? "/images/rooms/pg-double.svg"
    : "/images/rooms/coliving-lounge.svg";
  const featuredImageAlt = `${cleanKwTitle} accommodation guide illustration on StaySetu`;

  const quality = evaluateArticleQuality({
    title,
    seoTitle,
    metaDescription,
    excerpt,
    content,
    focusKeyword: targetKw.primaryKeyword,
    featuredImageAlt,
    faqs,
    existingContents: existingArticles.map((a) => a.content),
  });

  // Determine status strictly according to approval policy or explicit sprint override
  let status: "draft" | "scheduled" | "published" = "draft";
  let isPublished = false;
  let scheduledAt: Date | null = null;

  if (options?.overrideStatus === "scheduled" && options.overrideScheduledAt) {
    status = "scheduled";
    isPublished = false;
    scheduledAt = options.overrideScheduledAt;
  } else if (options?.overrideStatus === "draft") {
    status = "draft";
    isPublished = false;
  } else {
    const mode = settings?.approvalMode || "manual_approval";
    if (mode === "controlled_automation") {
      const passesThresholds =
        quality.seoScore >= (settings?.minSeoScore ?? 75) &&
        quality.readabilityScore >= (settings?.minReadabilityScore ?? 60) &&
        quality.originalityScore >= (settings?.minOriginalityScore ?? 80);

      if (passesThresholds) {
        status = "published";
        isPublished = true;
      }
    } else if (mode === "scheduled_publishing") {
      status = "scheduled";
      isPublished = false;
      scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
  }

  const articleId = newId("art");
  const now = new Date();

  await db.insert(schema.articles).values({
    id: articleId,
    slug: baseSlug,
    title,
    excerpt,
    content,
    category: targetKw.suggestedContentType === "comparison" ? "comparison" : "guide",
    citySlug: "ahmedabad",
    readingTimeMins: quality.readingTimeMins,
    isPublished,
    publishedAt: now,
    status,
    seoTitle,
    metaDescription,
    canonicalUrl: `/guides/${baseSlug}`,
    focusKeyword: targetKw.primaryKeyword,
    secondaryKeywords: JSON.stringify(secondaryKeywords),
    tags: JSON.stringify(["ahmedabad", "zero-brokerage", targetKw.searchIntent]),
    clusterId: targetKw.clusterId,
    authorId: "auth_editorial",
    categoryId: "cat_pg_guides",
    featuredImageUrl,
    featuredImageAlt,
    schemaType: "BlogPosting",
    faqJson: JSON.stringify(faqs),
    internalLinksJson: JSON.stringify([
      { path: localityLink, anchor: localityLabel },
      { path: "/tools", anchor: "Ahmedabad Cost of Living Calculator" },
      { path: "/safety", anchor: "Tenant Safety Checklist" },
    ]),
    seoScore: quality.seoScore,
    readabilityScore: quality.readabilityScore,
    originalityScore: quality.originalityScore,
    wordCount: quality.wordCount,
    generationSource: "daily_engine",
    scheduledAt,
    updatedAt: now,
  });

  // Save initial revision
  await db.insert(schema.articleRevisions).values({
    id: newId("rev"),
    articleId,
    versionNumber: 1,
    title,
    excerpt,
    content,
    seoTitle,
    metaDescription,
    changeSummary: "Initial draft generated by Daily Content Engine",
    editedBy: options?.actorId || null,
  });

  // Update keyword status & target URL
  await db
    .update(schema.seoKeywords)
    .set({
      status: isPublished ? "published" : status === "scheduled" ? "scheduled" : "drafted",
      targetUrl: `/guides/${baseSlug}`,
      updatedAt: now,
    })
    .where(eq(schema.seoKeywords.id, targetKw.id));

  // Recommend internal links from existing guides / hubs to the new guide
  const recLinks = [
    {
      sourcePath: "/ahmedabad",
      targetPath: `/guides/${baseSlug}`,
      anchorText: cleanKwTitle,
      contextSnippet: `Recommended guide for ${targetKw.targetAudience}`,
    },
    {
      sourcePath: localityLink,
      targetPath: `/guides/${baseSlug}`,
      anchorText: `${cleanKwTitle} guide`,
      contextSnippet: `Contextual locality guide`,
    },
  ];
  for (const rl of recLinks) {
    await db.insert(schema.seoInternalLinks).values({
      id: newId("lnk"),
      sourcePath: rl.sourcePath,
      targetPath: rl.targetPath,
      anchorText: rl.anchorText,
      contextSnippet: rl.contextSnippet,
      linkType: "contextual",
      status: "recommended",
      priority: 80,
    });
  }

  return {
    articleId,
    slug: baseSlug,
    title,
    status,
    isPublished,
    focusKeyword: targetKw.primaryKeyword,
    seoScore: quality.seoScore,
    readabilityScore: quality.readabilityScore,
    originalityScore: quality.originalityScore,
    wordCount: quality.wordCount,
    internalLinksRecommended: recLinks.length,
    qualityIssues: quality.issues,
  };
}
