-- 007_owner_claim_tokens.sql
-- Tokenized WhatsApp outreach & phone-confirmation claim/login for PG owners

CREATE TABLE IF NOT EXISTS owner_claim_tokens (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  phone_normalized text NOT NULL,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',
  sent_at timestamptz,
  claimed_at timestamptz,
  claimed_by_user_id text REFERENCES users(id) ON DELETE SET NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_owner_claim_tokens_property_id
  ON owner_claim_tokens (property_id);

CREATE INDEX IF NOT EXISTS idx_owner_claim_tokens_phone_normalized
  ON owner_claim_tokens (phone_normalized);

ALTER TABLE owner_claim_tokens ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT ALL PRIVILEGES ON TABLE owner_claim_tokens TO service_role;
  END IF;
END
$$;
