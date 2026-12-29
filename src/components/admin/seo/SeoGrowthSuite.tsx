"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Compass,
  FileText,
  Globe,
  History,
  Layers,
  Link2,
  Play,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { evaluateArticleQuality } from "@/lib/seo/quality";
import { formatDateShort } from "@/lib/utils";

type SeoTab =
  | "overview"
  | "opportunities"
  | "keywords"
  | "articles"
  | "calendar"
  | "clusters"
  | "pages"
  | "audit"
  | "links"
  | "competitors"
  | "performance"
  | "automation";

interface RedirectItem {
  id: string;
  sourcePath: string;
  targetPath: string;
  statusCode: number;
  isActive: boolean;
}

interface SeoDataPayload {
  articles: Array<{
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    status: string;
    isPublished: boolean;
    seoTitle: string | null;
    metaDescription: string | null;
    focusKeyword: string | null;
    clusterId: string | null;
    authorId: string | null;
    categoryId: string | null;
    featuredImageUrl: string | null;
    featuredImageAlt: string | null;
    schemaType: string;
    seoScore: number;
    readabilityScore: number;
    originalityScore: number;
    wordCount: number;
    generationSource: string;
    scheduledAt: string | null;
    publishedAt: string;
    updatedAt: string;
  }>;
  revisions: Array<{
    id: string;
    articleId: string;
    versionNumber: number;
    title: string;
    changeSummary: string | null;
    createdAt: string;
  }>;
  keywords: Array<{
    id: string;
    primaryKeyword: string;
    secondaryKeywords: string;
    searchIntent: string;
    targetAudience: string;
    geoRelevance: string;
    clusterId: string | null;
    suggestedContentType: string;
    targetUrl: string | null;
    status: string;
    opportunityScore: number;
    searchVolume: number | null;
    difficulty: number | null;
    verifiedMetrics: boolean;
    notes: string | null;
  }>;
  clusters: Array<{
    id: string;
    slug: string;
    name: string;
    pillarTitle: string;
    pillarUrl: string;
    description: string;
    primaryIntent: string;
    status: string;
  }>;
  authors: Array<{ id: string; name: string; roleTitle: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  pages: Array<{
    id: string;
    path: string;
    pageType: string;
    title: string;
    seoTitle: string | null;
    metaDescription: string | null;
    h1Heading: string | null;
    schemaType: string;
    indexable: boolean;
  }>;
  competitors: Array<{
    id: string;
    domain: string;
    name: string;
    focusAreas: string;
    contentGaps: string;
    notes: string | null;
  }>;
  internalLinks: Array<{
    id: string;
    sourcePath: string;
    targetPath: string;
    anchorText: string;
    contextSnippet: string | null;
    status: string;
    priority: number;
  }>;
  audits: Array<{
    id: string;
    overallScore: number;
    totalUrls: number;
    indexableUrls: number;
    issuesCount: number;
    criticalCount: number;
    warningCount: number;
    findingsJson: string;
    createdAt: string;
  }>;
  searchMetrics: Array<{
    id: string;
    source: string;
    metricDate: string;
    pagePath: string;
    query: string | null;
    clicks: number;
    impressions: number;
    ctr: number;
    avgPosition: number;
  }>;
  automationSettings: {
    approvalMode: string;
    timezone: string;
    publishingFrequency: string;
    preferredPublishTime: string;
    dailyKeywordDiscovery: boolean;
    dailyContentGeneration: boolean;
    weeklyTechnicalAudit: boolean;
    weeklyInternalLinkAudit: boolean;
    monthlyContentRefresh: boolean;
    minSeoScore: number;
    minReadabilityScore: number;
    minOriginalityScore: number;
    maxAutoPublishPerDay: number;
  } | null;
  jobRuns: Array<{
    id: string;
    jobType: string;
    status: string;
    triggerSource: string;
    summary: string;
    itemsProcessed: number;
    startedAt: string;
  }>;
  integrations: Array<{
    key: string;
    name: string;
    connected: boolean;
    mode: string;
    missingEnvVars: string[];
    notes: string;
  }>;
  onSiteAnalytics: {
    totalEvents: number;
    guideViews: number;
    searchEvents: number;
    inquiryEvents: number;
  };
}

export function SeoGrowthSuite({
  redirects,
  onAddRedirect,
}: {
  redirects: RedirectItem[];
  onAddRedirect: (sourcePath: string, targetPath: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<SeoTab>("overview");
  const [data, setData] = useState<SeoDataPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Article editor state
  const [editId, setEditId] = useState<string | null>(null);
  const [artTitle, setArtTitle] = useState("");
  const [artExcerpt, setArtExcerpt] = useState("");
  const [artContent, setArtContent] = useState("");
  const [artSeoTitle, setArtSeoTitle] = useState("");
  const [artMetaDesc, setArtMetaDesc] = useState("");
  const [artFocusKw, setArtFocusKw] = useState("");
  const [artStatus, setArtStatus] = useState("draft");
  const [artClusterId, setArtClusterId] = useState("clu_ahmedabad_pg");
  const [artAuthorId, setArtAuthorId] = useState("auth_editorial");
  const [artCategoryId, setArtCategoryId] = useState("cat_pg_guides");
  const [artImageUrl, setArtImageUrl] = useState("/images/rooms/pg-double.svg");
  const [artImageAlt, setArtImageAlt] = useState("");
  const [artScheduledAt, setArtScheduledAt] = useState("");

  // Quick forms
  const [kwInput, setKwInput] = useState("");
  const [kwIntent, setKwIntent] = useState("commercial");
  const [kwUrl, setKwUrl] = useState("");
  const [cluName, setCluName] = useState("");
  const [cluPillarTitle, setCluPillarTitle] = useState("");
  const [cluPillarUrl, setCluPillarUrl] = useState("/ahmedabad/pg");
  const [cmpDomain, setCmpDomain] = useState("");
  const [cmpName, setCmpName] = useState("");
  const [cmpGaps, setCmpGaps] = useState("");
  const [srcRedirect, setSrcRedirect] = useState("");
  const [tgtRedirect, setTgtRedirect] = useState("");
  const [psiUrl, setPsiUrl] = useState("https://staysetu.cypraon.com");
  const [psiResult, setPsiResult] = useState<{
    ok: boolean;
    performanceScore?: number;
    seoScore?: number;
    accessibilityScore?: number;
    lcp?: string;
    cls?: string;
    error?: string;
  } | null>(null);

  // Page SEO edit state
  const [pagePath, setPagePath] = useState("/");
  const [pageSeoTitle, setPageSeoTitle] = useState("");
  const [pageMetaDesc, setPageMetaDesc] = useState("");
  const [pageH1, setPageH1] = useState("");

  // Automation settings form
  const [approvalMode, setApprovalMode] = useState("manual_approval");
  const [kwSearch, setKwSearch] = useState("");
  const [kwIntentFilter, setKwIntentFilter] = useState("all");
  const [artFilter, setArtFilter] = useState("all");

  const liveQuality = useMemo(
    () =>
      evaluateArticleQuality({
        title: artTitle || "Untitled",
        seoTitle: artSeoTitle,
        metaDescription: artMetaDesc,
        excerpt: artExcerpt,
        content: artContent,
        focusKeyword: artFocusKw,
        featuredImageAlt: artImageAlt,
      }),
    [artTitle, artSeoTitle, artMetaDesc, artExcerpt, artContent, artFocusKw, artImageAlt]
  );
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [publishTime, setPublishTime] = useState("09:00");
  const [minSeoScore, setMinSeoScore] = useState(75);
  const [minOriginalityScore, setMinOriginalityScore] = useState(80);

  const loadSeoData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/seo");
      const json = (await res.json().catch(() => ({}))) as SeoDataPayload & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `Failed to load SEO workspace (HTTP ${res.status})`);
      }
      setData(json);
      if (json.automationSettings) {
        setApprovalMode(json.automationSettings.approvalMode);
        setTimezone(json.automationSettings.timezone);
        setPublishTime(json.automationSettings.preferredPublishTime);
        setMinSeoScore(json.automationSettings.minSeoScore);
        setMinOriginalityScore(json.automationSettings.minOriginalityScore);
      }
      if (json.pages.length > 0 && !pageSeoTitle) {
        const first = json.pages[0];
        setPagePath(first.path);
        setPageSeoTitle(first.seoTitle || "");
        setPageMetaDesc(first.metaDescription || "");
        setPageH1(first.h1Heading || "");
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to load SEO data");
    } finally {
      setLoading(false);
    }
  }, [pageSeoTitle]);

  useEffect(() => {
    loadSeoData();
  }, [loadSeoData]);

  async function postAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice(json.error || "Operation failed");
        return null;
      }
      setNotice(successMsg);
      await loadSeoData();
      return json;
    } finally {
      setBusy(false);
    }
  }

  function loadArticleIntoEditor(art: SeoDataPayload["articles"][number]) {
    setEditId(art.id);
    setArtTitle(art.title);
    setArtExcerpt(art.excerpt);
    setArtContent(art.content);
    setArtSeoTitle(art.seoTitle || "");
    setArtMetaDesc(art.metaDescription || "");
    setArtFocusKw(art.focusKeyword || "");
    setArtStatus(art.status || (art.isPublished ? "published" : "draft"));
    setArtClusterId(art.clusterId || "clu_ahmedabad_pg");
    setArtAuthorId(art.authorId || "auth_editorial");
    setArtCategoryId(art.categoryId || "cat_pg_guides");
    setArtImageUrl(art.featuredImageUrl || "/images/rooms/pg-double.svg");
    setArtImageAlt(art.featuredImageAlt || "");
    setArtScheduledAt(art.scheduledAt ? art.scheduledAt.slice(0, 16) : "");
    setTab("articles");
  }

  function resetEditor() {
    setEditId(null);
    setArtTitle("");
    setArtExcerpt("");
    setArtContent("");
    setArtSeoTitle("");
    setArtMetaDesc("");
    setArtFocusKw("");
    setArtStatus("draft");
    setArtImageAlt("");
    setArtScheduledAt("");
  }

  const tabs: { id: SeoTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "SEO Overview", icon: Activity },
    { id: "opportunities", label: "Daily Opportunities", icon: Sparkles },
    { id: "keywords", label: "Keyword Research", icon: Search },
    { id: "articles", label: "Blog & Revisions", icon: FileText },
    { id: "calendar", label: "Content Calendar", icon: Calendar },
    { id: "clusters", label: "Content Clusters", icon: Layers },
    { id: "pages", label: "Landing Pages", icon: Globe },
    { id: "audit", label: "SEO Audit", icon: AlertTriangle },
    { id: "links", label: "Links & Redirects", icon: Link2 },
    { id: "competitors", label: "Competitors", icon: Target },
    { id: "performance", label: "Search Performance", icon: TrendingUp },
    { id: "automation", label: "Automation & APIs", icon: Settings },
  ];

  if (loading && !data) {
    return (
      <div className="rounded-xl border border-[#E7E0D7] bg-white p-8 text-sm text-[#6A5864]">
        Loading Dynamic SEO Growth Engine...
      </div>
    );
  }

  const latestAudit = data?.audits[0];
  const auditFindings: Array<{
    id: string;
    severity: string;
    category: string;
    path: string;
    title: string;
    description: string;
    recommendation: string;
  }> = (() => {
    try {
      return latestAudit ? JSON.parse(latestAudit.findingsJson) : [];
    } catch {
      return [];
    }
  })();

  const publishedCount = data?.articles.filter((a) => a.isPublished).length || 0;
  const draftCount = data?.articles.filter((a) => !a.isPublished).length || 0;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E7E0D7] bg-white p-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#40243B] text-white"
                  : "text-[#6A5864] hover:bg-[#FFFAF1] hover:text-[#40243B]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-[#c5d46b] bg-[#DCE78A]/35 px-4 py-2.5 text-xs font-medium text-[#40243B]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. OVERVIEW */}
      {tab === "overview" && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs font-semibold text-[#6A5864]">SEO Health Score</p>
              <p className="mt-1 text-2xl font-bold text-[#40243B]">
                {latestAudit ? `${latestAudit.overallScore}/100` : "Not Run"}
              </p>
              <p className="mt-1 text-[11px] text-[#6A5864]">
                {latestAudit ? `${latestAudit.criticalCount} critical · ${latestAudit.warningCount} warnings` : "Run baseline audit"}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs font-semibold text-[#6A5864]">Guides & Articles</p>
              <p className="mt-1 text-2xl font-bold text-[#40243B]">{publishedCount}</p>
              <p className="mt-1 text-[11px] text-[#6A5864]">{draftCount} draft / scheduled</p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs font-semibold text-[#6A5864]">Tracked Keywords</p>
              <p className="mt-1 text-2xl font-bold text-[#40243B]">{data.keywords.length}</p>
              <p className="mt-1 text-[11px] text-[#6A5864]">
                {data.keywords.filter((k) => k.status === "discovered").length} ready to write
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs font-semibold text-[#6A5864]">Publishing Mode</p>
              <p className="mt-1 text-lg font-bold capitalize text-[#126859]">
                {approvalMode.replace("_", " ")}
              </p>
              <p className="mt-1 text-[11px] text-[#6A5864]">Timezone: {timezone}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-5">
            <h3 className="text-sm font-bold text-[#40243B]">Growth Engine Actions</h3>
            <p className="mt-1 text-xs text-[#6A5864]">
              Execute real-time discovery, content gap drafting, or technical audits against the live StaySetu database.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  postAction({ action: "run_audit" }, "Live technical & content SEO audit completed.")
                }
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Run Live SEO Audit
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  postAction(
                    { action: "discover_keywords", limit: 15 },
                    "Daily keyword discovery completed."
                  )
                }
              >
                <Search className="mr-1.5 h-3.5 w-3.5" />
                Discover Keywords
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  postAction(
                    { action: "generate_daily_article" },
                    "Daily content opportunity drafted and scored."
                  )
                }
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                Generate Daily Article
              </Button>
              <Button
                size="sm"
                variant="verified"
                disabled={busy}
                onClick={() =>
                  postAction(
                    { action: "run_job", jobType: "daily_pipeline" },
                    "Full daily SEO pipeline executed."
                  )
                }
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Run Daily Pipeline
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  postAction(
                    { action: "schedule_10_day_sprint" },
                    "Scheduled 10 days of SEO guides in Content Calendar."
                  )
                }
              >
                <Calendar className="mr-1.5 h-3.5 w-3.5" />
                Schedule 10-Day Sprint
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-5">
            <h3 className="text-sm font-bold text-[#40243B]">Recent Automation Job Runs</h3>
            {data.jobRuns.length === 0 ? (
              <p className="mt-2 text-xs text-[#6A5864]">No automation runs recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E7E0D7] text-xs">
                {data.jobRuns.slice(0, 6).map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <span className="font-semibold text-[#40243B]">{j.jobType}</span>{" "}
                      <span className="text-[#6A5864]">— {j.summary}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={j.status === "completed" ? "verified" : "danger"}>
                        {j.status}
                      </Badge>
                      <span className="text-[#6A5864]">{formatDateShort(j.startedAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 2. DAILY OPPORTUNITIES */}
      {tab === "opportunities" && data && (
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#40243B]">
                Daily Content & Keyword Opportunities
              </h3>
              <p className="text-xs text-[#6A5864]">
                Prioritized from Ahmedabad localities, landmarks, and on-site search gaps.
              </p>
            </div>
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                postAction({ action: "discover_keywords", limit: 15 }, "Refreshed daily opportunities.")
              }
            >
              Refresh Opportunities
            </Button>
          </div>
          <div className="divide-y divide-[#E7E0D7]">
            {data.keywords
              .filter((k) => k.status === "discovered")
              .slice(0, 15)
              .map((kw) => (
                <div key={kw.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#40243B]">
                        {kw.primaryKeyword}
                      </span>
                      <Badge variant="outline">{kw.searchIntent}</Badge>
                      <Badge variant="verified">Score {kw.opportunityScore}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#6A5864]">
                      Audience: {kw.targetAudience} · Geo: {kw.geoRelevance} · Target:{" "}
                      <span className="font-mono">{kw.targetUrl || "/guides"}</span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      postAction(
                        { action: "generate_daily_article", keywordId: kw.id },
                        `Generated draft for "${kw.primaryKeyword}".`
                      )
                    }
                  >
                    Generate Article
                  </Button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 3. KEYWORD RESEARCH */}
      {tab === "keywords" && data && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction(
                {
                  action: "create_keyword",
                  primaryKeyword: kwInput,
                  searchIntent: kwIntent,
                  targetUrl: kwUrl,
                },
                "Keyword added to research repository."
              );
              setKwInput("");
              setKwUrl("");
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:grid-cols-4"
          >
            <Input
              required
              placeholder="Primary keyword (e.g. girls pg near iim ahmedabad)"
              value={kwInput}
              onChange={(e) => setKwInput(e.target.value)}
            />
            <Select value={kwIntent} onChange={(e) => setKwIntent(e.target.value)}>
              <option value="commercial">Commercial</option>
              <option value="informational">Informational</option>
              <option value="transactional">Transactional</option>
              <option value="comparison">Comparison</option>
            </Select>
            <Input
              placeholder="Target URL (e.g. /guides/...)"
              value={kwUrl}
              onChange={(e) => setKwUrl(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy}>
              Add Keyword
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Filter keywords..."
              value={kwSearch}
              onChange={(e) => setKwSearch(e.target.value)}
              className="max-w-xs text-xs"
            />
            <Select
              value={kwIntentFilter}
              onChange={(e) => setKwIntentFilter(e.target.value)}
              className="max-w-[160px] text-xs"
            >
              <option value="all">All Intents</option>
              <option value="commercial">Commercial</option>
              <option value="informational">Informational</option>
              <option value="transactional">Transactional</option>
              <option value="comparison">Comparison</option>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E7E0D7] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E7E0D7] bg-[#FFFAF1] text-[#6A5864]">
                <tr>
                  <th className="px-4 py-2.5">Primary Keyword</th>
                  <th className="px-4 py-2.5">Intent</th>
                  <th className="px-4 py-2.5">Geo</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Vol / KD</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D7]">
                {data.keywords
                  .filter((k) => {
                    const matchesIntent =
                      kwIntentFilter === "all" || k.searchIntent === kwIntentFilter;
                    const matchesSearch =
                      !kwSearch.trim() ||
                      k.primaryKeyword.toLowerCase().includes(kwSearch.toLowerCase());
                    return matchesIntent && matchesSearch;
                  })
                  .map((k) => (
                  <tr key={k.id}>
                    <td className="px-4 py-2.5 font-medium text-[#40243B]">
                      {k.primaryKeyword}
                      {k.targetUrl && (
                        <div className="font-mono text-[10px] text-[#6A5864]">{k.targetUrl}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 capitalize">{k.searchIntent}</td>
                    <td className="px-4 py-2.5 text-[#6A5864]">{k.geoRelevance}</td>
                    <td className="px-4 py-2.5 font-semibold">{k.opportunityScore}</td>
                    <td className="px-4 py-2.5 text-[#6A5864]">
                      {k.verifiedMetrics && k.searchVolume !== null
                        ? `${k.searchVolume} / ${k.difficulty ?? "-"}`
                        : "Unverified (GSC/API needed)"}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={k.status === "published" ? "verified" : "outline"}>
                        {k.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BLOG & REVISIONS */}
      {tab === "articles" && data && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#40243B]">
                All Articles ({data.articles.length})
              </h3>
              <div className="flex items-center gap-2">
                <Select
                  value={artFilter}
                  onChange={(e) => setArtFilter(e.target.value)}
                  className="h-8 text-xs"
                >
                  <option value="all">All</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                </Select>
                <Button size="sm" variant="outline" onClick={resetEditor}>
                  + New
                </Button>
              </div>
            </div>
            <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
              {data.articles
                .filter((a) => artFilter === "all" || a.status === artFilter)
                .map((a) => (
                <div
                  key={a.id}
                  onClick={() => loadArticleIntoEditor(a)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                    editId === a.id
                      ? "border-[#40243B] bg-[#40243B]/5"
                      : "border-[#E7E0D7] bg-white hover:border-[#40243B]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={a.isPublished ? "verified" : "outline"}>
                      {a.status}
                    </Badge>
                    <span className="text-[11px] font-semibold text-[#6A5864]">
                      SEO {a.seoScore} · Orig {a.originalityScore}% · {a.wordCount}w
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#40243B]">{a.title}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#6A5864]">
                    <span className="font-mono">/guides/{a.slug}</span>
                    {a.isPublished && (
                      <Link
                        href={`/guides/${a.slug}`}
                        target="_blank"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-0.5 text-[#126859] hover:underline"
                      >
                        View <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  {
                    action: "save_article",
                    id: editId,
                    title: artTitle,
                    excerpt: artExcerpt,
                    content: artContent,
                    seoTitle: artSeoTitle,
                    metaDescription: artMetaDesc,
                    focusKeyword: artFocusKw,
                    status: artStatus,
                    clusterId: artClusterId,
                    authorId: artAuthorId,
                    categoryId: artCategoryId,
                    featuredImageUrl: artImageUrl,
                    featuredImageAlt: artImageAlt,
                    scheduledAt: artScheduledAt || null,
                  },
                  editId ? "Article updated & revision saved." : "Article created."
                );
              }}
              className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-5"
            >
              <h3 className="text-sm font-bold text-[#40243B]">
                {editId ? "Edit Article & SEO Metadata" : "Create New Article"}
              </h3>
              <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 font-semibold text-[#40243B]">
                  <span>Live SEO: {liveQuality.seoScore}/100</span>
                  <span>Readability: {liveQuality.readabilityScore}/100</span>
                  <span>{liveQuality.wordCount} words ({liveQuality.readingTimeMins}m read)</span>
                  <span>{liveQuality.h2Count} H2 · {liveQuality.internalLinkCount} links</span>
                </div>
                {liveQuality.issues.length > 0 && (
                  <p className="mt-1 text-[11px] text-[#AE432E]">
                    Next fix: {liveQuality.issues[0]}
                  </p>
                )}
              </div>
              <Input
                required
                placeholder="H1 Article Title"
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  placeholder="SEO Title (30–65 chars)"
                  value={artSeoTitle}
                  onChange={(e) => setArtSeoTitle(e.target.value)}
                />
                <Input
                  placeholder="Focus Keyword"
                  value={artFocusKw}
                  onChange={(e) => setArtFocusKw(e.target.value)}
                />
              </div>
              <Input
                required
                placeholder="Short excerpt"
                value={artExcerpt}
                onChange={(e) => setArtExcerpt(e.target.value)}
              />
              <Input
                placeholder="Meta Description (110–165 chars)"
                value={artMetaDesc}
                onChange={(e) => setArtMetaDesc(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Select value={artStatus} onChange={(e) => setArtStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="in_review">In Review</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
                <Select value={artClusterId} onChange={(e) => setArtClusterId(e.target.value)}>
                  {data.clusters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Select value={artAuthorId} onChange={(e) => setArtAuthorId(e.target.value)}>
                  {data.authors.map((au) => (
                    <option key={au.id} value={au.id}>
                      {au.name}
                    </option>
                  ))}
                </Select>
                <Select value={artCategoryId} onChange={(e) => setArtCategoryId(e.target.value)}>
                  {data.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Featured Image URL"
                  value={artImageUrl}
                  onChange={(e) => setArtImageUrl(e.target.value)}
                />
                <Input
                  placeholder="Featured Image Alt Text (SEO)"
                  value={artImageAlt}
                  onChange={(e) => setArtImageAlt(e.target.value)}
                />
              </div>
              {artStatus === "scheduled" && (
                <Input
                  type="datetime-local"
                  value={artScheduledAt}
                  onChange={(e) => setArtScheduledAt(e.target.value)}
                />
              )}
              <Textarea
                required
                rows={9}
                placeholder="Markdown article body (use ## for H2, ### for H3, [anchor](/path) for internal links)..."
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={busy}>
                {editId ? "Save Changes & New Revision" : "Save Article"}
              </Button>
            </form>

            {editId && (
              <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#40243B]">
                  <History className="h-3.5 w-3.5" /> Revision History
                </h4>
                <ul className="mt-2 divide-y divide-[#E7E0D7] text-xs">
                  {data.revisions
                    .filter((r) => r.articleId === editId)
                    .map((r) => (
                      <li key={r.id} className="flex items-center justify-between py-2">
                        <div>
                          <span className="font-semibold">v{r.versionNumber}</span>{" "}
                          <span className="text-[#6A5864]">— {r.changeSummary || r.title}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            postAction(
                              {
                                action: "rollback_revision",
                                articleId: editId,
                                revisionId: r.id,
                              },
                              `Rolled back to v${r.versionNumber}.`
                            )
                          }
                        >
                          Rollback
                        </Button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. CONTENT CALENDAR */}
      {tab === "calendar" && data && (
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#40243B]">Editorial & Publishing Calendar</h3>
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                postAction(
                  { action: "schedule_10_day_sprint" },
                  "Scheduled 10 days of SEO guides in Content Calendar."
                )
              }
            >
              <Calendar className="mr-1.5 h-3.5 w-3.5" />
              Schedule 10-Day Sprint
            </Button>
          </div>
          <div className="divide-y divide-[#E7E0D7] text-xs">
            {data.articles.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold text-[#40243B]">{a.title}</span>
                  <div className="text-[#6A5864]">
                    {a.scheduledAt
                      ? `Scheduled: ${formatDateShort(a.scheduledAt)}`
                      : `Published/Updated: ${formatDateShort(a.publishedAt)}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={a.isPublished ? "verified" : "outline"}>{a.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => loadArticleIntoEditor(a)}>
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. CONTENT CLUSTERS */}
      {tab === "clusters" && data && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction(
                {
                  action: "create_cluster",
                  name: cluName,
                  pillarTitle: cluPillarTitle,
                  pillarUrl: cluPillarUrl,
                },
                "Topic cluster created."
              );
              setCluName("");
              setCluPillarTitle("");
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:grid-cols-4"
          >
            <Input
              required
              placeholder="Cluster Name"
              value={cluName}
              onChange={(e) => setCluName(e.target.value)}
            />
            <Input
              required
              placeholder="Pillar Page Title"
              value={cluPillarTitle}
              onChange={(e) => setCluPillarTitle(e.target.value)}
            />
            <Input
              required
              placeholder="Pillar URL (/ahmedabad/...)"
              value={cluPillarUrl}
              onChange={(e) => setCluPillarUrl(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy}>
              Create Cluster
            </Button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.clusters.map((c) => {
              const linkedArticles = data.articles.filter((a) => a.clusterId === c.id);
              const linkedKeywords = data.keywords.filter((k) => k.clusterId === c.id);
              return (
                <div key={c.id} className="rounded-xl border border-[#E7E0D7] bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#40243B]">{c.name}</h4>
                    <Badge variant="outline">{c.primaryIntent}</Badge>
                  </div>
                  <p className="text-xs text-[#6A5864]">{c.description}</p>
                  <p className="font-mono text-xs text-[#126859]">Pillar: {c.pillarUrl}</p>
                  <div className="flex gap-3 pt-1 text-xs font-semibold text-[#40243B]">
                    <span>{linkedArticles.length} articles</span>
                    <span>·</span>
                    <span>{linkedKeywords.length} keywords</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. LANDING PAGES */}
      {tab === "pages" && data && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {data.pages.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  setPagePath(p.path);
                  setPageSeoTitle(p.seoTitle || "");
                  setPageMetaDesc(p.metaDescription || "");
                  setPageH1(p.h1Heading || "");
                }}
                className={`cursor-pointer rounded-xl border p-3 text-xs ${
                  pagePath === p.path
                    ? "border-[#40243B] bg-[#40243B]/5"
                    : "border-[#E7E0D7] bg-white"
                }`}
              >
                <div className="flex justify-between font-bold text-[#40243B]">
                  <span className="font-mono">{p.path}</span>
                  <Badge variant="outline">{p.schemaType}</Badge>
                </div>
                <p className="mt-1 text-[#6A5864]">{p.seoTitle || p.title}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction(
                {
                  action: "save_page_seo",
                  path: pagePath,
                  seoTitle: pageSeoTitle,
                  metaDescription: pageMetaDesc,
                  h1Heading: pageH1,
                },
                `Updated SEO metadata for ${pagePath}.`
              );
            }}
            className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-5 lg:col-span-7"
          >
            <h3 className="text-sm font-bold text-[#40243B]">
              Landing Page SEO Metadata ({pagePath})
            </h3>
            <Input
              required
              placeholder="Path (e.g. /ahmedabad/pg)"
              value={pagePath}
              onChange={(e) => setPagePath(e.target.value)}
            />
            <Input
              placeholder="SEO Title"
              value={pageSeoTitle}
              onChange={(e) => setPageSeoTitle(e.target.value)}
            />
            <Textarea
              rows={3}
              placeholder="Meta Description"
              value={pageMetaDesc}
              onChange={(e) => setPageMetaDesc(e.target.value)}
            />
            <Input
              placeholder="H1 Heading"
              value={pageH1}
              onChange={(e) => setPageH1(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy}>
              Save Page SEO
            </Button>
          </form>
        </div>
      )}

      {/* 8. SEO AUDIT */}
      {tab === "audit" && data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white p-5">
            <div>
              <h3 className="text-sm font-bold text-[#40243B]">
                Technical & Content SEO Audit
              </h3>
              <p className="text-xs text-[#6A5864]">
                {latestAudit
                  ? `Score ${latestAudit.overallScore}/100 · ${latestAudit.indexableUrls}/${latestAudit.totalUrls} indexable URLs · Audited ${formatDateShort(latestAudit.createdAt)}`
                  : "No audit snapshot yet."}
              </p>
            </div>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => postAction({ action: "run_audit" }, "Live SEO audit completed.")}
            >
              Run New Audit
            </Button>
          </div>
          <div className="space-y-2">
            {auditFindings.map((f) => (
              <div key={f.id} className="rounded-xl border border-[#E7E0D7] bg-white p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#40243B]">{f.title}</span>
                  <div className="flex gap-1.5">
                    <Badge
                      variant={
                        f.severity === "critical"
                          ? "danger"
                          : f.severity === "warning"
                            ? "warning"
                            : "outline"
                      }
                    >
                      {f.severity}
                    </Badge>
                    <Badge variant="outline">{f.category}</Badge>
                  </div>
                </div>
                <p className="mt-1 text-[#6A5864]">{f.description}</p>
                <p className="mt-1 font-medium text-[#126859]">Fix: {f.recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. INTERNAL LINKING & REDIRECTS */}
      {tab === "links" && data && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#40243B]">
                Internal Linking Recommendations ({data.internalLinks.length})
              </h3>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  postAction(
                    { action: "scan_internal_links" },
                    "Scanned guides & localities for new internal link opportunities."
                  )
                }
              >
                Scan & Recommend Links
              </Button>
            </div>
            <div className="divide-y divide-[#E7E0D7] text-xs">
              {data.internalLinks.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <div className="font-mono text-[#40243B]">
                      {l.sourcePath} → {l.targetPath}
                    </div>
                    <div className="text-[#6A5864]">Anchor: &ldquo;{l.anchorText}&rdquo;</div>
                  </div>
                  {l.status === "applied" ? (
                    <Badge variant="verified">Applied</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        postAction(
                          { action: "apply_internal_link", linkId: l.id, status: "applied" },
                          "Internal link marked as applied."
                        )
                      }
                    >
                      Mark Applied
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#40243B]">SEO 301 Redirect Manager</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onAddRedirect(srcRedirect, tgtRedirect);
                setSrcRedirect("");
                setTgtRedirect("");
              }}
              className="flex gap-2"
            >
              <Input
                required
                placeholder="/old-path"
                value={srcRedirect}
                onChange={(e) => setSrcRedirect(e.target.value)}
                className="text-xs"
              />
              <Input
                required
                placeholder="/new-path"
                value={tgtRedirect}
                onChange={(e) => setTgtRedirect(e.target.value)}
                className="text-xs"
              />
              <Button type="submit" size="sm">
                Add
              </Button>
            </form>
            <ul className="divide-y divide-[#E7E0D7] text-xs">
              {redirects.map((r) => (
                <li key={r.id} className="flex justify-between py-2 font-mono">
                  <span>
                    {r.sourcePath} → {r.targetPath}
                  </span>
                  <Badge variant="outline">{r.statusCode}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 10. COMPETITOR RESEARCH */}
      {tab === "competitors" && data && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction(
                {
                  action: "create_competitor",
                  domain: cmpDomain,
                  name: cmpName,
                  contentGaps: cmpGaps,
                },
                "Competitor added for gap tracking."
              );
              setCmpDomain("");
              setCmpName("");
              setCmpGaps("");
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:grid-cols-4"
          >
            <Input
              required
              placeholder="Domain (e.g. nobroker.in)"
              value={cmpDomain}
              onChange={(e) => setCmpDomain(e.target.value)}
            />
            <Input
              required
              placeholder="Competitor Name"
              value={cmpName}
              onChange={(e) => setCmpName(e.target.value)}
            />
            <Input
              placeholder="Content gaps (comma-separated)"
              value={cmpGaps}
              onChange={(e) => setCmpGaps(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy}>
              Track Competitor
            </Button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.competitors.length === 0 ? (
              <p className="text-xs text-[#6A5864]">
                No competitors tracked yet. Add a regional competitor above to log content gaps.
              </p>
            ) : (
              data.competitors.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#E7E0D7] bg-white p-4 text-xs">
                  <div className="font-bold text-[#40243B]">
                    {c.name} <span className="font-mono text-[#6A5864]">({c.domain})</span>
                  </div>
                  <p className="mt-1 text-[#6A5864]">Gaps: {c.contentGaps}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 11. SEARCH PERFORMANCE */}
      {tab === "performance" && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs text-[#6A5864]">On-Site Events</p>
              <p className="mt-1 text-xl font-bold text-[#40243B]">
                {data.onSiteAnalytics.totalEvents}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs text-[#6A5864]">Guide Page Views</p>
              <p className="mt-1 text-xl font-bold text-[#40243B]">
                {data.onSiteAnalytics.guideViews}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs text-[#6A5864]">Search Queries</p>
              <p className="mt-1 text-xl font-bold text-[#40243B]">
                {data.onSiteAnalytics.searchEvents}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
              <p className="text-xs text-[#6A5864]">GSC Rows Synced</p>
              <p className="mt-1 text-xl font-bold text-[#40243B]">{data.searchMetrics.length}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#40243B]">
                  Live Google PageSpeed Insights (Core Web Vitals)
                </h3>
                <p className="text-xs text-[#6A5864]">
                  Runs a real-time mobile Lighthouse check against any public StaySetu URL.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  postAction({ action: "sync_gsc" }, "Search Console sync attempted.")
                }
              >
                Sync GSC Data
              </Button>
            </div>
            <div className="flex gap-2">
              <Input value={psiUrl} onChange={(e) => setPsiUrl(e.target.value)} />
              <Button
                size="sm"
                disabled={busy}
                onClick={async () => {
                  const res = await postAction(
                    { action: "run_pagespeed", url: psiUrl },
                    "PageSpeed check finished."
                  );
                  if (res?.result) setPsiResult(res.result);
                }}
              >
                Check CWV
              </Button>
            </div>
            {psiResult && (
              <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3 text-xs">
                {psiResult.ok ? (
                  <div className="flex flex-wrap gap-4 font-semibold text-[#40243B]">
                    <span>Performance: {psiResult.performanceScore ?? "-"}</span>
                    <span>SEO: {psiResult.seoScore ?? "-"}</span>
                    <span>Accessibility: {psiResult.accessibilityScore ?? "-"}</span>
                    <span>LCP: {psiResult.lcp ?? "-"}</span>
                    <span>CLS: {psiResult.cls ?? "-"}</span>
                  </div>
                ) : (
                  <span className="text-[#AE432E]">{psiResult.error}</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 12. AUTOMATION & INTEGRATIONS */}
      {tab === "automation" && data && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction(
                {
                  action: "update_automation_settings",
                  approvalMode,
                  timezone,
                  preferredPublishTime: publishTime,
                  minSeoScore,
                  minOriginalityScore,
                  dailyKeywordDiscovery: true,
                  dailyContentGeneration: true,
                  weeklyTechnicalAudit: true,
                  weeklyInternalLinkAudit: true,
                  monthlyContentRefresh: true,
                },
                "Automation & publishing policy saved."
              );
            }}
            className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-5"
          >
            <h3 className="text-sm font-bold text-[#40243B]">
              Publishing Policy & Daily Schedule
            </h3>
            <label className="block text-xs font-semibold text-[#6A5864]">
              Approval Mode
              <Select
                className="mt-1"
                value={approvalMode}
                onChange={(e) => setApprovalMode(e.target.value)}
              >
                <option value="manual_approval">Manual Approval (Recommended Default)</option>
                <option value="scheduled_publishing">Scheduled Publishing (+24h Queue)</option>
                <option value="controlled_automation">
                  Controlled Automation (Auto-publish only if quality gates pass)
                </option>
              </Select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-[#6A5864]">
                Timezone
                <Input
                  className="mt-1"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </label>
              <label className="block text-xs font-semibold text-[#6A5864]">
                Preferred Time
                <Input
                  type="time"
                  className="mt-1"
                  value={publishTime}
                  onChange={(e) => setPublishTime(e.target.value)}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-[#6A5864]">
                Min SEO Score
                <Input
                  type="number"
                  className="mt-1"
                  value={minSeoScore}
                  onChange={(e) => setMinSeoScore(Number(e.target.value))}
                />
              </label>
              <label className="block text-xs font-semibold text-[#6A5864]">
                Min Originality %
                <Input
                  type="number"
                  className="mt-1"
                  value={minOriginalityScore}
                  onChange={(e) => setMinOriginalityScore(Number(e.target.value))}
                />
              </label>
            </div>
            <Button type="submit" size="sm" disabled={busy}>
              Save Automation Settings
            </Button>
            <p className="text-[11px] text-[#6A5864]">
              Cron endpoint: <span className="font-mono">POST /api/cron/seo-daily</span> with{" "}
              <span className="font-mono">Authorization: Bearer $CRON_SECRET</span>
            </p>
          </form>

          <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-5">
            <h3 className="text-sm font-bold text-[#40243B]">External API Integrations</h3>
            {data.integrations.map((intg) => (
              <div key={intg.key} className="rounded-lg border border-[#E7E0D7] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#40243B]">{intg.name}</span>
                  <Badge variant={intg.connected ? "verified" : "warning"}>{intg.mode}</Badge>
                </div>
                <p className="mt-1 text-[#6A5864]">{intg.notes}</p>
                {intg.missingEnvVars.length > 0 && (
                  <p className="mt-1 font-mono text-[10px] text-[#AE432E]">
                    Required: {intg.missingEnvVars.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
