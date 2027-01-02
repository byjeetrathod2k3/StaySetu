import { eq, sql } from "drizzle-orm";
import type { DbInstance } from "@/db";
import * as schema from "@/db/schema";

export type AuthorizationStatus =
  | "pending_review"
  | "approved"
  | "restricted"
  | "rejected"
  | "expired"
  | "revoked";

const globalForLicensingDb = globalThis as unknown as {
  __staysetuLicensingReady?: Promise<void>;
};

/**
 * Ensures 008_data_licensing_and_import_engine schema extensions exist
 * even if production Postgres hasn't had 008 manually applied yet.
 */
export async function ensureDataLicensingSchema(db: DbInstance): Promise<void> {
  if (!globalForLicensingDb.__staysetuLicensingReady) {
    globalForLicensingDb.__staysetuLicensingReady = (async () => {
      await db.execute(sql`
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
          ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now()
      `);

      await db.execute(sql`
        ALTER TABLE data_sources
          DROP CONSTRAINT IF EXISTS data_sources_source_type_check
      `);

      await db.execute(sql`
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
          )
      `);

      await db.execute(sql`
        ALTER TABLE properties
          ADD COLUMN IF NOT EXISTS custom_metadata_json text DEFAULT '{}',
          ADD COLUMN IF NOT EXISTS quarantine_reason text
      `);

      await db.execute(sql`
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
        )
      `);
    })().catch((err) => {
      globalForLicensingDb.__staysetuLicensingReady = undefined;
      throw err;
    });
  }
  return globalForLicensingDb.__staysetuLicensingReady;
}

export interface SourceAuthorizationCheck {
  allowedToPublish: boolean;
  imageReuseAllowed: boolean;
  quarantineReason: string | null;
  effectiveStatus: AuthorizationStatus;
}

export async function evaluateSourceAuthorization(
  db: DbInstance,
  sourceId: string | null | undefined
): Promise<SourceAuthorizationCheck> {
  if (!sourceId) {
    return {
      allowedToPublish: false,
      imageReuseAllowed: false,
      quarantineReason: "No data source linked; quarantined for admin licensing review.",
      effectiveStatus: "pending_review",
    };
  }

  const [src] = await db
    .select()
    .from(schema.dataSources)
    .where(eq(schema.dataSources.id, sourceId))
    .limit(1);

  if (!src) {
    return {
      allowedToPublish: false,
      imageReuseAllowed: false,
      quarantineReason: "Data source record not found; quarantined for review.",
      effectiveStatus: "pending_review",
    };
  }

  const now = Date.now();
  const isExpired =
    src.permissionExpiresAt && new Date(src.permissionExpiresAt).getTime() < now;

  if (isExpired) {
    return {
      allowedToPublish: false,
      imageReuseAllowed: false,
      quarantineReason: `Source permission expired on ${new Date(src.permissionExpiresAt!).toISOString().slice(0, 10)}.`,
      effectiveStatus: "expired",
    };
  }

  const status = (src.authorizationStatus || "pending_review") as AuthorizationStatus;
  if (!src.isAuthorized || status !== "approved") {
    return {
      allowedToPublish: false,
      imageReuseAllowed: false,
      quarantineReason: `Source "${src.name}" status is "${status}" (must be approved to publish).`,
      effectiveStatus: status,
    };
  }

  return {
    allowedToPublish: true,
    imageReuseAllowed: Boolean(src.imageReuseAllowed),
    quarantineReason: null,
    effectiveStatus: "approved",
  };
}
