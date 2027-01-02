import { eq, inArray, or } from "drizzle-orm";
import type { DbInstance } from "@/db";
import * as schema from "@/db/schema";
import { newId } from "@/lib/crypto";
import { introspectImportSchema } from "@/lib/db-introspect";
import {
  ensureDataLicensingSchema,
  evaluateSourceAuthorization,
} from "@/lib/data-sources/manager";
import { normalizeMappedRow, toSlug } from "./normalizer";
import type {
  ColumnMapping,
  DuplicatePreviewItem,
  ImportMode,
  ImportPreviewSummary,
  NormalizedLeadRecord,
  RowValidationError,
} from "./types";

interface ExistingPropertySnapshot {
  id: string;
  slug: string;
  title: string;
  contactPhone: string | null;
  contactEmail: string | null;
  externalId: string | null;
  pinCode: string;
  addressLine: string;
  minRent: number;
  maxRent: number;
  securityDeposit: number;
  leadSource: string | null;
}

const TRANSIENT_PG_CODES = new Set(["40P01", "40001", "57P01", "ECONNRESET", "ETIMEDOUT"]);

function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  if (code && TRANSIENT_PG_CODES.has(code)) return true;
  const msg = err instanceof Error ? err.message : "";
  return /deadlock|connection reset|timeout|terminating connection/i.test(msg);
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isTransientDbError(err)) {
        throw err;
      }
      attempt++;
      await new Promise((r) => setTimeout(r, 150 * attempt));
    }
  }
}

async function loadMatchingProperties(
  db: DbInstance,
  records: NormalizedLeadRecord[]
): Promise<ExistingPropertySnapshot[]> {
  if (records.length === 0) return [];

  const phones = [...new Set(records.map((r) => r.contactPhone).filter(Boolean) as string[])];
  const emails = [...new Set(records.map((r) => r.contactEmail).filter(Boolean) as string[])];
  const extIds = [...new Set(records.map((r) => r.externalId).filter(Boolean) as string[])];
  const slugs = [...new Set(records.map((r) => r.slug).filter(Boolean))];

  const conditions = [];
  if (phones.length > 0) conditions.push(inArray(schema.properties.contactPhone, phones));
  if (emails.length > 0) conditions.push(inArray(schema.properties.contactEmail, emails));
  if (extIds.length > 0) conditions.push(inArray(schema.properties.externalId, extIds));
  if (slugs.length > 0) conditions.push(inArray(schema.properties.slug, slugs));

  if (conditions.length === 0) return [];

  return db
    .select({
      id: schema.properties.id,
      slug: schema.properties.slug,
      title: schema.properties.title,
      contactPhone: schema.properties.contactPhone,
      contactEmail: schema.properties.contactEmail,
      externalId: schema.properties.externalId,
      pinCode: schema.properties.pinCode,
      addressLine: schema.properties.addressLine,
      minRent: schema.properties.minRent,
      maxRent: schema.properties.maxRent,
      securityDeposit: schema.properties.securityDeposit,
      leadSource: schema.properties.leadSource,
    })
    .from(schema.properties)
    .where(or(...conditions));
}

