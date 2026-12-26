import { eq, sql } from "drizzle-orm";
import { getDb, schema, type DbInstance } from "@/db";

export const DEFAULT_AUTHORS = [
  {
    id: "auth_editorial",
    slug: "staysetu-editorial",
    name: "StaySetu Editorial Desk",
    roleTitle: "Ahmedabad Housing & Rental Research Team",
    bio: "Researches zero-brokerage PG accommodations, hostel safety standards, metro commutes, and rental agreements across Ahmedabad.",
    credentials: "Local Ahmedabad Housing & Tenant Advisory",
  },
  {
    id: "auth_campus",
    slug: "campus-housing-desk",
    name: "Campus & Commute Desk",
    roleTitle: "Student Accommodation Specialist",
    bio: "Covers university-adjacent localities including Navrangpura, Chandkheda, Vastrapur, and Bopal with verified commute and budget breakdowns.",
    credentials: "Student Housing & Transit Research",
  },
];

export const DEFAULT_CATEGORIES = [
  {
    id: "cat_pg_guides",
    slug: "pg-hostel-guides",
    name: "PG & Hostel Guides",
    description: "Practical guides on choosing, inspecting, and living in PGs and hostels.",
    displayOrder: 1,
  },
  {
    id: "cat_localities",
    slug: "locality-guides",
    name: "Locality Deep Dives",
    description: "Neighbourhood comparisons, rent ranges, and transit access across Ahmedabad.",
    displayOrder: 2,
  },
  {
    id: "cat_safety",
    slug: "tenant-safety",
    name: "Tenant Rights & Safety",
    description: "Security deposit protection, rental agreements, and verification checklists.",
    displayOrder: 3,
  },
  {
    id: "cat_roommates",
    slug: "roommate-coliving",
    name: "Roommates & Co-Living",
    description: "Shared flatmate compatibility, house rules, and co-living comparisons.",
    displayOrder: 4,
  },
  {
    id: "cat_budget",
    slug: "budget-planning",
    name: "Budget & Cost Planning",
    description: "Monthly cost of living, food plans, electricity billing, and budget tiers.",
    displayOrder: 5,
  },
];

export const DEFAULT_CLUSTERS = [
  {
    id: "clu_ahmedabad_pg",
    slug: "ahmedabad-pg-hostels",
    name: "Ahmedabad PG & Hostel Pillar",
    pillarTitle: "Zero-Brokerage PGs & Hostels in Ahmedabad",
    pillarUrl: "/ahmedabad/pg",
    description: "Core commercial & informational hub for Paying Guest and hostel stays across Ahmedabad.",
    targetAudience: "Students and working professionals relocating to Ahmedabad",
    primaryIntent: "commercial",
  },
  {
    id: "clu_student_campuses",
    slug: "ahmedabad-student-housing",
    name: "Student Housing Near Campuses",
    pillarTitle: "Best Student Areas & Campus PGs in Ahmedabad",
    pillarUrl: "/guides/best-areas-for-students-in-ahmedabad",
    description: "Campus-focused guides for Gujarat University, Nirma, LD Engineering, GTU Chandkheda, and IIM/HL.",
    targetAudience: "College students and coaching aspirants",
    primaryIntent: "informational",
  },
  {
    id: "clu_pro_coliving",
    slug: "ahmedabad-it-coliving",
    name: "Working Professional & IT Park Stays",
    pillarTitle: "Co-Living & PGs Near SG Highway & Prahlad Nagar",
    pillarUrl: "/ahmedabad/coliving",
    description: "Commute-optimized stays near SG Highway, Prahlad Nagar, Makarba, and GIFT City corridors.",
    targetAudience: "IT professionals, analysts, and corporate interns",
    primaryIntent: "commercial",
  },
  {
    id: "clu_safety_deposits",
    slug: "tenant-safety-deposits",
    name: "Deposit Safety & Rental Checklists",
    pillarTitle: "PG Security Deposit & Inspection Checklist",
    pillarUrl: "/safety",
    description: "Trust-building guides on avoiding broker scams, deposit disputes, and verifying listings.",
    targetAudience: "First-time renters and parents",
    primaryIntent: "informational",
  },
  {
    id: "clu_roommates",
    slug: "roommate-matching-ahmedabad",
    name: "Roommate & Shared Flat Matching",
    pillarTitle: "Find Compatible Roommates in Ahmedabad",
    pillarUrl: "/roommates",
    description: "Shared apartment guides, compatibility criteria, and expense-splitting frameworks.",
    targetAudience: "Young professionals and senior students",
    primaryIntent: "transactional",
  },
];

