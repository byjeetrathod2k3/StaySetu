import { and, desc, eq, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { ensureSeoBootstrap } from "./bootstrap";
import { discoverKeywordOpportunities } from "./keyword-engine";
import { generateDailyContentOpportunity } from "./content-generator";
import { runLiveSeoAudit, scanAndRecommendInternalLinks } from "./audit-engine";

export type SeoJobType =
  | "daily_pipeline"
  | "keyword_discovery"
  | "content_generation"
  | "scheduled_publish"
  | "technical_audit";

export async function publishDueScheduledArticles(): Promise<number> {
  const db = await getDb();
  const now = new Date();
  const due = await db
    .select()
    .from(schema.articles)
    .where(
      and(
        eq(schema.articles.status, "scheduled"),
        lte(schema.articles.scheduledAt, now)
      )
    );

  let publishedCount = 0;
  for (const art of due) {
    // Prevent duplicate publish
    if (art.isPublished) continue;
    await db
      .update(schema.articles)
      .set({
        status: "published",
        isPublished: true,
        publishedAt: now,
        updatedAt: now,
      })
      .where(eq(schema.articles.id, art.id));
    publishedCount++;
  }

  if (publishedCount > 0) {
    try {
      revalidatePath("/");
      revalidatePath("/ahmedabad");
      revalidatePath("/guides");
      revalidatePath("/sitemap.xml");
      revalidatePath("/sitemaps/localities.xml");
      revalidatePath("/llms.txt");
      revalidatePath("/llms-full.txt");
    } catch {
      // Ignore outside Next.js request context (e.g., unit tests)
    }
  }
  return publishedCount;
}

export async function executeSeoJob(
  jobType: SeoJobType,
  options?: { triggerSource?: "manual" | "cron"; actorId?: string | null }
): Promise<{
  runId: string;
  status: "completed" | "failed";
  summary: string;
  details: Record<string, unknown>;
}> {
  await ensureSeoBootstrap();
  const db = await getDb();
  const runId = newId("job");
  const startedAt = new Date();
  const triggerSource = options?.triggerSource || "manual";

  // Prevent duplicate concurrent or same-day automated pipeline runs
  if (triggerSource === "cron" && jobType === "daily_pipeline") {
    const todayPrefix = startedAt.toISOString().slice(0, 10);
    const recent = await db
      .select()
      .from(schema.seoJobRuns)
      .where(eq(schema.seoJobRuns.jobType, "daily_pipeline"))
      .orderBy(desc(schema.seoJobRuns.startedAt))
      .limit(5);
    const alreadyRanToday = recent.some(
      (r) =>
        r.status === "completed" &&
        r.startedAt.toISOString().slice(0, 10) === todayPrefix
    );
    if (alreadyRanToday) {
      return {
        runId,
        status: "completed",
        summary: "Skipped duplicate cron run: daily_pipeline already completed today.",
        details: { deduplicated: true },
      };
    }
  }

  try {
    let summary = "";
    let itemsProcessed = 0;
    let details: Record<string, unknown> = {};

    if (jobType === "keyword_discovery") {
      const res = await discoverKeywordOpportunities({ limit: 12 });
      itemsProcessed = res.discoveredCount;
      summary = `Discovered ${res.discoveredCount} new keyword opportunities (${res.totalTracked} total tracked).`;
      details = { ...res, newKeywords: res.newKeywords.map((k) => k.primaryKeyword) };
    } else if (jobType === "content_generation") {
      const gen = await generateDailyContentOpportunity({ actorId: options?.actorId });
      itemsProcessed = 1;
      summary = `Generated "${gen.title}" (${gen.status}, SEO ${gen.seoScore}/100, Originality ${gen.originalityScore}%).`;
      details = { ...gen };
    } else if (jobType === "scheduled_publish") {
      const count = await publishDueScheduledArticles();
      itemsProcessed = count;
      summary = `Published ${count} due scheduled article(s).`;
      details = { publishedCount: count };
    } else if (jobType === "technical_audit") {
      const audit = await runLiveSeoAudit(options?.actorId);
      itemsProcessed = audit.totalUrls;
      summary = `SEO Audit Score ${audit.overallScore}/100 (${audit.criticalCount} critical, ${audit.warningCount} warnings).`;
      details = {
        snapshotId: audit.snapshotId,
        overallScore: audit.overallScore,
        issuesCount: audit.issuesCount,
      };
    } else if (jobType === "daily_pipeline") {
      const kw = await discoverKeywordOpportunities({ limit: 8 });
      const publishedScheduled = await publishDueScheduledArticles();
      const gen = await generateDailyContentOpportunity({ actorId: options?.actorId });
      const linkScan = await scanAndRecommendInternalLinks();

      // Run weekly technical audit if no snapshot exists in the last 7 days
      const latestAudit = await db
        .select({ createdAt: schema.seoAuditSnapshots.createdAt })
        .from(schema.seoAuditSnapshots)
        .orderBy(desc(schema.seoAuditSnapshots.createdAt))
        .limit(1);
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const auditNeeded =
        latestAudit.length === 0 || latestAudit[0].createdAt.getTime() < sevenDaysAgo;
      const weeklyAudit = auditNeeded ? await runLiveSeoAudit(options?.actorId) : null;

      if (gen.isPublished) {
        try {
          revalidatePath("/");
          revalidatePath("/ahmedabad");
          revalidatePath("/guides");
          revalidatePath(`/guides/${gen.slug}`);
          revalidatePath("/sitemap.xml");
          revalidatePath("/sitemaps/properties.xml");
          revalidatePath("/sitemaps/localities.xml");
          revalidatePath("/llms.txt");
          revalidatePath("/llms-full.txt");
        } catch {
          // Ignore outside Next.js request context
        }
        const indexNowKey = process.env.INDEXNOW_KEY?.trim();
        if (indexNowKey) {
          const { submitIndexNowUrls } = await import("./integrations");
          await submitIndexNowUrls([`/guides/${gen.slug}`, "/guides", "/ahmedabad"]).catch(() => {});
        }
      }

      itemsProcessed = kw.discoveredCount + publishedScheduled + 1 + linkScan.createdCount;
      summary = `Daily pipeline: +${kw.discoveredCount} keywords, ${publishedScheduled} scheduled published, generated "${gen.title}" (${gen.status}), +${linkScan.createdCount} internal links${weeklyAudit ? `, audit ${weeklyAudit.overallScore}/100` : ""}.`;
      details = {
        discoveredKeywords: kw.discoveredCount,
        publishedScheduled,
        newInternalLinks: linkScan.createdCount,
        weeklyAuditScore: weeklyAudit?.overallScore ?? null,
        generatedArticle: {
          id: gen.articleId,
          slug: gen.slug,
          status: gen.status,
          seoScore: gen.seoScore,
        },
      };
    }

    await db.insert(schema.seoJobRuns).values({
      id: runId,
      jobType,
      status: "completed",
      triggerSource,
      summary,
      detailsJson: JSON.stringify(details),
      itemsProcessed,
      startedAt,
      completedAt: new Date(),
    });

    return { runId, status: "completed", summary, details };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown job error";
    await db.insert(schema.seoJobRuns).values({
      id: runId,
      jobType,
      status: "failed",
      triggerSource,
      summary: `Failed ${jobType}: ${message}`,
      detailsJson: JSON.stringify({ error: message }),
      itemsProcessed: 0,
      errorMessage: message,
      startedAt,
      completedAt: new Date(),
    });

    return {
      runId,
      status: "failed",
      summary: `Failed ${jobType}: ${message}`,
      details: { error: message },
    };
  }
}

export async function scheduleTenDaySeoSprint(actorId?: string | null): Promise<{
  scheduledCount: number;
  discoveredKeywords: number;
  internalLinksAdded: number;
  articles: Array<{
    articleId: string;
    slug: string;
    title: string;
    scheduledFor: string;
    seoScore: number;
  }>;
}> {
  await ensureSeoBootstrap();
  const db = await getDb();

  // Discover fresh high-intent keywords so we have at least 10 uncovered topics
  const kwRes = await discoverKeywordOpportunities({ limit: 15 });
  const discovered = await db
    .select()
    .from(schema.seoKeywords)
    .where(eq(schema.seoKeywords.status, "discovered"))
    .orderBy(desc(schema.seoKeywords.opportunityScore))
    .limit(10);

  const settings = await db
    .select()
    .from(schema.seoAutomationSettings)
    .where(eq(schema.seoAutomationSettings.id, "default"))
    .limit(1);
  const prefTime = settings[0]?.preferredPublishTime || "09:00";
  const [hourStr, minStr] = prefTime.split(":");
  const hour = Number.isFinite(Number(hourStr)) ? Number(hourStr) : 9;
  const minute = Number.isFinite(Number(minStr)) ? Number(minStr) : 0;

  const scheduledArticles: Array<{
    articleId: string;
    slug: string;
    title: string;
    scheduledFor: string;
    seoScore: number;
  }> = [];

  for (let i = 0; i < Math.min(10, discovered.length); i++) {
    const kw = discovered[i];
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (i + 1));
    targetDate.setHours(hour, minute, 0, 0);

    const gen = await generateDailyContentOpportunity({
      keywordId: kw.id,
      actorId,
      overrideStatus: "scheduled",
      overrideScheduledAt: targetDate,
    });

    scheduledArticles.push({
      articleId: gen.articleId,
      slug: gen.slug,
      title: gen.title,
      scheduledFor: targetDate.toISOString(),
      seoScore: gen.seoScore,
    });
  }

  const linkScan = await scanAndRecommendInternalLinks();

  await db.insert(schema.seoJobRuns).values({
    id: newId("job"),
    jobType: "ten_day_sprint",
    status: "completed",
    triggerSource: "manual",
    summary: `Scheduled ${scheduledArticles.length} SEO guides across the next 10 days (+${kwRes.discoveredCount} keywords, +${linkScan.createdCount} internal links).`,
    detailsJson: JSON.stringify({
      scheduledCount: scheduledArticles.length,
      discoveredKeywords: kwRes.discoveredCount,
      internalLinksAdded: linkScan.createdCount,
    }),
    itemsProcessed: scheduledArticles.length,
    startedAt: new Date(),
    completedAt: new Date(),
  });

  return {
    scheduledCount: scheduledArticles.length,
    discoveredKeywords: kwRes.discoveredCount,
    internalLinksAdded: linkScan.createdCount,
    articles: scheduledArticles,
  };
}