function findDuplicateMatch(
  record: NormalizedLeadRecord,
  existingByPhone: Map<string, ExistingPropertySnapshot>,
  existingByEmail: Map<string, ExistingPropertySnapshot>,
  existingByExtId: Map<string, ExistingPropertySnapshot>,
  existingByTitlePin: Map<string, ExistingPropertySnapshot>,
  existingBySlug: Map<string, ExistingPropertySnapshot>
): { match?: ExistingPropertySnapshot; reason?: string } {
  if (record.externalId && existingByExtId.has(record.externalId)) {
    return {
      match: existingByExtId.get(record.externalId),
      reason: `External ID (${record.externalId})`,
    };
  }
  if (record.contactPhone && existingByPhone.has(record.contactPhone)) {
    return {
      match: existingByPhone.get(record.contactPhone),
      reason: `Normalized Phone (${record.contactPhone})`,
    };
  }
  if (record.contactEmail && existingByEmail.has(record.contactEmail)) {
    return {
      match: existingByEmail.get(record.contactEmail),
      reason: `Normalized Email (${record.contactEmail})`,
    };
  }
  const titlePinKey = `${record.title.toLowerCase()}::${record.pinCode}`;
  if (existingByTitlePin.has(titlePinKey)) {
    return {
      match: existingByTitlePin.get(titlePinKey),
      reason: `Title + PIN (${record.pinCode})`,
    };
  }
  if (existingBySlug.has(record.slug)) {
    return {
      match: existingBySlug.get(record.slug),
      reason: `Slug (${record.slug})`,
    };
  }
  return {};
}

function computeChanges(
  existing: ExistingPropertySnapshot,
  incoming: NormalizedLeadRecord
): { field: string; from: string | number | null; to: string | number | null }[] {
  const changes: { field: string; from: string | number | null; to: string | number | null }[] = [];
  if (incoming.contactPhone && incoming.contactPhone !== existing.contactPhone) {
    changes.push({ field: "contactPhone", from: existing.contactPhone, to: incoming.contactPhone });
  }
  if (incoming.contactEmail && incoming.contactEmail !== existing.contactEmail) {
    changes.push({ field: "contactEmail", from: existing.contactEmail, to: incoming.contactEmail });
  }
  if (incoming.addressLine && incoming.addressLine !== existing.addressLine) {
    changes.push({ field: "addressLine", from: existing.addressLine, to: incoming.addressLine });
  }
  if (incoming.minRent !== existing.minRent) {
    changes.push({ field: "minRent", from: existing.minRent, to: incoming.minRent });
  }
  if (incoming.maxRent !== existing.maxRent) {
    changes.push({ field: "maxRent", from: existing.maxRent, to: incoming.maxRent });
  }
  if (incoming.leadSource && incoming.leadSource !== existing.leadSource) {
    changes.push({ field: "leadSource", from: existing.leadSource, to: incoming.leadSource });
  }
  return changes;
}