export const DEFAULT_LANDING_PAGES = [
  {
    id: "page_home",
    path: "/",
    pageType: "homepage",
    title: "StaySetu Homepage",
    seoTitle: "StaySetu — Zero-Brokerage PGs, Hostels & Roommates in Ahmedabad",
    metaDescription:
      "StaySetu helps students, working professionals, and property owners in Ahmedabad discover PGs, hostels, co-living spaces, rooms, and compatible roommates with zero brokerage.",
    h1Heading: "Find PGs, hostels & compatible roommates in Ahmedabad — directly.",
    canonicalUrl: "/",
    schemaType: "WebSite",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_ahmedabad",
    path: "/ahmedabad",
    pageType: "city_hub",
    title: "Ahmedabad PG & Hostel Directory",
    seoTitle: "PGs, Hostels & Co-Living in Ahmedabad (Zero Brokerage)",
    metaDescription:
      "Explore verified boys PGs, girls PGs, hostels, co-living spaces, and shared rooms across Ahmedabad localities with transparent pricing.",
    h1Heading: "PGs, Hostels & Co-Living in Ahmedabad",
    canonicalUrl: "/ahmedabad",
    schemaType: "FAQPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_pg",
    path: "/ahmedabad/pg",
    pageType: "category_hub",
    title: "PG in Ahmedabad",
    seoTitle: "PG in Ahmedabad — Verified Zero-Brokerage Paying Guest Stays",
    metaDescription:
      "Compare single, double, and triple-sharing PGs in Ahmedabad with food, Wi-Fi, AC, and direct owner contact.",
    h1Heading: "Paying Guest (PG) Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_girls_pg",
    path: "/ahmedabad/girls-pg",
    pageType: "category_hub",
    title: "Girls PG in Ahmedabad",
    seoTitle: "Girls PG in Ahmedabad — Safe, Verified Women's Hostels & PGs",
    metaDescription:
      "Find safe, warden-supervised girls PGs in Navrangpura, Vastrapur, Satellite, and SG Highway with transparent rules and zero brokerage.",
    h1Heading: "Girls PG Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/girls-pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_boys_pg",
    path: "/ahmedabad/boys-pg",
    pageType: "category_hub",
    title: "Boys PG in Ahmedabad",
    seoTitle: "Boys PG in Ahmedabad — Student & Working Professional Stays",
    metaDescription:
      "Browse boys PGs near Gujarat University, Nirma, Chandkheda, and SG Highway with flexible curfew and meal options.",
    h1Heading: "Boys PG Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/boys-pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_coliving",
    path: "/ahmedabad/coliving",
    pageType: "category_hub",
    title: "Co-Living in Ahmedabad",
    seoTitle: "Co-Living Spaces in Ahmedabad — Modern Fully-Furnished Stays",
    metaDescription:
      "Discover plug-and-play co-living spaces in Ahmedabad near SG Highway, Prahlad Nagar, and Satellite with high-speed Wi-Fi and housekeeping.",
    h1Heading: "Co-Living Spaces in Ahmedabad",
    canonicalUrl: "/ahmedabad/coliving",
    schemaType: "CollectionPage",
    clusterId: "clu_pro_coliving",
  },
  {
    id: "page_roommates",
    path: "/roommates",
    pageType: "directory",
    title: "Roommates in Ahmedabad",
    seoTitle: "Find Roommates & Flatmates in Ahmedabad — Compatibility Matched",
    metaDescription:
      "Connect with verified students and working professionals looking for roommates and shared flats in Ahmedabad.",
    h1Heading: "Find Compatible Roommates in Ahmedabad",
    canonicalUrl: "/roommates",
    schemaType: "CollectionPage",
    clusterId: "clu_roommates",
  },
];

