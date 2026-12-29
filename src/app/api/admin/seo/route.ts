import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { newId } from "@/lib/crypto";
import { slugify } from "@/lib/utils";
import { ensureSeoBootstrap } from "@/lib/seo/bootstrap";
import { runLiveSeoAudit, scanAndRecommendInternalLinks } from "@/lib/seo/audit-engine";
import { discoverKeywordOpportunities } from "@/lib/seo/keyword-engine";
import { generateDailyContentOpportunity } from "@/lib/seo/content-generator";
import { evaluateArticleQuality } from "@/lib/seo/quality";
import {
  getIntegrationStatuses,
  runLivePageSpeedCheck,
  syncSearchConsoleMetrics,
} from "@/lib/seo/integrations";
import {
  executeSeoJob,
  scheduleTenDaySeoSprint,
  type SeoJobType,
} from "@/lib/seo/scheduler";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:seo")) {
    return NextResponse.json({ error: "SEO admin permission required" }, { status: 403 });
  }

  try {
    const started = Date.now();
    await ensureSeoBootstrap();
    const db = await getDb();

    const [
      articles,
      revisions,
      keywords,
      clusters,
      authors,
    ] = await Promise.all([
      db.select().from(schema.articles).orderBy(desc(schema.articles.updatedAt)),
      db
        .select({
          id: schema.articleRevisions.id,
          articleId: schema.articleRevisions.articleId,
          versionNumber: schema.articleRevisions.versionNumber,
          title: schema.articleRevisions.title,
          changeSummary: schema.articleRevisions.changeSummary,
          createdAt: schema.articleRevisions.createdAt,
        })
        .from(schema.articleRevisions)
        .orderBy(desc(schema.articleRevisions.createdAt))
        .limit(100),
      db.select().from(schema.seoKeywords).orderBy(desc(schema.seoKeywords.opportunityScore)).limit(200),
      db.select().from(schema.seoClusters).orderBy(schema.seoClusters.name),
      db.select().from(schema.seoAuthors).orderBy(schema.seoAuthors.name),
    ]);

    const [
      categories,
      pages,
      competitors,
      internalLinks,
      audits,
    ] = await Promise.all([
      db.select().from(schema.seoCategories).orderBy(schema.seoCategories.displayOrder),
      db.select().from(schema.seoPages).orderBy(schema.seoPages.path),
      db.select().from(schema.seoCompetitors).orderBy(desc(schema.seoCompetitors.createdAt)),
      db.select().from(schema.seoInternalLinks).orderBy(desc(schema.seoInternalLinks.priority)).limit(150),
      db.select().from(schema.seoAuditSnapshots).orderBy(desc(schema.seoAuditSnapshots.createdAt)).limit(15),
    ]);

    const [
      searchMetrics,
      settings,
      jobRuns,
      redirects,
      analytics,
    ] = await Promise.all([
      db.select().from(schema.seoSearchMetrics).orderBy(desc(schema.seoSearchMetrics.metricDate)).limit(100),
      db.select().from(schema.seoAutomationSettings).where(eq(schema.seoAutomationSettings.id, "default")).limit(1),
      db.select().from(schema.seoJobRuns).orderBy(desc(schema.seoJobRuns.startedAt)).limit(30),
      db.select().from(schema.seoRedirects).orderBy(desc(schema.seoRedirects.createdAt)).catch(() => []),
      db.select().from(schema.analyticsEvents).orderBy(desc(schema.analyticsEvents.createdAt)).limit(200).catch(() => []),
    ]);

    return NextResponse.json(
      {
        articles,
        revisions,
        keywords,
        clusters,
        authors,
        categories,
        pages,
        competitors,
        internalLinks,
        audits,
        searchMetrics,
        automationSettings: settings[0] || null,
        jobRuns,
        redirects,
        integrations: getIntegrationStatuses(),
        onSiteAnalytics: {
          totalEvents: analytics.length,
          guideViews: analytics.filter((e) => e.path?.startsWith("/guides")).length,
          searchEvents: analytics.filter((e) => e.eventType === "search").length,
          inquiryEvents: analytics.filter((e) => e.eventType === "inquiry").length,
        },
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
          "X-SEO-Engine-Ms": String(Date.now() - started),
        },
      }
    );
  } catch (err) {
    const baseMsg = err instanceof Error ? err.message : "Failed to load SEO workspace";
    const causeMsg =
      err instanceof Error && err.cause instanceof Error ? ` | Cause: ${err.cause.message}` : "";
    return NextResponse.json({ error: `${baseMsg}${causeMsg}` }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:seo")) {
    return NextResponse.json({ error: "SEO admin permission required" }, { status: 403 });
  }

  try {
    await ensureSeoBootstrap();
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");
    const db = await getDb();

    if (action === "run_audit") {
      const report = await runLiveSeoAudit(user.id);
      return NextResponse.json({ ok: true, report });
    }

    if (action === "scan_internal_links") {
      const result = await scanAndRecommendInternalLinks();
      return NextResponse.json({ ok: true, result });
    }

    if (action === "discover_keywords") {
      const result = await discoverKeywordOpportunities({
        limit: Number(body.limit || 15),
      });
      return NextResponse.json({ ok: true, result });
    }

    if (action === "generate_daily_article") {
      const result = await generateDailyContentOpportunity({
        keywordId: body.keywordId ? String(body.keywordId) : undefined,
        actorId: user.id,
      });
      revalidatePath("/guides");
      revalidatePath("/sitemap.xml");
      return NextResponse.json({ ok: true, result });
    }

    if (action === "run_job") {
      const jobType = String(body.jobType || "daily_pipeline") as SeoJobType;
      const result = await executeSeoJob(jobType, {
        triggerSource: "manual",
        actorId: user.id,
      });
      return NextResponse.json({ ok: true, result });
    }

    if (action === "schedule_10_day_sprint") {
      const result = await scheduleTenDaySeoSprint(user.id);
      return NextResponse.json({ ok: true, result });
    }

    if (action === "save_article") {
      const id = body.id ? String(body.id) : null;
      const title = String(body.title || "").trim();
      const excerpt = String(body.excerpt || "").trim();
      const content = String(body.content || "").trim();
      if (!title || !excerpt || !content) {
        return NextResponse.json(
          { error: "Title, excerpt, and content are required." },
          { status: 400 }
        );
      }

      const allowedStatuses = new Set(["draft", "in_review", "scheduled", "published", "archived"]);
      const rawStatus = String(body.status || "draft");
      const status = allowedStatuses.has(rawStatus) ? rawStatus : "draft";
      const isPublished = status === "published";
      const seoTitle = body.seoTitle ? String(body.seoTitle).trim() : null;
      const metaDescription = body.metaDescription ? String(body.metaDescription).trim() : null;
      const focusKeyword = body.focusKeyword ? String(body.focusKeyword).trim() : null;
      const rawImageUrl = body.featuredImageUrl ? String(body.featuredImageUrl).trim() : "";
      if (rawImageUrl && !rawImageUrl.startsWith("/") && !rawImageUrl.startsWith("https://")) {
        return NextResponse.json(
          { error: "Featured image URL must be a relative path (/) or https:// URL." },
          { status: 400 }
        );
      }
      const featuredImageUrl = rawImageUrl || null;
      const featuredImageAlt = body.featuredImageAlt ? String(body.featuredImageAlt).trim() : null;
      const clusterId = body.clusterId ? String(body.clusterId) : null;
      const authorId = body.authorId ? String(body.authorId) : "auth_editorial";
      const categoryId = body.categoryId ? String(body.categoryId) : "cat_pg_guides";
      const schemaType = String(body.schemaType || "BlogPosting");
      const scheduledAt = body.scheduledAt ? new Date(String(body.scheduledAt)) : null;

      const existingAll = await db.select().from(schema.articles);
      const otherContents = existingAll
        .filter((a) => a.id !== id)
        .map((a) => a.content);

      const quality = evaluateArticleQuality({
        title,
        seoTitle,
        metaDescription,
        excerpt,
        content,
        focusKeyword,
        featuredImageAlt,
        existingContents: otherContents,
      });

      const now = new Date();

      if (id) {
        const existingRevs = await db
          .select()
          .from(schema.articleRevisions)
          .where(eq(schema.articleRevisions.articleId, id));

        await db
          .update(schema.articles)
          .set({
            title,
            excerpt,
            content,
            seoTitle,
            metaDescription,
            focusKeyword,
            featuredImageUrl,
            featuredImageAlt,
            clusterId,
            authorId,
            categoryId,
            schemaType,
            status,
            isPublished,
            scheduledAt,
            readingTimeMins: quality.readingTimeMins,
            seoScore: quality.seoScore,
            readabilityScore: quality.readabilityScore,
            originalityScore: quality.originalityScore,
            wordCount: quality.wordCount,
            ...(isPublished ? { publishedAt: now } : {}),
            updatedAt: now,
          })
          .where(eq(schema.articles.id, id));

        await db.insert(schema.articleRevisions).values({
          id: newId("rev"),
          articleId: id,
          versionNumber: existingRevs.length + 1,
          title,
          excerpt,
          content,
          seoTitle,
          metaDescription,
          changeSummary: String(body.changeSummary || `Updated (${status})`),
          editedBy: user.id,
        });

        const updatedRow = await db
          .select()
          .from(schema.articles)
          .where(eq(schema.articles.id, id))
          .limit(1);

        revalidatePath("/guides");
        if (updatedRow[0]?.slug) revalidatePath(`/guides/${updatedRow[0].slug}`);
        revalidatePath("/sitemap.xml");
        revalidatePath("/llms.txt");

        return NextResponse.json({ ok: true, article: updatedRow[0], quality });
      }

      const baseSlug = slugify(String(body.slug || title));
      const uniqueSlug = existingAll.some((a) => a.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
        : baseSlug;
      const newArticleId = newId("art");

      await db.insert(schema.articles).values({
        id: newArticleId,
        slug: uniqueSlug,
        title,
        excerpt,
        content,
        category: String(body.category || "guide"),
        citySlug: "ahmedabad",
        readingTimeMins: quality.readingTimeMins,
        isPublished,
        publishedAt: now,
        status,
        seoTitle,
        metaDescription,
        canonicalUrl: `/guides/${uniqueSlug}`,
        focusKeyword,
        clusterId,
        authorId,
        categoryId,
        featuredImageUrl,
        featuredImageAlt,
        schemaType,
        scheduledAt,
        seoScore: quality.seoScore,
        readabilityScore: quality.readabilityScore,
        originalityScore: quality.originalityScore,
        wordCount: quality.wordCount,
        generationSource: "manual",
        updatedAt: now,
      });

      await db.insert(schema.articleRevisions).values({
        id: newId("rev"),
        articleId: newArticleId,
        versionNumber: 1,
        title,
        excerpt,
        content,
        seoTitle,
        metaDescription,
        changeSummary: "Initial creation",
        editedBy: user.id,
      });

      revalidatePath("/guides");
      revalidatePath(`/guides/${uniqueSlug}`);
      revalidatePath("/sitemap.xml");
      revalidatePath("/llms.txt");

      return NextResponse.json({ ok: true, id: newArticleId, slug: uniqueSlug, quality });
    }

    if (action === "rollback_revision") {
      const articleId = String(body.articleId || "");
      const revisionId = String(body.revisionId || "");
      const revRows = await db
        .select()
        .from(schema.articleRevisions)
        .where(eq(schema.articleRevisions.id, revisionId))
        .limit(1);
      if (revRows.length === 0) {
        return NextResponse.json({ error: "Revision not found" }, { status: 404 });
      }
      const rev = revRows[0];
      await db
        .update(schema.articles)
        .set({
          title: rev.title,
          excerpt: rev.excerpt,
          content: rev.content,
          seoTitle: rev.seoTitle,
          metaDescription: rev.metaDescription,
          updatedAt: new Date(),
        })
        .where(eq(schema.articles.id, articleId));

      await db.insert(schema.articleRevisions).values({
        id: newId("rev"),
        articleId,
        versionNumber: rev.versionNumber + 1,
        title: rev.title,
        excerpt: rev.excerpt,
        content: rev.content,
        seoTitle: rev.seoTitle,
        metaDescription: rev.metaDescription,
        changeSummary: `Rolled back to v${rev.versionNumber}`,
        editedBy: user.id,
      });
      revalidatePath("/guides");
      return NextResponse.json({ ok: true });
    }

    if (action === "create_keyword") {
      const primaryKeyword = String(body.primaryKeyword || "").trim().toLowerCase();
      if (!primaryKeyword) {
        return NextResponse.json({ error: "Primary keyword is required" }, { status: 400 });
      }
      const id = newId("kw");
      await db.insert(schema.seoKeywords).values({
        id,
        primaryKeyword,
        secondaryKeywords: JSON.stringify(
          String(body.secondaryKeywords || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        searchIntent: String(body.searchIntent || "informational"),
        targetAudience: String(body.targetAudience || "Students & Working Professionals"),
        geoRelevance: String(body.geoRelevance || "Ahmedabad, Gujarat"),
        clusterId: body.clusterId ? String(body.clusterId) : null,
        suggestedContentType: String(body.suggestedContentType || "guide"),
        targetUrl: body.targetUrl ? String(body.targetUrl) : null,
        opportunityScore: Number(body.opportunityScore || 75),
        dataSource: "manual_research",
        verifiedMetrics: false,
      });
      return NextResponse.json({ ok: true, id });
    }

    if (action === "create_cluster") {
      const name = String(body.name || "").trim();
      const pillarTitle = String(body.pillarTitle || "").trim();
      const pillarUrl = String(body.pillarUrl || "/ahmedabad/pg").trim();
      if (!name || !pillarTitle) {
        return NextResponse.json({ error: "Cluster name and pillar title required" }, { status: 400 });
      }
      const id = newId("clu");
      await db.insert(schema.seoClusters).values({
        id,
        slug: slugify(name),
        name,
        pillarTitle,
        pillarUrl,
        description: String(body.description || ""),
        primaryIntent: String(body.primaryIntent || "commercial"),
      });
      return NextResponse.json({ ok: true, id });
    }

    if (action === "save_page_seo") {
      const path = String(body.path || "").trim();
      const title = String(body.title || path).trim();
      if (!path.startsWith("/")) {
        return NextResponse.json({ error: "Path must start with /" }, { status: 400 });
      }
      const existing = await db
        .select()
        .from(schema.seoPages)
        .where(eq(schema.seoPages.path, path))
        .limit(1);

      const values = {
        path,
        pageType: String(body.pageType || "landing"),
        title,
        seoTitle: body.seoTitle ? String(body.seoTitle) : null,
        metaDescription: body.metaDescription ? String(body.metaDescription) : null,
        h1Heading: body.h1Heading ? String(body.h1Heading) : null,
        canonicalUrl: body.canonicalUrl ? String(body.canonicalUrl) : path,
        introContent: body.introContent ? String(body.introContent) : null,
        schemaType: String(body.schemaType || "CollectionPage"),
        indexable: body.indexable !== false,
        updatedAt: new Date(),
      };

      if (existing.length > 0) {
        await db
          .update(schema.seoPages)
          .set(values)
          .where(eq(schema.seoPages.id, existing[0].id));
      } else {
        await db.insert(schema.seoPages).values({ id: newId("page"), ...values });
      }
      revalidatePath(path);
      return NextResponse.json({ ok: true });
    }

    if (action === "create_competitor") {
      const domain = String(body.domain || "").trim().toLowerCase();
      const name = String(body.name || domain).trim();
      if (!domain) {
        return NextResponse.json({ error: "Competitor domain required" }, { status: 400 });
      }
      const id = newId("cmp");
      await db.insert(schema.seoCompetitors).values({
        id,
        domain,
        name,
        focusAreas: JSON.stringify(
          String(body.focusAreas || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        contentGaps: JSON.stringify(
          String(body.contentGaps || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        notes: body.notes ? String(body.notes) : null,
        lastAnalyzedAt: new Date(),
      });
      return NextResponse.json({ ok: true, id });
    }

    if (action === "apply_internal_link") {
      const linkId = String(body.linkId || "");
      await db
        .update(schema.seoInternalLinks)
        .set({ status: String(body.status || "applied") })
        .where(eq(schema.seoInternalLinks.id, linkId));
      return NextResponse.json({ ok: true });
    }

    if (action === "update_automation_settings") {
      const allowedModes = new Set([
        "manual_approval",
        "scheduled_publishing",
        "controlled_automation",
      ]);
      const rawMode = String(body.approvalMode || "manual_approval");
      const approvalMode = allowedModes.has(rawMode) ? rawMode : "manual_approval";
      const clampScore = (val: unknown, fallback: number) =>
        Math.max(0, Math.min(100, Number(val) || fallback));
      const maxAutoPublishPerDay = Math.max(1, Math.min(5, Number(body.maxAutoPublishPerDay) || 1));

      await db
        .update(schema.seoAutomationSettings)
        .set({
          approvalMode,
          timezone: String(body.timezone || "Asia/Kolkata").slice(0, 64),
          publishingFrequency: String(body.publishingFrequency || "daily").slice(0, 32),
          preferredPublishTime: String(body.preferredPublishTime || "09:00").slice(0, 10),
          dailyKeywordDiscovery: Boolean(body.dailyKeywordDiscovery),
          dailyContentGeneration: Boolean(body.dailyContentGeneration),
          weeklyTechnicalAudit: Boolean(body.weeklyTechnicalAudit),
          weeklyInternalLinkAudit: Boolean(body.weeklyInternalLinkAudit),
          monthlyContentRefresh: Boolean(body.monthlyContentRefresh),
          minSeoScore: clampScore(body.minSeoScore, 75),
          minReadabilityScore: clampScore(body.minReadabilityScore, 60),
          minOriginalityScore: clampScore(body.minOriginalityScore, 80),
          maxAutoPublishPerDay,
          updatedAt: new Date(),
        })
        .where(eq(schema.seoAutomationSettings.id, "default"));

      await db
        .insert(schema.auditLogs)
        .values({
          id: newId("aud"),
          actorId: user.id,
          actorRole: user.role,
          action: "seo_automation_settings_updated",
          entityType: "seo_automation_settings",
          entityId: "default",
          details: JSON.stringify({ approvalMode, maxAutoPublishPerDay }),
        })
        .catch(() => {});

      return NextResponse.json({ ok: true });
    }

    if (action === "run_pagespeed") {
      const url = String(body.url || "");
      const result = await runLivePageSpeedCheck(url);
      return NextResponse.json({ ok: result.ok, result });
    }

    if (action === "sync_gsc") {
      const result = await syncSearchConsoleMetrics();
      return NextResponse.json({ ok: result.ok, result });
    }

    return NextResponse.json({ error: "Unsupported SEO action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "SEO API error" },
      { status: 500 }
    );
  }
}