export async function previewLeadImport(
  db: DbInstance,
  rows: Record<string, unknown>[],
  mapping: ColumnMapping,
  mode: ImportMode = "insert_only"
): Promise<ImportPreviewSummary> {
  const normalized: NormalizedLeadRecord[] = [];
  const errors: RowValidationError[] = [];

  const seenPhones = new Set<string>();
  const seenEmails = new Set<string>();
  const seenExtIds = new Set<string>();
  const seenTitlePins = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const rowNumber = i + 2; // 1-indexed header + row
    const res = normalizeMappedRow(rowNumber, rows[i], mapping);
    if (res.error || !res.record) {
      errors.push({
        rowNumber,
        errorCode: res.error?.code || "VALIDATION_ERROR",
        errorMessage: res.error?.message || "Invalid row",
        raw: rows[i],
      });
      continue;
    }

    const rec = res.record;
    const titlePinKey = `${rec.title.toLowerCase()}::${rec.pinCode}`;
    const isIntraDup =
      (rec.contactPhone && seenPhones.has(rec.contactPhone)) ||
      (rec.contactEmail && seenEmails.has(rec.contactEmail)) ||
      (rec.externalId && seenExtIds.has(rec.externalId)) ||
      seenTitlePins.has(titlePinKey);

    if (isIntraDup) {
      errors.push({
        rowNumber,
        errorCode: "INTRA_FILE_DUPLICATE",
        errorMessage: "Duplicate lead within the same uploaded file.",
        raw: rows[i],
      });
      continue;
    }

    if (rec.contactPhone) seenPhones.add(rec.contactPhone);
    if (rec.contactEmail) seenEmails.add(rec.contactEmail);
    if (rec.externalId) seenExtIds.add(rec.externalId);
    seenTitlePins.add(titlePinKey);

    normalized.push(rec);
  }

  const existing = await loadMatchingProperties(db, normalized);
  const existingByPhone = new Map<string, ExistingPropertySnapshot>();
  const existingByEmail = new Map<string, ExistingPropertySnapshot>();
  const existingByExtId = new Map<string, ExistingPropertySnapshot>();
  const existingByTitlePin = new Map<string, ExistingPropertySnapshot>();
  const existingBySlug = new Map<string, ExistingPropertySnapshot>();

  for (const prop of existing) {
    if (prop.contactPhone) existingByPhone.set(prop.contactPhone, prop);
    if (prop.contactEmail) existingByEmail.set(prop.contactEmail, prop);
    if (prop.externalId) existingByExtId.set(prop.externalId, prop);
    existingByTitlePin.set(`${prop.title.toLowerCase()}::${prop.pinCode}`, prop);
    existingBySlug.set(prop.slug, prop);
  }

  const duplicatePreviews: DuplicatePreviewItem[] = [];
  let newRows = 0;
  let duplicateRows = 0;
  let updateCandidates = 0;

  for (const rec of normalized) {
    const found = findDuplicateMatch(
      rec,
      existingByPhone,
      existingByEmail,
      existingByExtId,
      existingByTitlePin,
      existingBySlug
    );
    if (found.match) {
      duplicateRows++;
      const changes = computeChanges(found.match, rec);
      if (mode !== "insert_only" && changes.length > 0) {
        updateCandidates++;
      }
      duplicatePreviews.push({
        rowNumber: rec.rowNumber,
        incomingTitle: rec.title,
        matchedPropertyId: found.match.id,
        matchedTitle: found.match.title,
        matchReason: found.reason || "Matched existing record",
        changes,
      });
    } else {
      newRows++;
    }
  }

  return {
    totalRows: rows.length,
    validRows: normalized.length,
    invalidRows: errors.length,
    duplicateRows,
    newRows,
    updateCandidates,
    errors: errors.slice(0, 100),
    duplicatePreviews: duplicatePreviews.slice(0, 100),
    sampleNormalized: normalized.slice(0, 15),
  };
}

export interface ExecuteImportOptions {
  filename: string;
  sheetName?: string;
  sourceId?: string;
  sourceName: string;
  license?: string;
  uploadedBy: string;
  mode: ImportMode;
  mapping: ColumnMapping;
  rows: Record<string, unknown>[];
  batchSize?: number;
  existingImportId?: string;
}

export interface ExecuteImportResult {
  importId: string;
  sourceId: string;
  status: "completed" | "partial" | "failed";
  totalRows: number;
  importedRows: number;
  updatedRows: number;
  skippedRows: number;
  failedRows: number;
  quarantinedRows: number;
  quarantineReason: string | null;
  migrationStatus: string;
  errors: RowValidationError[];
}

