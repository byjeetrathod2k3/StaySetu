import { sql } from "drizzle-orm";
import type { DbInstance } from "@/db";

const globalForClaimDb = globalThis as unknown as {
  __staysetuClaimTablePromise?: Promise<void>;
};

/**
 * Ensures `owner_claim_tokens` exists in Postgres/PGlite even if
 * `007_owner_claim_tokens.sql` has not been manually applied in production yet.
 */
export async function ensureOwnerClaimTokensTable(db: DbInstance): Promise<void> {
  if (!globalForClaimDb.__staysetuClaimTablePromise) {
    globalForClaimDb.__staysetuClaimTablePromise = (async () => {
      await db.execute(sql`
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
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_owner_claim_tokens_property_id
          ON owner_claim_tokens (property_id)
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_owner_claim_tokens_phone_normalized
          ON owner_claim_tokens (phone_normalized)
      `);
    })().catch((err) => {
      globalForClaimDb.__staysetuClaimTablePromise = undefined;
      throw err;
    });
  }
  return globalForClaimDb.__staysetuClaimTablePromise;
}
