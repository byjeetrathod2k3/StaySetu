import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

process.env.PGLITE_DATA_DIR = ":memory:";

import { getDb, schema } from "@/db";
import { ensureSeoBootstrap } from "@/lib/seo/bootstrap";
import {
  computeOriginalityScore,
  evaluateArticleQuality,
} from "@/lib/seo/quality";
import { discoverKeywordOpportunities } from "@/lib/seo/keyword-engine";
import { generateDailyContentOpportunity } from "@/lib/seo/content-generator";
import { runLiveSeoAudit } from "@/lib/seo/audit-engine";
import { executeSeoJob, scheduleTenDaySeoSprint } from "@/lib/seo/scheduler";
import { getIntegrationStatuses } from "@/lib/seo/integrations";

describe("Dynamic SEO Growth Engine & Daily Content System", () => {
  beforeAll(async () => {
    await ensureSeoBootstrap();
  }, 30000);

  it("bootstraps default SEO settings with manual_approval policy", async () => {
    await ensureSeoBootstrap();
    const db = await getDb();
    const settings = await db
      .select()
      .from(schema.seoAutomationSettings)
      .where(eq(schema.seoAutomationSettings.id, "default"))
      .limit(1);

    expect(settings.length).toBe(1);
    expect(settings[0].approvalMode).toBe("manual_approval");
    expect(settings[0].timezone).toBe("Asia/Kolkata");
  });

  it("evaluates article SEO, readability, and originality accurately", () => {
    const sample = `Finding a PG in Navrangpura requires checking deposit terms and electricity rates.

## Rent & Deposit Breakdown

Typical rent in Navrangpura ranges from ₹7,000 to ₹11,500 per month depending on sharing capacity. Explore [Navrangpura PGs](/ahmedabad/pg/navrangpura) or calculate costs with our [Cost of Living Tool](/tools).

## Safety & Verification Checklist

Always verify owner identity and review the [Tenant Safety Checklist](/safety) before paying a deposit.

## Commute & Transit

Walkability to Gujarat University and BRTS corridors makes Navrangpura ideal for students.`;

    const quality = evaluateArticleQuality({
      title: "PG in Navrangpura Ahmedabad: Complete Rent & Safety Guide",
      seoTitle: "PG in Navrangpura Ahmedabad | Rent & Safety Guide",
      metaDescription:
        "Compare zero-brokerage PGs in Navrangpura, Ahmedabad with transparent monthly rent ranges, meal policies, and owner verification checks.",
      excerpt: "Complete guide to PGs in Navrangpura.",
      content: sample,
      focusKeyword: "pg in navrangpura",
      featuredImageAlt: "PG in Navrangpura Ahmedabad guide",
      faqs: [
        { question: "What is average PG rent?", answer: "Around ₹7,000 to ₹11,500." },
        { question: "Are meals included?", answer: "Most PGs include 2-3 meals." },
      ],
      existingContents: ["Unrelated content about GIFT City commute and Chandkheda hostels."],
    });

    expect(quality.wordCount).toBeGreaterThanOrEqual(80);
    expect(quality.h2Count).toBe(3);
    expect(quality.internalLinkCount).toBe(3);
    expect(quality.seoScore).toBeGreaterThanOrEqual(75);
    expect(quality.originalityScore).toBeGreaterThanOrEqual(90);

    const dupScore = computeOriginalityScore(sample, [sample]);
    expect(dupScore).toBe(0);
  });

  it("discovers real keyword opportunities without fabricating search volumes", async () => {
    const res = await discoverKeywordOpportunities({ limit: 10 });
    expect(res.discoveredCount).toBeGreaterThan(0);
    expect(res.newKeywords[0].primaryKeyword.length).toBeGreaterThan(5);

    const db = await getDb();
    const rows = await db.select().from(schema.seoKeywords).limit(10);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.verifiedMetrics).toBe(false);
      expect(r.searchVolume).toBeNull();
    }
  });

  it("generates a daily content draft under manual_approval and records revision & internal links", async () => {
    const gen = await generateDailyContentOpportunity();
    expect(gen.status).toBe("draft");
    expect(gen.isPublished).toBe(false);
    expect(gen.seoScore).toBeGreaterThanOrEqual(75);
    expect(gen.originalityScore).toBeGreaterThanOrEqual(70);
    expect(gen.internalLinksRecommended).toBeGreaterThanOrEqual(2);

    const db = await getDb();
    const revs = await db
      .select()
      .from(schema.articleRevisions)
      .where(eq(schema.articleRevisions.articleId, gen.articleId));
    expect(revs.length).toBe(1);
    expect(revs[0].versionNumber).toBe(1);
  });

  it("runs a live SEO audit and stores an audit snapshot", async () => {
    const report = await runLiveSeoAudit();
    expect(report.overallScore).toBeGreaterThan(0);
    expect(report.totalUrls).toBeGreaterThan(10);
    expect(Array.isArray(report.findings)).toBe(true);
  });

  it("executes daily_pipeline job and deduplicates same-day cron runs", async () => {
    const first = await executeSeoJob("daily_pipeline", { triggerSource: "cron" });
    expect(first.status).toBe("completed");

    const second = await executeSeoJob("daily_pipeline", { triggerSource: "cron" });
    expect(second.status).toBe("completed");
    expect(second.details.deduplicated).toBe(true);
  });

  it("reports external API integration status honestly", () => {
    const statuses = getIntegrationStatuses();
    expect(statuses.length).toBe(4);
    expect(statuses.map((s) => s.key)).toEqual(["gsc", "ga4", "pagespeed", "bing"]);
  });

  it("schedules 10 days of SEO guides across consecutive days", async () => {
    const sprint = await scheduleTenDaySeoSprint();
    expect(sprint.scheduledCount).toBe(10);
    expect(sprint.articles.length).toBe(10);
    const uniqueDates = new Set(sprint.articles.map((a) => a.scheduledFor.slice(0, 10)));
    expect(uniqueDates.size).toBe(10);
  });
});