export async function executeLeadImport(
  db: DbInstance,
  options: ExecuteImportOptions
): Promise<ExecuteImportResult> {
  const schemaReport = await introspectImportSchema(db);
  if (schemaReport.summary.missingTables > 0 || schemaReport.summary.missingColumns > 0) {
    throw new Error(
      "Database schema is missing required import tables or columns. Run safe schema migration first."
    );
  }

  await ensureDataLicensingSchema(db);

  const batchSize = Math.min(Math.max(options.batchSize ?? 50, 10), 250);
  const importId = options.existingImportId || newId("imp");
  let sourceId = options.sourceId?.trim() || "";

  if (!sourceId) {
    sourceId = newId("src");
    await db.insert(schema.dataSources).values({
      id: sourceId,
      name: options.sourceName,
      sourceType: "excel_import",
      license: options.license || "Admin-Authorized Import",
      attribution: `Imported ${options.filename} (${options.mode})`,
      isAuthorized: true,
      acquisitionMethod: "excel_csv",
      authorizationStatus: "approved",
      commercialUseAllowed: true,
      redistributionAllowed: false,
      imageReuseAllowed: true,
    });
  }

  const authCheck = await evaluateSourceAuthorization(db, sourceId);

  await db
    .insert(schema.dataImports)
    .values({
      id: importId,
      sourceId,
      uploadedBy: options.uploadedBy,
      filename: options.filename,
      sheetName: options.sheetName || null,
      importMode: options.mode,
      totalRows: options.rows.length,
      importedRows: 0,
      updatedRows: 0,
      skippedRows: 0,
      failedRows: 0,
      mappingConfig: JSON.stringify(options.mapping),
      migrationStatus: schemaReport.compatible ? "verified" : "warning",
      status: "processing",
    })
    .onConflictDoNothing();

  // Resolve default city & locality
  const [defaultCity] = await db.select().from(schema.cities).limit(1);
  const allLocalities = await db.select().from(schema.localities);
  if (!defaultCity || allLocalities.length === 0) {
    throw new Error("At least one city and locality must exist in the database before importing leads.");
  }

  const localityBySlug = new Map(allLocalities.map((l) => [l.slug.toLowerCase(), l]));
  const localityByName = new Map(allLocalities.map((l) => [l.name.toLowerCase(), l]));
  const defaultLocality = allLocalities[0];

  let importedRows = 0;
  let updatedRows = 0;
  let skippedRows = 0;
  let failedRows = 0;
  let quarantinedRows = 0;
  const allErrors: RowValidationError[] = [];

  const seenPhones = new Set<string>();
  const seenEmails = new Set<string>();
  const seenExtIds = new Set<string>();

  for (let start = 0; start < options.rows.length; start += batchSize) {
    const slice = options.rows.slice(start, start + batchSize);
    const validBatch: NormalizedLeadRecord[] = [];
    const batchErrors: RowValidationError[] = [];

    for (let idx = 0; idx < slice.length; idx++) {
      const rowNumber = start + idx + 2;
      const res = normalizeMappedRow(rowNumber, slice[idx], options.mapping);
      if (res.error || !res.record) {
        batchErrors.push({
          rowNumber,
          errorCode: res.error?.code || "VALIDATION_ERROR",
          errorMessage: res.error?.message || "Invalid row",
          raw: slice[idx],
        });
        continue;
      }

      const rec = res.record;
      const intraDup =
        (rec.contactPhone && seenPhones.has(rec.contactPhone)) ||
        (rec.contactEmail && seenEmails.has(rec.contactEmail)) ||
        (rec.externalId && seenExtIds.has(rec.externalId));
      if (intraDup) {
        skippedRows++;
        continue;
      }

      if (rec.contactPhone) seenPhones.add(rec.contactPhone);
      if (rec.contactEmail) seenEmails.add(rec.contactEmail);
      if (rec.externalId) seenExtIds.add(rec.externalId);
      validBatch.push(rec);
    }

    await withTransientRetry(async () => {
      await db.transaction(async (tx) => {
        if (batchErrors.length > 0) {
          await tx.insert(schema.importRowErrors).values(
            batchErrors.map((e) => ({
              id: newId("ierr"),
              importId,
              rowNumber: e.rowNumber,
              rawDataJson: JSON.stringify(e.raw),
              errorCode: e.errorCode,
              errorMessage: e.errorMessage,
            }))
          );
          failedRows += batchErrors.length;
          allErrors.push(...batchErrors);
        }

        if (validBatch.length === 0) return;

        const existing = await loadMatchingProperties(tx as unknown as DbInstance, validBatch);
        const existingByPhone = new Map<string, ExistingPropertySnapshot>();
        const existingByEmail = new Map<string, ExistingPropertySnapshot>();
        const existingByExtId = new Map<string, ExistingPropertySnapshot>();
        const existingByTitlePin = new Map<string, ExistingPropertySnapshot>();
        const existingBySlug = new Map<string, ExistingPropertySnapshot>();

        for (const prop of existing) {
          if (prop.contactPhone) existingByPhone.set(prop.contactPhone, prop);
          if (prop.contactEmail) existingByEmail.set(prop.contactEmail, prop);
          if (prop.externalId) existingByExtId.set(prop.externalId, prop);
          existingByTitlePin.set(`${prop.title.toLowerCase()}::${prop.pinCode}`, prop);
          existingBySlug.set(prop.slug, prop);
        }

        for (const rec of validBatch) {
          const found = findDuplicateMatch(
            rec,
            existingByPhone,
            existingByEmail,
            existingByExtId,
            existingByTitlePin,
            existingBySlug
          );

          if (found.match) {
            if (options.mode === "insert_only") {
              skippedRows++;
              continue;
            }
            // update_existing or insert_or_update
            await tx
              .update(schema.properties)
              .set({
                contactPhone: rec.contactPhone ?? found.match.contactPhone,
                contactEmail: rec.contactEmail ?? found.match.contactEmail,
                whatsappNumber: rec.whatsappNumber ?? found.match.contactPhone,
                addressLine: rec.addressLine || found.match.addressLine,
                minRent: rec.minRent,
                maxRent: rec.maxRent,
                securityDeposit: rec.securityDeposit,
                leadSource: rec.leadSource ?? found.match.leadSource,
                stateName: rec.stateName,
                importBatchId: importId,
                updatedAt: new Date(),
              })
              .where(eq(schema.properties.id, found.match.id));
            updatedRows++;
            continue;
          }

          if (options.mode === "update_existing") {
            skippedRows++;
            continue;
          }

          const matchedLoc =
            (rec.localityName &&
              (localityByName.get(rec.localityName.toLowerCase()) ||
                localityBySlug.get(toSlug(rec.localityName)))) ||
            defaultLocality;

          const uniqueSlug = `${rec.slug}-${newId("p").slice(-6)}`;
          const newPropId = newId("prop");
          const allowImages = authCheck.allowedToPublish && authCheck.imageReuseAllowed;
          const safeImages = allowImages ? rec.images : [];
          const propStatus = authCheck.allowedToPublish ? "pending_review" : "draft";
          if (!authCheck.allowedToPublish) {
            quarantinedRows++;
          }

          await tx.insert(schema.properties).values({
            id: newPropId,
            slug: uniqueSlug,
            ownerId: options.uploadedBy,
            cityId: defaultCity.id,
            localityId: matchedLoc.id,
            sourceId,
            title: rec.title,
            description:
              rec.description ||
              `${rec.title} in ${matchedLoc.name}. Imported via StaySetu Admin Data Importer.`,
            propertyType: rec.propertyType,
            genderPolicy: rec.genderPolicy,
            listingBy: "owner",
            addressLine: rec.addressLine,
            pinCode: rec.pinCode,
            lat: rec.lat ?? matchedLoc.lat,
            lng: rec.lng ?? matchedLoc.lng,
            minRent: rec.minRent,
            maxRent: rec.maxRent,
            securityDeposit: rec.securityDeposit,
            foodIncluded: rec.propertyType === "pg",
            furnishedStatus: "fully_furnished",
            images: JSON.stringify(safeImages),
            contactConsent: Boolean(rec.contactPhone || rec.contactEmail),
            contactPhone: rec.contactPhone,
            contactEmail: rec.contactEmail,
            whatsappNumber: rec.whatsappNumber,
            externalId: rec.externalId,
            leadSource: rec.leadSource,
            stateName: rec.stateName,
            importBatchId: importId,
            customMetadataJson: JSON.stringify(rec.customMetadata),
            quarantineReason: authCheck.quarantineReason,
            availableFrom: rec.availableFrom ?? new Date(),
            totalBeds: rec.totalBeds,
            availableBeds: rec.availableBeds,
            status: propStatus,
            verificationStatus: "unverified",
            isDemo: false,
          });

          await tx.insert(schema.propertySourceRecords).values({
            id: newId("psr"),
            propertyId: newPropId,
            sourceId,
            importBatchId: importId,
            externalId: rec.externalId,
            rawMetadataJson: JSON.stringify(rec.customMetadata),
            imageRightsStatus:
              rec.images.length === 0
                ? "none"
                : allowImages
                  ? "approved"
                  : "held_for_review",
            duplicateStatus: "unique",
            quarantineReason: authCheck.quarantineReason,
          });

          const snap: ExistingPropertySnapshot = {
            id: newPropId,
            slug: uniqueSlug,
            title: rec.title,
            contactPhone: rec.contactPhone,
            contactEmail: rec.contactEmail,
            externalId: rec.externalId,
            pinCode: rec.pinCode,
            addressLine: rec.addressLine,
            minRent: rec.minRent,
            maxRent: rec.maxRent,
            securityDeposit: rec.securityDeposit,
            leadSource: rec.leadSource,
          };
          if (rec.contactPhone) existingByPhone.set(rec.contactPhone, snap);
          if (rec.contactEmail) existingByEmail.set(rec.contactEmail, snap);
          if (rec.externalId) existingByExtId.set(rec.externalId, snap);
          existingByTitlePin.set(`${rec.title.toLowerCase()}::${rec.pinCode}`, snap);
          existingBySlug.set(uniqueSlug, snap);

          importedRows++;
        }
      });
    });
  }

  const finalStatus: ExecuteImportResult["status"] =
    failedRows > 0 && importedRows === 0 && updatedRows === 0
      ? "failed"
      : failedRows > 0
        ? "partial"
        : "completed";

  await db
    .update(schema.dataImports)
    .set({
      importedRows,
      updatedRows,
      skippedRows,
      failedRows,
      status: finalStatus,
      errorSummary:
        allErrors.length > 0
          ? `${allErrors.length} rows failed validation.`
          : null,
      completedAt: new Date(),
    })
    .where(eq(schema.dataImports.id, importId));

  await db.insert(schema.auditLogs).values({
    id: newId("aud"),
    actorId: options.uploadedBy,
    actorRole: "admin",
    action: "admin.excel_lead_import",
    entityType: "data_import",
    entityId: importId,
    details: JSON.stringify({
      filename: options.filename,
      mode: options.mode,
      importedRows,
      updatedRows,
      skippedRows,
      failedRows,
    }),
  });

  return {
    importId,
    sourceId,
    status: finalStatus,
    totalRows: options.rows.length,
    importedRows,
    updatedRows,
    skippedRows,
    failedRows,
    quarantinedRows,
    quarantineReason: authCheck.quarantineReason,
    migrationStatus: schemaReport.compatible ? "verified" : "warning",
    errors: allErrors,
  };
}

export async function rollbackImportBatch(
  db: DbInstance,
  importId: string,
  actorId: string
): Promise<{ deletedCount: number }> {
  let deletedCount = 0;
  await db.transaction(async (tx) => {
    const targetProps = await tx
      .select({ id: schema.properties.id })
      .from(schema.properties)
      .where(eq(schema.properties.importBatchId, importId));

    deletedCount = targetProps.length;
    if (deletedCount > 0) {
      await tx
        .delete(schema.properties)
        .where(eq(schema.properties.importBatchId, importId));
    }

    await tx
      .update(schema.dataImports)
      .set({
        status: "rolled_back",
        errorSummary: `Rolled back ${deletedCount} imported property record(s).`,
      })
      .where(eq(schema.dataImports.id, importId));

    await tx.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId,
      actorRole: "admin",
      action: "admin.import_batch_rollback",
      entityType: "data_import",
      entityId: importId,
      details: JSON.stringify({ deletedCount }),
    });
  });
  return { deletedCount };
}
