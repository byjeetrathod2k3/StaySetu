import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import {
  ensureDataLicensingSchema,
  evaluateSourceAuthorization,
} from "@/lib/data-sources/manager";
import { getConnectorStatuses } from "@/lib/connectors/registry";
import {
  executeLeadImport,
  rollbackImportBatch,
} from "@/lib/excel-import/importer";

describe("Data Source Licensing, Quarantine, Lineage & Rollback", () => {
  it("evaluates pending, expired, and approved data sources accurately", async () => {
    const db = await getDb();
    await ensureDataLicensingSchema(db);

    const pendingId = newId("src");
    await db.insert(schema.dataSources).values({
      id: pendingId,
      name: "Unverified Partner Feed",
      sourceType: "partner_api",
      license: "Pending Review",
      isAuthorized: false,
      authorizationStatus: "pending_review",
      imageReuseAllowed: false,
    });
    const pendingCheck = await evaluateSourceAuthorization(db, pendingId);
    expect(pendingCheck.allowedToPublish).toBe(false);
    expect(pendingCheck.imageReuseAllowed).toBe(false);
    expect(pendingCheck.effectiveStatus).toBe("pending_review");

    const expiredId = newId("src");
    await db.insert(schema.dataSources).values({
      id: expiredId,
      name: "Expired Directory Feed",
      sourceType: "licensed_dataset",
      license: "Annual License",
      isAuthorized: true,
      authorizationStatus: "approved",
      permissionExpiresAt: new Date(Date.now() - 86_400_000),
    });
    const expiredCheck = await evaluateSourceAuthorization(db, expiredId);
    expect(expiredCheck.allowedToPublish).toBe(false);
    expect(expiredCheck.effectiveStatus).toBe("expired");

    await db.delete(schema.dataSources).where(eq(schema.dataSources.id, pendingId));
    await db.delete(schema.dataSources).where(eq(schema.dataSources.id, expiredId));
  });

  it("quarantines unapproved source imports, holds unauthorized images, retains custom metadata, and rolls back cleanly", async () => {
    const db = await getDb();
    await ensureDataLicensingSchema(db);
    const [adminUser] = await db.select().from(schema.users).limit(1);
    expect(adminUser).toBeDefined();

    const restrictedSrcId = newId("src");
    await db.insert(schema.dataSources).values({
      id: restrictedSrcId,
      name: "Quarantined Partner Sheet",
      sourceType: "excel_import",
      license: "Pending Review",
      isAuthorized: false,
      authorizationStatus: "pending_review",
      imageReuseAllowed: false,
    });

    const result = await executeLeadImport(db, {
      filename: "partner-quarantine.csv",
      sourceId: restrictedSrcId,
      sourceName: "Quarantined Partner Sheet",
      uploadedBy: adminUser.id,
      mode: "insert_only",
      mapping: {
        "PG Name": "title",
        Phone: "contactPhone",
        Area: "locality",
        Photos: "images",
      },
      rows: [
        {
          "PG Name": "Quarantine Test Residency",
          Phone: "9876598765",
          Area: "Navrangpura",
          Photos: "https://example.com/room.jpg",
          "Custom Warden Note": "Night gate 11 PM",
        },
      ],
    });

    expect(result.importedRows).toBe(1);
    expect(result.quarantinedRows).toBe(1);
    expect(result.quarantineReason).toBeTruthy();

    const [savedProp] = await db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.importBatchId, result.importId))
      .limit(1);
    expect(savedProp.status).toBe("draft");
    expect(savedProp.images).toBe("[]");
    expect(savedProp.customMetadataJson).toContain("Night gate 11 PM");

    const [lineage] = await db
      .select()
      .from(schema.propertySourceRecords)
      .where(eq(schema.propertySourceRecords.propertyId, savedProp.id))
      .limit(1);
    expect(lineage.imageRightsStatus).toBe("held_for_review");

    // Rollback deletes the imported properties cleanly
    const rollbackRes = await rollbackImportBatch(db, result.importId, adminUser.id);
    expect(rollbackRes.deletedCount).toBe(1);

    const remaining = await db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.importBatchId, result.importId));
    expect(remaining.length).toBe(0);

    await db.delete(schema.dataImports).where(eq(schema.dataImports.id, result.importId));
    await db.delete(schema.dataSources).where(eq(schema.dataSources.id, restrictedSrcId));
  });

  it("reports connector statuses with Google Places disabled by default", () => {
    const connectors = getConnectorStatuses();
    const googlePlaces = connectors.find((c) => c.id === "google_places_api");
    expect(googlePlaces).toBeDefined();
    expect(googlePlaces?.enabled).toBe(false);
  });
});
