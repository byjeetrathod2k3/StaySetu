import crypto from "node:crypto";
import { sql } from "drizzle-orm";
import type { DbInstance } from "@/db";
import { newId } from "@/lib/crypto";

export interface ExpectedColumn {
  name: string;
  acceptedTypes: string[];
  nullable: boolean;
  addColumnSql: string;
}

export interface ExpectedIndex {
  name: string;
  createSql: string;
}

export interface ExpectedForeignKey {
  column: string;
  refTable: string;
  refColumn: string;
  constraintName: string;
  addConstraintSql: string;
}

export interface ExpectedTable {
  name: string;
  createTableSql: string;
  columns: ExpectedColumn[];
  indexes: ExpectedIndex[];
  foreignKeys?: ExpectedForeignKey[];
}

export type SchemaActionType =
  | "create_table"
  | "add_column"
  | "create_index"
  | "add_foreign_key"
  | "type_mismatch_review";

export interface PlannedSchemaAction {
  type: SchemaActionType;
  table: string;
  target: string;
  reason: string;
  sql?: string;
  destructive: boolean;
}

export interface TableInspection {
  table: string;
  exists: boolean;
  existingColumns: { name: string; dataType: string; isNullable: boolean }[];
  missingColumns: string[];
  extraColumns: string[];
  typeMismatches: { column: string; actualType: string; expectedTypes: string[] }[];
  missingIndexes: string[];
  missingForeignKeys: string[];
}

export interface SchemaIntrospectionReport {
  checkedAt: string;
  compatible: boolean;
  requiresApproval: boolean;
  backupRecommended: boolean;
  summary: {
    totalTables: number;
    existingTables: number;
    missingTables: number;
    missingColumns: number;
    missingIndexes: number;
    typeMismatches: number;
    extraCustomColumns: number;
  };
  tables: TableInspection[];
  plannedActions: PlannedSchemaAction[];
  safeSqlStatements: string[];
  reviewWarnings: string[];
}

const TEXT_TYPES = ["text", "character varying", "varchar", "char"];
const INT_TYPES = ["integer", "int4", "bigint", "int8", "smallint", "int2"];
const BOOL_TYPES = ["boolean", "bool"];
const FLOAT_TYPES = ["double precision", "float8", "real", "float4", "numeric"];
const TS_TYPES = [
  "timestamp with time zone",
  "timestamptz",
  "timestamp without time zone",
  "timestamp",
];

