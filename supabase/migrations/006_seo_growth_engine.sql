-- 006_seo_growth_engine.sql
-- Dynamic SEO Growth Engine, Content Management System, Keyword Research, Clusters, Audits & Automation

CREATE TABLE IF NOT EXISTS seo_authors (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role_title TEXT NOT NULL DEFAULT 'Editorial Researcher',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  credentials TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  parent_id TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_clusters (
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
);

ALTER TABLE articles ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS meta_description TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS canonical_url TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS focus_keyword TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS secondary_keywords TEXT NOT NULL DEFAULT '[]';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS tags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS cluster_id TEXT REFERENCES seo_clusters(id) ON DELETE SET NULL;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS author_id TEXT REFERENCES seo_authors(id) ON DELETE SET NULL;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS category_id TEXT REFERENCES seo_categories(id) ON DELETE SET NULL;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS featured_image_url TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS featured_image_alt TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS schema_type TEXT NOT NULL DEFAULT 'Article';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS faq_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS internal_links_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS seo_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS readability_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS originality_score INTEGER NOT NULL DEFAULT 100;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS word_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS generation_source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS article_revisions (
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
);

CREATE TABLE IF NOT EXISTS seo_keywords (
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
);

CREATE TABLE IF NOT EXISTS seo_pages (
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
);

CREATE TABLE IF NOT EXISTS seo_competitors (
  id TEXT PRIMARY KEY,
  domain TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  focus_areas TEXT NOT NULL DEFAULT '[]',
  strengths TEXT NOT NULL DEFAULT '[]',
  content_gaps TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  last_analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_internal_links (
  id TEXT PRIMARY KEY,
  source_path TEXT NOT NULL,
  target_path TEXT NOT NULL,
  anchor_text TEXT NOT NULL,
  context_snippet TEXT,
  link_type TEXT NOT NULL DEFAULT 'contextual',
  status TEXT NOT NULL DEFAULT 'recommended',
  priority INTEGER NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_audit_snapshots (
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
);

CREATE TABLE IF NOT EXISTS seo_search_metrics (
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
);

CREATE TABLE IF NOT EXISTS seo_automation_settings (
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
);

CREATE TABLE IF NOT EXISTS seo_job_runs (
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
);

CREATE INDEX IF NOT EXISTS idx_articles_status_published ON articles(status, is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_status ON seo_keywords(status, opportunity_score);
CREATE INDEX IF NOT EXISTS idx_seo_internal_links_status ON seo_internal_links(status, source_path);
CREATE INDEX IF NOT EXISTS idx_seo_job_runs_type ON seo_job_runs(job_type, started_at);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
    GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
  END IF;
END
$$;
