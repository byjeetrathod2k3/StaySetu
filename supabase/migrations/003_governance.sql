-- StaySetu Governance, Consent, Policy Versioning & Data Rights Migration

CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  consent_token TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  policy_version TEXT NOT NULL,
  strictly_necessary BOOLEAN NOT NULL DEFAULT TRUE,
  functional BOOLEAN NOT NULL DEFAULT FALSE,
  analytics BOOLEAN NOT NULL DEFAULT FALSE,
  advertising BOOLEAN NOT NULL DEFAULT FALSE,
  action TEXT NOT NULL,
  user_agent_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_records_created_at ON consent_records(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_consent_records_user ON consent_records(user_id);

CREATE TABLE IF NOT EXISTS policy_versions (
  id TEXT PRIMARY KEY,
  policy_key TEXT NOT NULL,
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  summary TEXT NOT NULL,
  effective_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policy_acceptances (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  policy_key TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_rights_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  requester_email TEXT NOT NULL,
  request_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  resolution_notes TEXT,
  handled_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_data_rights_status ON data_rights_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_data_rights_user ON data_rights_requests(user_id);
