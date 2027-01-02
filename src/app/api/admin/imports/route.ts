import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import {
  parseWorkbookBuffer,
  validateSpreadsheetUpload,
} from "@/lib/excel-import/parser";
import {
  executeLeadImport,
  previewLeadImport,
  rollbackImportBatch,
} from "@/lib/excel-import/importer";
import {
  DB_LEAD_FIELDS,
  type ColumnMapping,
  type ImportMode,
} from "@/lib/excel-import/types";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 40;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(userId);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count++;
  return true;
}

const jsonActionSchema = z.object({
  action: z.enum(["preview", "execute"]).optional(),
  csvText: z.string().optional(),
  filename: z.string().trim().min(1).max(200).optional(),
  sheetName: z.string().trim().max(120).optional(),
  sourceId: z.string().trim().max(120).optional(),
  sourceName: z.string().trim().min(2).max(120).default("Admin Excel/CSV Import"),
  license: z.string().trim().max(120).optional(),
  mode: z.enum(["insert_only", "update_existing", "insert_or_update"]).default("insert_only"),
  mapping: z.record(z.string(), z.string()).optional(),
  rows: z.array(z.record(z.string(), z.unknown())).max(10000).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const db = await getDb();
    const history = await db
      .select()
      .from(schema.dataImports)
      .orderBy(desc(schema.dataImports.createdAt))
      .limit(50);

    const stats = history.reduce(
      (acc, item) => {
        acc.totalFiles += 1;
        acc.totalProcessed += item.totalRows || 0;
        acc.importedRows += item.importedRows || 0;
        acc.updatedRows += item.updatedRows || 0;
        acc.skippedRows += item.skippedRows || 0;
        acc.failedRows += item.failedRows || 0;
        if (item.status === "processing" || item.status === "pending") {
          acc.pendingImports += 1;
        }
        return acc;
      },
      {
        totalFiles: 0,
        totalProcessed: 0,
        importedRows: 0,
        updatedRows: 0,
        skippedRows: 0,
        failedRows: 0,
        pendingImports: 0,
      }
    );

    return NextResponse.json({
      stats,
      history,
      fields: DB_LEAD_FIELDS.map((f) => ({
        key: f.key,
        label: f.label,
        required: f.required,
        dataType: f.dataType,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load import history." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!checkRateLimit(user.id)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a minute before retrying." },
      { status: 429 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    const db = await getDb();

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Spreadsheet file is required." }, { status: 400 });
      }

      const check = validateSpreadsheetUpload(file.name, file.type, file.size);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }

      const action = String(formData.get("action") || "parse");
      const sheetName = formData.get("sheetName") ? String(formData.get("sheetName")) : undefined;
      const modeRaw = String(formData.get("mode") || "insert_only");
      const mode: ImportMode =
        modeRaw === "update_existing" || modeRaw === "insert_or_update"
          ? modeRaw
          : "insert_only";
      const sourceId = formData.get("sourceId") ? String(formData.get("sourceId")) : undefined;
      const sourceName = String(formData.get("sourceName") || "Admin Excel/CSV Import");
      const license = String(formData.get("license") || "Admin-Authorized Import");

      let mapping: ColumnMapping | undefined;
      const mappingJson = formData.get("mappingJson");
      if (typeof mappingJson === "string" && mappingJson.trim()) {
        try {
          mapping = JSON.parse(mappingJson) as ColumnMapping;
        } catch {
          return NextResponse.json({ error: "Invalid mappingJson format." }, { status: 400 });
        }
      }

      const arrayBuf = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const parsed = parseWorkbookBuffer(buffer, file.name, sheetName, mapping);
      const activeMapping = mapping || parsed.suggestedMapping;

      if (action === "parse") {
        const preview = await previewLeadImport(db, parsed.rows, activeMapping, mode);
        return NextResponse.json({
          parsed: {
            filename: parsed.filename,
            sheetNames: parsed.sheetNames,
            activeSheet: parsed.activeSheet,
            totalRows: parsed.totalRows,
            headers: parsed.headers,
            columns: parsed.columns,
            suggestedMapping: activeMapping,
            missingRecommendedFields: parsed.missingRecommendedFields,
            unmappedColumns: parsed.unmappedColumns,
            sampleRows: parsed.rows.slice(0, 20),
          },
          preview,
        });
      }

      if (action === "preview") {
        const preview = await previewLeadImport(db, parsed.rows, activeMapping, mode);
        return NextResponse.json({ preview });
      }

      if (action === "execute") {
        const result = await executeLeadImport(db, {
          filename: parsed.filename,
          sheetName: parsed.activeSheet,
          sourceId,
          sourceName,
          license,
          uploadedBy: user.id,
          mode,
          mapping: activeMapping,
          rows: parsed.rows,
        });
        return NextResponse.json(result);
      }

      return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
    }

    // JSON payload (re-preview or legacy csvText support)
    const body = await request.json();
    const parsedBody = jsonActionSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Invalid import payload." }, { status: 400 });
    }

    const { action, csvText, filename, sheetName, sourceId, sourceName, license, mode, mapping, rows } =
      parsedBody.data;

    let targetRows = rows;
    let targetMapping = (mapping as ColumnMapping | undefined) || {};
    let targetFilename = filename || "admin-import.csv";

    if (csvText && !targetRows) {
      const parsedCsv = parseWorkbookBuffer(
        Buffer.from(csvText, "utf-8"),
        targetFilename,
        undefined,
        mapping as ColumnMapping | undefined
      );
      targetRows = parsedCsv.rows;
      targetMapping = mapping ? (mapping as ColumnMapping) : parsedCsv.suggestedMapping;
      targetFilename = parsedCsv.filename;
    }

    if (!targetRows) {
      return NextResponse.json({ error: "No rows provided for import." }, { status: 400 });
    }

    if (action === "preview") {
      const preview = await previewLeadImport(db, targetRows, targetMapping, mode);
      return NextResponse.json({ preview });
    }

    const result = await executeLeadImport(db, {
      filename: targetFilename,
      sheetName,
      sourceId,
      sourceName,
      license,
      uploadedBy: user.id,
      mode,
      mapping: targetMapping,
      rows: targetRows,
    });
    return NextResponse.json(result);
  } catch (err) {
    const safeMsg =
      err instanceof Error && !/postgres|database_url|password|secret/i.test(err.message)
        ? err.message
        : "Import processing failed.";
    return NextResponse.json({ error: safeMsg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const importId = request.nextUrl.searchParams.get("id")?.trim() || "";
    if (!importId) {
      return NextResponse.json({ error: "Missing import batch id" }, { status: 400 });
    }
    const db = await getDb();
    const res = await rollbackImportBatch(db, importId, user.id);
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Rollback failed: ${detail}` }, { status: 500 });
  }
}
