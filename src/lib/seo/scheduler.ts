import { and, desc, eq, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { ensureSeoBootstrap } from "./bootstrap";
import { discoverKeywordOpportunities } from "./keyword-engine";
import { generateDailyContentOpportunity } from "./content-generator";
import { runLiveSeoAudit } from "./audit-engine";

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
      revalidatePath("/guides");
      revalidatePath("/sitemap.xml");
      revalidatePath("/llms.txt");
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
      itemsProcessed = kw.discoveredCount + publishedScheduled + 1;
      summary = `Daily pipeline: +${kw.discoveredCount} keywords, ${publishedScheduled} scheduled published, generated "${gen.title}" (${gen.status}).`;
      details = {
        discoveredKeywords: kw.discoveredCount,
        publishedScheduled,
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