export const REQUIRED_IMPORT_SCHEMA: ExpectedTable[] = [
  {
    name: "users",
    createTableSql: `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'seeker',
      occupation TEXT DEFAULT 'student',
      bio TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      suspended_reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "email", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;" },
      { name: "password_hash", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;" },
      { name: "name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;" },
      { name: "phone", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;" },
      { name: "role", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'seeker';" },
    ],
    indexes: [],
  },
  {
    name: "cities",
    createTableSql: `CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL DEFAULT 'Gujarat',
      is_active BOOLEAN NOT NULL DEFAULT TRUE
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE cities ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE cities ADD COLUMN IF NOT EXISTS name TEXT;" },
      { name: "slug", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE cities ADD COLUMN IF NOT EXISTS slug TEXT;" },
      { name: "state", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE cities ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Gujarat';" },
    ],
    indexes: [],
  },
  {
    name: "localities",
    createTableSql: `CREATE TABLE IF NOT EXISTS localities (
      id TEXT PRIMARY KEY,
      city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      avg_rent_pg INTEGER NOT NULL DEFAULT 8000,
      avg_rent_flat INTEGER NOT NULL DEFAULT 15000,
      safety_score DOUBLE PRECISION NOT NULL DEFAULT 4.2,
      transit_score DOUBLE PRECISION NOT NULL DEFAULT 4.0,
      student_friendly BOOLEAN NOT NULL DEFAULT TRUE,
      description TEXT NOT NULL DEFAULT ''
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "city_id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS city_id TEXT;" },
      { name: "name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS name TEXT;" },
      { name: "slug", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS slug TEXT;" },
      { name: "lat", acceptedTypes: FLOAT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION NOT NULL DEFAULT 23.0225;" },
      { name: "lng", acceptedTypes: FLOAT_TYPES, nullable: false, addColumnSql: "ALTER TABLE localities ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION NOT NULL DEFAULT 72.5714;" },
    ],
    indexes: [],
  },
  {
    name: "data_sources",
    createTableSql: `CREATE TABLE IF NOT EXISTS data_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source_type TEXT NOT NULL,
      license TEXT NOT NULL,
      attribution TEXT,
      is_authorized BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS name TEXT;" },
      { name: "source_type", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'excel_import';" },
      { name: "license", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS license TEXT NOT NULL DEFAULT 'Admin-Authorized Import';" },
      { name: "attribution", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS attribution TEXT;" },
      { name: "is_authorized", acceptedTypes: BOOL_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS is_authorized BOOLEAN NOT NULL DEFAULT TRUE;" },
    ],
    indexes: [],
  },
  {
    name: "properties",
    createTableSql: `CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      city_id TEXT NOT NULL REFERENCES cities(id),
      locality_id TEXT NOT NULL REFERENCES localities(id),
      source_id TEXT REFERENCES data_sources(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      property_type TEXT NOT NULL,
      gender_policy TEXT NOT NULL,
      listing_by TEXT NOT NULL DEFAULT 'owner',
      address_line TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      min_rent INTEGER NOT NULL,
      max_rent INTEGER NOT NULL,
      security_deposit INTEGER NOT NULL DEFAULT 0,
      electricity_charges TEXT DEFAULT 'Extra as per meter',
      food_included BOOLEAN NOT NULL DEFAULT FALSE,
      food_type TEXT DEFAULT 'veg_only',
      meal_details TEXT,
      furnished_status TEXT NOT NULL DEFAULT 'fully_furnished',
      curfew_time TEXT DEFAULT 'No curfew',
      visitor_policy TEXT DEFAULT 'Daytime visitors allowed in common area',
      house_rules TEXT NOT NULL DEFAULT '[]',
      images TEXT NOT NULL DEFAULT '[]',
      contact_consent BOOLEAN NOT NULL DEFAULT FALSE,
      contact_phone TEXT,
      contact_email TEXT,
      whatsapp_number TEXT,
      external_id TEXT,
      lead_source TEXT,
      state_name TEXT,
      import_batch_id TEXT,
      available_from TIMESTAMPTZ DEFAULT NOW(),
      total_beds INTEGER NOT NULL DEFAULT 0,
      available_beds INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      views_count INTEGER NOT NULL DEFAULT 0,
      last_confirmed_at TIMESTAMPTZ DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "slug", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS slug TEXT;" },
      { name: "title", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS title TEXT;" },
      { name: "property_type", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS property_type TEXT NOT NULL DEFAULT 'pg';" },
      { name: "gender_policy", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS gender_policy TEXT NOT NULL DEFAULT 'co_ed';" },
      { name: "address_line", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS address_line TEXT NOT NULL DEFAULT '';" },
      { name: "pin_code", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS pin_code TEXT NOT NULL DEFAULT '380009';" },
      { name: "min_rent", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS min_rent INTEGER NOT NULL DEFAULT 7500;" },
      { name: "max_rent", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS max_rent INTEGER NOT NULL DEFAULT 12000;" },
      { name: "contact_consent", acceptedTypes: BOOL_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS contact_consent BOOLEAN NOT NULL DEFAULT FALSE;" },
      { name: "contact_phone", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS contact_phone TEXT;" },
      { name: "contact_email", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS contact_email TEXT;" },
      { name: "whatsapp_number", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;" },
      { name: "external_id", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS external_id TEXT;" },
      { name: "lead_source", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS lead_source TEXT;" },
      { name: "state_name", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS state_name TEXT;" },
      { name: "import_batch_id", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS import_batch_id TEXT;" },
      { name: "status", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending_review';" },
      { name: "updated_at", acceptedTypes: TS_TYPES, nullable: false, addColumnSql: "ALTER TABLE properties ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();" },
    ],
    indexes: [
      { name: "idx_properties_contact_phone", createSql: "CREATE INDEX IF NOT EXISTS idx_properties_contact_phone ON properties (contact_phone);" },
      { name: "idx_properties_contact_email", createSql: "CREATE INDEX IF NOT EXISTS idx_properties_contact_email ON properties (contact_email);" },
      { name: "idx_properties_external_id", createSql: "CREATE INDEX IF NOT EXISTS idx_properties_external_id ON properties (external_id);" },
      { name: "idx_properties_pin_code", createSql: "CREATE INDEX IF NOT EXISTS idx_properties_pin_code ON properties (pin_code);" },
    ],
  },
  {
    name: "data_imports",
    createTableSql: `CREATE TABLE IF NOT EXISTS data_imports (
      id TEXT PRIMARY KEY,
      source_id TEXT REFERENCES data_sources(id),
      uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      filename TEXT NOT NULL,
      sheet_name TEXT,
      import_mode TEXT NOT NULL DEFAULT 'insert_only',
      total_rows INTEGER NOT NULL DEFAULT 0,
      imported_rows INTEGER NOT NULL DEFAULT 0,
      updated_rows INTEGER NOT NULL DEFAULT 0,
      skipped_rows INTEGER NOT NULL DEFAULT 0,
      failed_rows INTEGER NOT NULL DEFAULT 0,
      mapping_config TEXT,
      migration_status TEXT NOT NULL DEFAULT 'verified',
      error_summary TEXT,
      status TEXT NOT NULL DEFAULT 'completed',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "source_id", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS source_id TEXT;" },
      { name: "uploaded_by", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS uploaded_by TEXT;" },
      { name: "filename", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS filename TEXT NOT NULL DEFAULT 'import.xlsx';" },
      { name: "sheet_name", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS sheet_name TEXT;" },
      { name: "import_mode", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS import_mode TEXT NOT NULL DEFAULT 'insert_only';" },
      { name: "total_rows", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS total_rows INTEGER NOT NULL DEFAULT 0;" },
      { name: "imported_rows", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS imported_rows INTEGER NOT NULL DEFAULT 0;" },
      { name: "updated_rows", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS updated_rows INTEGER NOT NULL DEFAULT 0;" },
      { name: "skipped_rows", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS skipped_rows INTEGER NOT NULL DEFAULT 0;" },
      { name: "failed_rows", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS failed_rows INTEGER NOT NULL DEFAULT 0;" },
      { name: "mapping_config", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS mapping_config TEXT;" },
      { name: "migration_status", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS migration_status TEXT NOT NULL DEFAULT 'verified';" },
      { name: "error_summary", acceptedTypes: TEXT_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS error_summary TEXT;" },
      { name: "status", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed';" },
      { name: "created_at", acceptedTypes: TS_TYPES, nullable: false, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();" },
      { name: "completed_at", acceptedTypes: TS_TYPES, nullable: true, addColumnSql: "ALTER TABLE data_imports ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;" },
    ],
    indexes: [],
  },
  {
    name: "import_mapping_templates",
    createTableSql: `CREATE TABLE IF NOT EXISTS import_mapping_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      sheet_pattern TEXT,
      mapping_json TEXT NOT NULL,
      default_mode TEXT NOT NULL DEFAULT 'insert_only',
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_mapping_templates ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_mapping_templates ADD COLUMN IF NOT EXISTS name TEXT;" },
      { name: "mapping_json", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_mapping_templates ADD COLUMN IF NOT EXISTS mapping_json TEXT NOT NULL DEFAULT '{}';" },
      { name: "default_mode", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_mapping_templates ADD COLUMN IF NOT EXISTS default_mode TEXT NOT NULL DEFAULT 'insert_only';" },
    ],
    indexes: [
      { name: "idx_import_mapping_templates_name", createSql: "CREATE INDEX IF NOT EXISTS idx_import_mapping_templates_name ON import_mapping_templates (name);" },
    ],
  },
  {
    name: "import_row_errors",
    createTableSql: `CREATE TABLE IF NOT EXISTS import_row_errors (
      id TEXT PRIMARY KEY,
      import_id TEXT NOT NULL REFERENCES data_imports(id) ON DELETE CASCADE,
      row_number INTEGER NOT NULL,
      raw_data_json TEXT NOT NULL,
      error_code TEXT NOT NULL,
      error_message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "import_id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS import_id TEXT;" },
      { name: "row_number", acceptedTypes: INT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS row_number INTEGER NOT NULL DEFAULT 0;" },
      { name: "raw_data_json", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS raw_data_json TEXT NOT NULL DEFAULT '{}';" },
      { name: "error_code", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS error_code TEXT NOT NULL DEFAULT 'VALIDATION_ERROR';" },
      { name: "error_message", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE import_row_errors ADD COLUMN IF NOT EXISTS error_message TEXT NOT NULL DEFAULT '';" },
    ],
    indexes: [
      { name: "idx_import_row_errors_import_id", createSql: "CREATE INDEX IF NOT EXISTS idx_import_row_errors_import_id ON import_row_errors (import_id);" },
    ],
  },
  {
    name: "schema_migration_runs",
    createTableSql: `CREATE TABLE IF NOT EXISTS schema_migration_runs (
      id TEXT PRIMARY KEY,
      migration_name TEXT NOT NULL,
      checksum TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed',
      applied_sql TEXT,
      report_json TEXT,
      executed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    );`,
    columns: [
      { name: "id", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE schema_migration_runs ADD COLUMN IF NOT EXISTS id TEXT;" },
      { name: "migration_name", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE schema_migration_runs ADD COLUMN IF NOT EXISTS migration_name TEXT;" },
      { name: "checksum", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE schema_migration_runs ADD COLUMN IF NOT EXISTS checksum TEXT;" },
      { name: "status", acceptedTypes: TEXT_TYPES, nullable: false, addColumnSql: "ALTER TABLE schema_migration_runs ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed';" },
    ],
    indexes: [
      { name: "idx_schema_migration_runs_name", createSql: "CREATE INDEX IF NOT EXISTS idx_schema_migration_runs_name ON schema_migration_runs (migration_name);" },
    ],
  },
];

function extractRows<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result && typeof result === "object" && "rows" in result && Array.isArray((result as { rows: unknown[] }).rows)) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

export async function introspectImportSchema(db: DbInstance): Promise<SchemaIntrospectionReport> {
  const tableRows = extractRows<{ table_name: string }>(
    await db.execute(sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `)
  );
  const existingTableSet = new Set(tableRows.map((r) => r.table_name));

  const columnRows = extractRows<{
    table_name: string;
    column_name: string;
    data_type: string;
    is_nullable: string;
  }>(
    await db.execute(sql`
      SELECT table_name, column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position
    `)
  );

  const indexRows = extractRows<{ tablename: string; indexname: string }>(
    await db.execute(sql`
      SELECT tablename, indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
    `)
  );

  const fkRows = extractRows<{ table_name: string; constraint_name: string }>(
    await db.execute(sql`
      SELECT table_name, constraint_name
      FROM information_schema.table_constraints
      WHERE table_schema = 'public' AND constraint_type = 'FOREIGN KEY'
    `)
  );

  const colsByTable = new Map<string, { name: string; dataType: string; isNullable: boolean }[]>();
  for (const col of columnRows) {
    const list = colsByTable.get(col.table_name) || [];
    list.push({
      name: col.column_name,
      dataType: col.data_type.toLowerCase(),
      isNullable: col.is_nullable === "YES",
    });
    colsByTable.set(col.table_name, list);
  }

  const indexesByTable = new Map<string, Set<string>>();
  for (const idx of indexRows) {
    const set = indexesByTable.get(idx.tablename) || new Set();
    set.add(idx.indexname);
    indexesByTable.set(idx.tablename, set);
  }

  const fksByTable = new Map<string, Set<string>>();
  for (const fk of fkRows) {
    const set = fksByTable.get(fk.table_name) || new Set();
    set.add(fk.constraint_name);
    fksByTable.set(fk.table_name, set);
  }

  const tables: TableInspection[] = [];
  const plannedActions: PlannedSchemaAction[] = [];
  const safeSqlStatements: string[] = [];
  const reviewWarnings: string[] = [];

  let existingTables = 0;
  let missingTables = 0;
  let missingColumnsCount = 0;
  let missingIndexesCount = 0;
  let typeMismatchesCount = 0;
  let extraCustomColumnsCount = 0;

  for (const expected of REQUIRED_IMPORT_SCHEMA) {
    const exists = existingTableSet.has(expected.name);
    if (!exists) {
      missingTables++;
      plannedActions.push({
        type: "create_table",
        table: expected.name,
        target: expected.name,
        reason: `Table '${expected.name}' does not exist in public schema.`,
        sql: expected.createTableSql,
        destructive: false,
      });
      safeSqlStatements.push(expected.createTableSql);

      for (const idx of expected.indexes) {
        missingIndexesCount++;
        plannedActions.push({
          type: "create_index",
          table: expected.name,
          target: idx.name,
          reason: `Index '${idx.name}' will be created for '${expected.name}'.`,
          sql: idx.createSql,
          destructive: false,
        });
        safeSqlStatements.push(idx.createSql);
      }

      tables.push({
        table: expected.name,
        exists: false,
        existingColumns: [],
        missingColumns: expected.columns.map((c) => c.name),
        extraColumns: [],
        typeMismatches: [],
        missingIndexes: expected.indexes.map((i) => i.name),
        missingForeignKeys: [],
      });
      continue;
    }

    existingTables++;
    const existingCols = colsByTable.get(expected.name) || [];
    const existingColMap = new Map(existingCols.map((c) => [c.name, c]));
    const expectedColNames = new Set(expected.columns.map((c) => c.name));

    const missingColumns: string[] = [];
    const typeMismatches: { column: string; actualType: string; expectedTypes: string[] }[] = [];

    for (const expCol of expected.columns) {
      const actual = existingColMap.get(expCol.name);
      if (!actual) {
        missingColumns.push(expCol.name);
        missingColumnsCount++;
        plannedActions.push({
          type: "add_column",
          table: expected.name,
          target: expCol.name,
          reason: `Column '${expected.name}.${expCol.name}' is missing and can be safely added.`,
          sql: expCol.addColumnSql,
          destructive: false,
        });
        safeSqlStatements.push(expCol.addColumnSql);
      } else if (!expCol.acceptedTypes.includes(actual.dataType)) {
        typeMismatches.push({
          column: expCol.name,
          actualType: actual.dataType,
          expectedTypes: expCol.acceptedTypes,
        });
        typeMismatchesCount++;
        const warning = `Incompatible column type on '${expected.name}.${expCol.name}': found '${actual.dataType}', expected one of [${expCol.acceptedTypes.join(", ")}]. Manual review required before altering.`;
        reviewWarnings.push(warning);
        plannedActions.push({
          type: "type_mismatch_review",
          table: expected.name,
          target: expCol.name,
          reason: warning,
          destructive: true,
        });
      }
    }

    const extraColumns = existingCols
      .filter((c) => !expectedColNames.has(c.name))
      .map((c) => c.name);
    extraCustomColumnsCount += extraColumns.length;

    const existingIdxSet = indexesByTable.get(expected.name) || new Set<string>();
    const missingIndexes: string[] = [];
    for (const idx of expected.indexes) {
      if (!existingIdxSet.has(idx.name)) {
        missingIndexes.push(idx.name);
        missingIndexesCount++;
        plannedActions.push({
          type: "create_index",
          table: expected.name,
          target: idx.name,
          reason: `Index '${idx.name}' is missing on '${expected.name}'.`,
          sql: idx.createSql,
          destructive: false,
        });
        safeSqlStatements.push(idx.createSql);
      }
    }

    const existingFkSet = fksByTable.get(expected.name) || new Set<string>();
    const missingForeignKeys: string[] = [];
    for (const fk of expected.foreignKeys || []) {
      if (!existingFkSet.has(fk.constraintName)) {
        missingForeignKeys.push(fk.constraintName);
      }
    }

    tables.push({
      table: expected.name,
      exists: true,
      existingColumns: existingCols,
      missingColumns,
      extraColumns,
      typeMismatches,
      missingIndexes,
      missingForeignKeys,
    });
  }

  const requiresApproval = typeMismatchesCount > 0;
  const compatible =
    missingTables === 0 &&
    missingColumnsCount === 0 &&
    missingIndexesCount === 0 &&
    !requiresApproval;

  return {
    checkedAt: new Date().toISOString(),
    compatible,
    requiresApproval,
    backupRecommended: safeSqlStatements.length > 0 || requiresApproval,
    summary: {
      totalTables: REQUIRED_IMPORT_SCHEMA.length,
      existingTables,
      missingTables,
      missingColumns: missingColumnsCount,
      missingIndexes: missingIndexesCount,
      typeMismatches: typeMismatchesCount,
      extraCustomColumns: extraCustomColumnsCount,
    },
    tables,
    plannedActions,
    safeSqlStatements,
    reviewWarnings,
  };
}

export interface SafeMigrationResult {
  status: "already_up_to_date" | "completed" | "requires_review" | "failed";
  appliedCount: number;
  appliedStatements: string[];
  report: SchemaIntrospectionReport;
  migrationRunId?: string;
  error?: string;
}

export async function runSafeImportMigrations(
  db: DbInstance,
  executedBy?: string | null
): Promise<SafeMigrationResult> {
  const report = await introspectImportSchema(db);

  if (report.requiresApproval) {
    return {
      status: "requires_review",
      appliedCount: 0,
      appliedStatements: [],
      report,
    };
  }

  if (report.safeSqlStatements.length === 0) {
    return {
      status: "already_up_to_date",
      appliedCount: 0,
      appliedStatements: [],
      report,
    };
  }

  const appliedSqlText = report.safeSqlStatements.join("\n");
  const checksum = crypto
    .createHash("sha256")
    .update(appliedSqlText)
    .digest("hex");

  // Best-effort PostgreSQL advisory lock to prevent concurrent migrations
  let lockAcquired = false;
  try {
    const lockRes = extractRows<{ locked: boolean }>(
      await db.execute(sql`SELECT pg_try_advisory_lock(918273645) AS locked`)
    );
    lockAcquired = lockRes[0]?.locked === true;
    if (lockRes.length > 0 && !lockAcquired) {
      return {
        status: "failed",
        appliedCount: 0,
        appliedStatements: [],
        report,
        error: "Another migration process is currently running.",
      };
    }
  } catch {
    // Embedded PGlite or restricted roles may not expose advisory locks; proceed in transaction.
  }

  const runId = newId("mig");
  try {
    await db.transaction(async (tx) => {
      for (const stmt of report.safeSqlStatements) {
        await tx.execute(sql.raw(stmt));
      }
      await tx.execute(
        sql`INSERT INTO schema_migration_runs (id, migration_name, checksum, status, applied_sql, report_json, executed_by, started_at, completed_at)
            VALUES (${runId}, ${"004_excel_import_and_migrations"}, ${checksum}, ${"completed"}, ${appliedSqlText}, ${JSON.stringify(report.summary)}, ${executedBy ?? null}, NOW(), NOW())`
      );
    });

    const postReport = await introspectImportSchema(db);
    return {
      status: "completed",
      appliedCount: report.safeSqlStatements.length,
      appliedStatements: report.safeSqlStatements,
      report: postReport,
      migrationRunId: runId,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Migration execution failed";
    return {
      status: "failed",
      appliedCount: 0,
      appliedStatements: [],
      report,
      error: message,
    };
  } finally {
    if (lockAcquired) {
      try {
        await db.execute(sql`SELECT pg_advisory_unlock(918273645)`);
      } catch {
        // ignore unlock failure
      }
    }
  }
}