const SEO_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS seo_authors (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role_title TEXT NOT NULL DEFAULT 'Editorial Researcher',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    credentials TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    parent_id TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_clusters (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    pillar_title TEXT NOT NULL,
    pillar_url TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    target_audience TEXT NOT NULL DEFAULT 'Students & Working Professionals in Ahmedabad',
    primary_intent TEXT NOT NULL DEFAULT 'commercial',
    status TEXT NOT NULL DEFAULT 'active',
    authority_score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS seo_title TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS meta_description TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS canonical_url TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS focus_keyword TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS secondary_keywords TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS tags TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS cluster_id TEXT REFERENCES seo_clusters(id) ON DELETE SET NULL`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS author_id TEXT REFERENCES seo_authors(id) ON DELETE SET NULL`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS category_id TEXT REFERENCES seo_categories(id) ON DELETE SET NULL`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS featured_image_url TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS featured_image_alt TEXT`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS schema_type TEXT NOT NULL DEFAULT 'Article'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS faq_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS internal_links_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS seo_score INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS readability_score INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS originality_score INTEGER NOT NULL DEFAULT 100`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS word_count INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS generation_source TEXT NOT NULL DEFAULT 'manual'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
  `CREATE TABLE IF NOT EXISTS article_revisions (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    content TEXT NOT NULL,
    seo_title TEXT,
    meta_description TEXT,
    change_summary TEXT,
    edited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_keywords (
    id TEXT PRIMARY KEY,
    primary_keyword TEXT NOT NULL UNIQUE,
    secondary_keywords TEXT NOT NULL DEFAULT '[]',
    search_intent TEXT NOT NULL DEFAULT 'informational',
    related_questions TEXT NOT NULL DEFAULT '[]',
    target_audience TEXT NOT NULL DEFAULT 'Students & Professionals',
    geo_relevance TEXT NOT NULL DEFAULT 'Ahmedabad, Gujarat',
    cluster_id TEXT REFERENCES seo_clusters(id) ON DELETE SET NULL,
    suggested_content_type TEXT NOT NULL DEFAULT 'guide',
    target_url TEXT,
    status TEXT NOT NULL DEFAULT 'discovered',
    opportunity_score INTEGER NOT NULL DEFAULT 50,
    search_volume INTEGER,
    difficulty INTEGER,
    data_source TEXT NOT NULL DEFAULT 'internal_gap_analysis',
    verified_metrics BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_pages (
    id TEXT PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    page_type TEXT NOT NULL DEFAULT 'landing',
    title TEXT NOT NULL,
    seo_title TEXT,
    meta_description TEXT,
    h1_heading TEXT,
    canonical_url TEXT,
    intro_content TEXT,
    faq_json TEXT NOT NULL DEFAULT '[]',
    schema_type TEXT NOT NULL DEFAULT 'CollectionPage',
    indexable BOOLEAN NOT NULL DEFAULT TRUE,
    cluster_id TEXT REFERENCES seo_clusters(id) ON DELETE SET NULL,
    last_audited_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_competitors (
    id TEXT PRIMARY KEY,
    domain TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    focus_areas TEXT NOT NULL DEFAULT '[]',
    strengths TEXT NOT NULL DEFAULT '[]',
    content_gaps TEXT NOT NULL DEFAULT '[]',
    notes TEXT,
    last_analyzed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_internal_links (
    id TEXT PRIMARY KEY,
    source_path TEXT NOT NULL,
    target_path TEXT NOT NULL,
    anchor_text TEXT NOT NULL,
    context_snippet TEXT,
    link_type TEXT NOT NULL DEFAULT 'contextual',
    status TEXT NOT NULL DEFAULT 'recommended',
    priority INTEGER NOT NULL DEFAULT 50,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_audit_snapshots (
    id TEXT PRIMARY KEY,
    overall_score INTEGER NOT NULL DEFAULT 0,
    total_urls INTEGER NOT NULL DEFAULT 0,
    indexable_urls INTEGER NOT NULL DEFAULT 0,
    issues_count INTEGER NOT NULL DEFAULT 0,
    critical_count INTEGER NOT NULL DEFAULT 0,
    warning_count INTEGER NOT NULL DEFAULT 0,
    findings_json TEXT NOT NULL DEFAULT '[]',
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_search_metrics (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL DEFAULT 'gsc',
    metric_date TEXT NOT NULL,
    page_path TEXT NOT NULL,
    query TEXT,
    clicks INTEGER NOT NULL DEFAULT 0,
    impressions INTEGER NOT NULL DEFAULT 0,
    ctr DOUBLE PRECISION NOT NULL DEFAULT 0,
    avg_position DOUBLE PRECISION NOT NULL DEFAULT 0,
    device TEXT NOT NULL DEFAULT 'all',
    country TEXT NOT NULL DEFAULT 'IND',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_automation_settings (
    id TEXT PRIMARY KEY,
    approval_mode TEXT NOT NULL DEFAULT 'manual_approval',
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    publishing_frequency TEXT NOT NULL DEFAULT 'daily',
    preferred_publish_time TEXT NOT NULL DEFAULT '09:00',
    daily_keyword_discovery BOOLEAN NOT NULL DEFAULT TRUE,
    daily_content_generation BOOLEAN NOT NULL DEFAULT TRUE,
    weekly_technical_audit BOOLEAN NOT NULL DEFAULT TRUE,
    weekly_internal_link_audit BOOLEAN NOT NULL DEFAULT TRUE,
    monthly_content_refresh BOOLEAN NOT NULL DEFAULT TRUE,
    min_seo_score INTEGER NOT NULL DEFAULT 75,
    min_readability_score INTEGER NOT NULL DEFAULT 60,
    min_originality_score INTEGER NOT NULL DEFAULT 80,
    max_auto_publish_per_day INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS seo_job_runs (
    id TEXT PRIMARY KEY,
    job_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'completed',
    trigger_source TEXT NOT NULL DEFAULT 'manual',
    summary TEXT NOT NULL,
    details_json TEXT NOT NULL DEFAULT '{}',
    items_processed INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS seo_redirects (
    id TEXT PRIMARY KEY,
    source_path TEXT NOT NULL UNIQUE,
    target_path TEXT NOT NULL,
    status_code INTEGER NOT NULL DEFAULT 301,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
];

export async function ensureSeoSchema(db: DbInstance): Promise<void> {
  try {
    // Fast 1-round-trip probe: verify latest SEO columns & tables exist
    await db.execute(
      sql.raw(
        `SELECT a.status, s.id, s.max_auto_publish_per_day FROM articles a LEFT JOIN seo_automation_settings s ON s.id = 'default' LIMIT 1`
      )
    );
    await db.execute(sql.raw(`SELECT id FROM seo_redirects LIMIT 1`));
    return;
  } catch {
    // Missing table or column — apply idempotent DDL statements
  }
  for (const stmt of SEO_DDL_STATEMENTS) {
    await db.execute(sql.raw(stmt));
  }
}

let bootstrapped = false;

export async function ensureSeoBootstrap(): Promise<void> {
  if (bootstrapped) return;
  const db = await getDb();
  await ensureSeoSchema(db);

  const existingSettings = await db
    .select({ id: schema.seoAutomationSettings.id })
    .from(schema.seoAutomationSettings)
    .where(eq(schema.seoAutomationSettings.id, "default"))
    .limit(1);

  if (existingSettings.length === 0) {
    await db
      .insert(schema.seoAutomationSettings)
      .values({
        id: "default",
        approvalMode: "manual_approval",
        timezone: "Asia/Kolkata",
        publishingFrequency: "daily",
        preferredPublishTime: "09:00",
        dailyKeywordDiscovery: true,
        dailyContentGeneration: true,
        weeklyTechnicalAudit: true,
        weeklyInternalLinkAudit: true,
        monthlyContentRefresh: true,
        minSeoScore: 75,
        minReadabilityScore: 60,
        minOriginalityScore: 80,
        maxAutoPublishPerDay: 1,
      })
      .onConflictDoNothing();
  }

  for (const author of DEFAULT_AUTHORS) {
    await db.insert(schema.seoAuthors).values(author).onConflictDoNothing();
  }
  for (const cat of DEFAULT_CATEGORIES) {
    await db.insert(schema.seoCategories).values(cat).onConflictDoNothing();
  }
  for (const cluster of DEFAULT_CLUSTERS) {
    await db.insert(schema.seoClusters).values(cluster).onConflictDoNothing();
  }
  for (const page of DEFAULT_LANDING_PAGES) {
    await db.insert(schema.seoPages).values(page).onConflictDoNothing();
  }

  bootstrapped = true;
}
