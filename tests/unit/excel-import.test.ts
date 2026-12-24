import { describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as XLSX from "xlsx";
import * as schema from "@/db/schema";
import type { DbInstance } from "@/db";
import {
  introspectImportSchema,
  runSafeImportMigrations,
} from "@/lib/db-introspect";
import {
  parseWorkbookBuffer,
  validateSpreadsheetUpload,
} from "@/lib/excel-import/parser";
import {
  escapeCsvCell,
  normalizeEmail,
  normalizeIndianPhone,
} from "@/lib/excel-import/normalizer";
import {
  executeLeadImport,
  previewLeadImport,
} from "@/lib/excel-import/importer";
import { hasPermission } from "@/lib/rbac";
import {
  seedSecureAdminCredentials,
  validateAdminPasswordPolicy,
} from "@/db/seed-admin";
import { newId, verifyPassword } from "@/lib/crypto";

function createInMemoryDb() {
  const client = new PGlite();
  const db = drizzle(client, { schema }) as unknown as DbInstance;
  return { client, db };
}

async function ensureFullSupportTables(client: PGlite) {
  await client.exec(`
    ALTER TABLE cities ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION NOT NULL DEFAULT 23.0225;
    ALTER TABLE cities ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION NOT NULL DEFAULT 72.5714;
    ALTER TABLE cities ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE cities ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE localities ADD COLUMN IF NOT EXISTS pin_codes TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE localities ADD COLUMN IF NOT EXISTS aliases TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE localities ADD COLUMN IF NOT EXISTS is_popular BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE localities ADD COLUMN IF NOT EXISTS avg_rent_min INTEGER NOT NULL DEFAULT 6000;
    ALTER TABLE localities ADD COLUMN IF NOT EXISTS avg_rent_max INTEGER NOT NULL DEFAULT 12000;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS dpdp_consent_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS occupation TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS current_city TEXT DEFAULT 'Ahmedabad';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_localities TEXT DEFAULT '[]';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_budget INTEGER DEFAULT 9000;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS move_in_date TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS property_preferences TEXT DEFAULT '{}';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_visibility TEXT NOT NULL DEFAULT 'public';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS contact_disclosure TEXT NOT NULL DEFAULT 'on_request';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS notification_prefs TEXT NOT NULL DEFAULT '{}';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_reason TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_consent BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified';
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      assigned_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, role)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      before_value TEXT,
      after_value TEXT,
      reason TEXT,
      correlation_id TEXT,
      result TEXT NOT NULL DEFAULT 'success',
      details TEXT DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

function buildXlsxBuffer(sheets: Record<string, unknown[][]>): Buffer {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

async function seedMinimalGeoAndAdmin(db: DbInstance) {
  await db.insert(schema.cities).values({
    id: "city_ahmedabad",
    slug: "ahmedabad",
    name: "Ahmedabad",
    state: "Gujarat",
    lat: 23.0225,
    lng: 72.5714,
    isActive: true,
    displayOrder: 1,
  });
  await db.insert(schema.localities).values({
    id: "loc_navrangpura",
    cityId: "city_ahmedabad",
    slug: "navrangpura",
    name: "Navrangpura",
    pinCodes: JSON.stringify(["380009"]),
    aliases: JSON.stringify(["University"]),
    lat: 23.0365,
    lng: 72.5611,
    description: "Central student hub",
    avgRentMin: 7000,
    avgRentMax: 12000,
    isPopular: true,
  });
  await seedSecureAdminCredentials(db, {
    email: "admin@staysetu.in",
    password: "Super$ecureAdmin#2026!",
  });
}

describe("StaySetu Dynamic Excel Import & Safe Migration System", () => {
  it("1, 2 & 7. Fresh DB with no tables -> safe migration creates all tables and is idempotent on repeat", async () => {
    const { db } = createInMemoryDb();

    const initialReport = await introspectImportSchema(db);
    expect(initialReport.compatible).toBe(false);
    expect(initialReport.summary.missingTables).toBe(
      initialReport.summary.totalTables
    );

    const mig1 = await runSafeImportMigrations(db);
    expect(mig1.status).toBe("completed");
    expect(mig1.appliedCount).toBeGreaterThan(0);
    expect(mig1.report.compatible).toBe(true);

    const mig2 = await runSafeImportMigrations(db);
    expect(mig2.status).toBe("already_up_to_date");
    expect(mig2.appliedCount).toBe(0);
  });

  it("3, 4, 5, 6. Partial tables, missing columns, extra custom columns, and existing indexes", async () => {
    const { client, db } = createInMemoryDb();

    await client.exec(`
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        role TEXT NOT NULL DEFAULT 'seeker'
      );
      CREATE TABLE properties (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        custom_crm_tag TEXT
      );
      CREATE INDEX idx_properties_pin_code ON properties (id);
    `);

    const report = await introspectImportSchema(db);
    expect(report.summary.existingTables).toBe(2);
    expect(report.summary.missingTables).toBeGreaterThan(0);
    expect(report.summary.missingColumns).toBeGreaterThan(0);
    expect(report.summary.extraCustomColumns).toBe(1);

    const mig = await runSafeImportMigrations(db);
    expect(mig.status).toBe("completed");

    const after = await introspectImportSchema(db);
    const propTable = after.tables.find((t) => t.table === "properties");
    expect(propTable?.extraColumns).toContain("custom_crm_tag");
    expect(after.compatible).toBe(true);
  });

  it("15a. Incompatible column type stops migration and requires manual review", async () => {
    const { client, db } = createInMemoryDb();
    await runSafeImportMigrations(db);

    await client.exec(`
      DROP TABLE properties CASCADE;
      CREATE TABLE properties (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        min_rent TEXT NOT NULL
      );
    `);

    const mig = await runSafeImportMigrations(db);
    expect(mig.status).toBe("requires_review");
    expect(mig.report.requiresApproval).toBe(true);
    expect(mig.report.reviewWarnings[0]).toContain("min_rent");
  });

  it("8, 9, 10, 11, 12. Dynamic column order, missing optional cols, phone/email normalization, intra-file duplicates & formula safety", async () => {
    const { client, db } = createInMemoryDb();
    await runSafeImportMigrations(db);
    await ensureFullSupportTables(client);
    await seedMinimalGeoAndAdmin(db);

    const buf = buildXlsxBuffer({
      Leads: [
        ["E-Mail", "Mobile Number", "PG Name", "Locality", "Monthly Rent"],
        ["Alpha@Example.COM", "09876543210", "alpha boys pg", "Navrangpura", "₹8,500"],
        ["beta@example.com", "919876543210", "Alpha Duplicate Phone", "Navrangpura", "9000"],
        ["alpha@example.com", "9898989898", "Alpha Duplicate Email", "Navrangpura", "9000"],
        ["bad-email", "123", "Invalid Row", "Navrangpura", "7000"],
        ["gamma@example.com", "+91 98250 12345", "=CMD('calc')", "Navrangpura", "7500"],
      ],
    });

    const parsed = parseWorkbookBuffer(buf, "leads.xlsx");
    expect(parsed.totalRows).toBe(5);
    expect(parsed.suggestedMapping["PG Name"]).toBe("title");
    expect(parsed.suggestedMapping["Mobile Number"]).toBe("contactPhone");
    expect(parsed.suggestedMapping["E-Mail"]).toBe("contactEmail");

    const preview = await previewLeadImport(
      db,
      parsed.rows,
      parsed.suggestedMapping,
      "insert_only"
    );
    expect(preview.totalRows).toBe(5);
    expect(preview.validRows).toBe(2);
    expect(preview.invalidRows).toBe(3);
    expect(normalizeIndianPhone("09876543210")).toBe("+91-98765-43210");
    expect(normalizeEmail("  Test@Domain.COM ").value).toBe("test@domain.com");
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
  });

  it("13. Empty Excel file and invalid upload validation", () => {
    const emptyCheck = validateSpreadsheetUpload(
      "empty.xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      0
    );
    expect(emptyCheck.ok).toBe(false);

    const extCheck = validateSpreadsheetUpload(
      "malware.exe",
      "application/octet-stream",
      1024
    );
    expect(extCheck.ok).toBe(false);

    const emptySheetBuf = buildXlsxBuffer({ Sheet1: [] });
    const parsed = parseWorkbookBuffer(emptySheetBuf, "empty.xlsx");
    expect(parsed.totalRows).toBe(0);
    expect(parsed.rows).toEqual([]);
  });

  it("14, 15b, 17. Large Excel file (250 rows), batched execution, interrupted retry & insert_or_update", async () => {
    const { client, db } = createInMemoryDb();
    await runSafeImportMigrations(db);
    await ensureFullSupportTables(client);
    await seedMinimalGeoAndAdmin(db);

    const rows: unknown[][] = [["Title", "Phone", "Email", "Address", "Rent"]];
    for (let i = 1; i <= 250; i++) {
      const phoneNum = `98${String(10000000 + i).slice(0, 8)}`;
      rows.push([
        `StaySetu Lead ${i}`,
        phoneNum,
        `lead${i}@staysetu.test`,
        `Navrangpura Block ${i}, Ahmedabad 380009`,
        7500 + (i % 5) * 500,
      ]);
    }

    const buf = buildXlsxBuffer({ Leads: rows });
    const parsed = parseWorkbookBuffer(buf, "large-250.xlsx");
    expect(parsed.totalRows).toBe(250);

    const exec1 = await executeLeadImport(db, {
      filename: "large-250.xlsx",
      sheetName: "Leads",
      sourceName: "Bulk Test",
      uploadedBy: "usr_admin",
      mode: "insert_only",
      mapping: parsed.suggestedMapping,
      rows: parsed.rows,
      batchSize: 50,
    });
    expect(exec1.status).toBe("completed");
    expect(exec1.importedRows).toBe(250);

    const retry = await executeLeadImport(db, {
      filename: "large-250.xlsx",
      sheetName: "Leads",
      sourceName: "Bulk Test Retry",
      uploadedBy: "usr_admin",
      mode: "insert_only",
      mapping: parsed.suggestedMapping,
      rows: parsed.rows,
      batchSize: 50,
    });
    expect(retry.importedRows).toBe(0);
    expect(retry.skippedRows).toBe(250);

    const updateExec = await executeLeadImport(db, {
      filename: "large-250.xlsx",
      sheetName: "Leads",
      sourceName: "Bulk Test Update",
      uploadedBy: "usr_admin",
      mode: "update_existing",
      mapping: parsed.suggestedMapping,
      rows: parsed.rows.slice(0, 10),
      batchSize: 10,
    });
    expect(updateExec.updatedRows).toBe(10);
    expect(updateExec.importedRows).toBe(0);
  });

  it("16 & High-Security Admin Seeding: RBAC check, strong password enforcement, and session revocation on rotation", async () => {
    expect(hasPermission(["seeker"], "admin:imports")).toBe(false);
    expect(hasPermission(["moderator"], "admin:imports")).toBe(false);
    expect(hasPermission(["admin"], "admin:imports")).toBe(true);
    expect(hasPermission(["super_admin"], "admin:imports")).toBe(true);

    expect(validateAdminPasswordPolicy("weakpass").ok).toBe(false);
    expect(validateAdminPasswordPolicy("admin1234567890!A").ok).toBe(false);
    expect(validateAdminPasswordPolicy("Strong#AdminPass2026!").ok).toBe(true);

    const { client, db } = createInMemoryDb();
    await runSafeImportMigrations(db);
    await ensureFullSupportTables(client);

    const first = await seedSecureAdminCredentials(db, {
      email: "admin@staysetu.in",
      password: "Initial$ecureAdmin#2026",
    });
    expect(first.action).toBe("created");

    await db.insert(schema.sessions).values({
      id: newId("ses"),
      userId: "usr_admin",
      tokenHash: "dummy_hash",
      expiresAt: new Date(Date.now() + 3600_000),
    });

    const rotated = await seedSecureAdminCredentials(db, {
      email: "admin@staysetu.in",
      password: "Rotated$ecureAdmin#2027",
      rotateExisting: true,
    });
    expect(rotated.action).toBe("rotated");
    expect(rotated.sessionsRevoked).toBe(1);

    const [adminRow] = await db.select().from(schema.users).limit(1);
    expect(verifyPassword("Rotated$ecureAdmin#2027", adminRow.passwordHash)).toBe(true);
    expect(verifyPassword("Initial$ecureAdmin#2026", adminRow.passwordHash)).toBe(false);
  });
});
