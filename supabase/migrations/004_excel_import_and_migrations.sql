-- 004_excel_import_and_migrations.sql
-- Idempotent, non-destructive migration for Dynamic Excel Lead Import,
-- Reusable Mapping Templates, Row-Level Error Logs, and Safe Schema Migration Tracking.

-- 1. Extend properties with optional lead/import metadata columns (only if missing)
ALTER TABLE properties ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS external_id TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS lead_source TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS state_name TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS import_batch_id TEXT;

CREATE INDEX IF NOT EXISTS idx_properties_contact_phone ON properties (contact_phone);
CREATE INDEX IF NOT EXISTS idx_properties_contact_email ON properties (contact_email);
CREATE INDEX IF NOT EXISTS idx_properties_external_id ON properties (external_id);
CREATE INDEX IF NOT EXISTS idx_properties_pin_code ON properties (pin_code);

-- 2. Extend data_imports with mode, counts, mapping config, and migration status
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS sheet_name TEXT;
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS import_mode TEXT NOT NULL DEFAULT 'insert_only';
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS updated_rows INTEGER NOT NULL DEFAULT 0;
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS failed_rows INTEGER NOT NULL DEFAULT 0;
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS mapping_config TEXT;
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS migration_status TEXT NOT NULL DEFAULT 'verified';
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS error_summary TEXT;
ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 3. Reusable column mapping templates
CREATE TABLE IF NOT EXISTS import_mapping_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  sheet_pattern TEXT,
  mapping_json TEXT NOT NULL,
  default_mode TEXT NOT NULL DEFAULT 'insert_only',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_import_mapping_templates_name ON import_mapping_templates (name);

-- 4. Row-level import error tracking (for failed record CSV downloads)
CREATE TABLE IF NOT EXISTS import_row_errors (
  id TEXT PRIMARY KEY,
  import_id TEXT NOT NULL REFERENCES data_imports(id) ON DELETE CASCADE,
  row_number INTEGER NOT NULL,
  raw_data_json TEXT NOT NULL,
  error_code TEXT NOT NULL,
  error_message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_import_row_errors_import_id ON import_row_errors (import_id);

-- 5. Safe schema migration audit & checksum history
CREATE TABLE IF NOT EXISTS schema_migration_runs (
  id TEXT PRIMARY KEY,
  migration_name TEXT NOT NULL,
  checksum TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  applied_sql TEXT,
  report_json TEXT,
  executed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_schema_migration_runs_name ON schema_migration_runs (migration_name);
