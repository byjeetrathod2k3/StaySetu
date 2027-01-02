-- 008_data_licensing_and_import_engine.sql
-- Idempotent migration extending data_sources licensing, property metadata/quarantine tracking,
-- and source-record lineage without modifying existing records.

ALTER TABLE data_sources
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS acquisition_method text NOT NULL DEFAULT 'excel_csv',
  ADD COLUMN IF NOT EXISTS source_owner text,
  ADD COLUMN IF NOT EXISTS authorization_status text NOT NULL DEFAULT 'pending_review',
  ADD COLUMN IF NOT EXISTS commercial_use_allowed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS redistribution_allowed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS image_reuse_allowed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS permission_doc_url text,
  ADD COLUMN IF NOT EXISTS permission_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_by text REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE data_sources
  DROP CONSTRAINT IF EXISTS data_sources_source_type_check;

ALTER TABLE data_sources
  ADD CONSTRAINT data_sources_source_type_check CHECK (
    source_type IN (
      'owner_submission',
      'admin_entry',
      'csv_import',
      'excel_import',
      'open_data',
      'demo_seed',
      'partner_api',
      'licensed_dataset',
      'public_directory',
      'osm',
      'manual',
      'google_places_api',
      'partner_json_feed'
    )
  );

ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS custom_metadata_json text DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS quarantine_reason text;

CREATE TABLE IF NOT EXISTS property_source_records (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  source_id text REFERENCES data_sources(id) ON DELETE SET NULL,
  import_batch_id text REFERENCES data_imports(id) ON DELETE SET NULL,
  external_id text,
  raw_metadata_json text NOT NULL DEFAULT '{}',
  image_rights_status text NOT NULL DEFAULT 'pending_review',
  duplicate_status text NOT NULL DEFAULT 'unique',
  quarantine_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_property_source_records_property_id
  ON property_source_records (property_id);

CREATE INDEX IF NOT EXISTS idx_property_source_records_source_ext
  ON property_source_records (source_id, external_id);

CREATE INDEX IF NOT EXISTS idx_property_source_records_batch
  ON property_source_records (import_batch_id);

ALTER TABLE property_source_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT ALL PRIVILEGES ON TABLE property_source_records TO service_role;
  END IF;
END
$$;
