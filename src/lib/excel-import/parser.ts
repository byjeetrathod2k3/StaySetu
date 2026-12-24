import * as XLSX from "xlsx";
import { cleanCellString, normalizeEmail, normalizeIndianPhone } from "./normalizer";
import {
  DB_LEAD_FIELDS,
  type ColumnMapping,
  type ColumnProfile,
  type DbLeadFieldKey,
  type ParsedWorkbookInfo,
} from "./types";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_EXTENSIONS = new Set(["xlsx", "xls", "csv"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "application/csv",
  "text/plain",
  "application/octet-stream",
  "",
]);

export function validateSpreadsheetUpload(
  filename: string,
  mimeType: string,
  byteSize: number
): { ok: true; extension: string } | { ok: false; error: string } {
  const trimmed = filename.trim();
  if (!trimmed) {
    return { ok: false, error: "Filename is required." };
  }
  const ext = trimmed.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Unsupported file extension '.${ext}'. Allowed: .xlsx, .xls, .csv`,
    };
  }
  const cleanMime = mimeType.split(";")[0].trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(cleanMime)) {
    return {
      ok: false,
      error: `Unsupported MIME type '${cleanMime}'.`,
    };
  }
  if (byteSize <= 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (byteSize > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File exceeds maximum size limit of ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`,
    };
  }
  return { ok: true, extension: ext };
}

function normalizeHeaderToken(header: string): string {
  return header
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function suggestFieldForHeader(header: string): DbLeadFieldKey | "" {
  const norm = normalizeHeaderToken(header);
  if (!norm) return "";

  for (const field of DB_LEAD_FIELDS) {
    if (field.aliases.some((alias) => normalizeHeaderToken(alias) === norm)) {
      return field.key;
    }
  }
  for (const field of DB_LEAD_FIELDS) {
    if (
      field.aliases.some(
        (alias) => norm.includes(normalizeHeaderToken(alias)) || normalizeHeaderToken(alias).includes(norm)
      )
    ) {
      return field.key;
    }
  }
  return "";
}

function inferColumnType(values: unknown[]): ColumnProfile["inferredType"] {
  const nonEmpty = values.filter((v) => cleanCellString(v) !== "");
  if (nonEmpty.length === 0) return "empty";

  let phoneHits = 0;
  let emailHits = 0;
  let numberHits = 0;
  let dateHits = 0;

  for (const val of nonEmpty.slice(0, 25)) {
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      dateHits++;
      continue;
    }
    const str = cleanCellString(val);
    if (normalizeEmail(str).value) {
      emailHits++;
    } else if (normalizeIndianPhone(str) && str.replace(/\D/g, "").length >= 10) {
      phoneHits++;
    } else if (/^[₹$]?\s*\d[\d,.]*$/.test(str)) {
      numberHits++;
    } else if (/^\d{4}-\d{2}-\d{2}/.test(str) || /^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(str)) {
      dateHits++;
    }
  }

  const threshold = Math.max(1, Math.floor(Math.min(nonEmpty.length, 25) * 0.6));
  if (emailHits >= threshold) return "email";
  if (phoneHits >= threshold) return "phone";
  if (dateHits >= threshold) return "date";
  if (numberHits >= threshold) return "number";
  return "text";
}

export function parseWorkbookBuffer(
  buffer: Buffer,
  filename: string,
  requestedSheet?: string,
  customTemplateMapping?: ColumnMapping
): ParsedWorkbookInfo {
  const workbook = XLSX.read(buffer, {
    type: "buffer",
    cellFormula: false,
    cellHTML: false,
    cellDates: true,
    raw: false,
  });

  const sheetNames = workbook.SheetNames || [];
  if (sheetNames.length === 0) {
    return {
      filename,
      sheetNames: [],
      activeSheet: "",
      totalRows: 0,
      headers: [],
      columns: [],
      suggestedMapping: {},
      missingRecommendedFields: ["title", "contactPhone"],
      unmappedColumns: [],
      rows: [],
    };
  }

  const activeSheet =
    requestedSheet && sheetNames.includes(requestedSheet)
      ? requestedSheet
      : sheetNames[0];
  const worksheet = workbook.Sheets[activeSheet];

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (matrix.length === 0) {
    return {
      filename,
      sheetNames,
      activeSheet,
      totalRows: 0,
      headers: [],
      columns: [],
      suggestedMapping: {},
      missingRecommendedFields: ["title", "contactPhone"],
      unmappedColumns: [],
      rows: [],
    };
  }

  const rawHeaders = (matrix[0] || []).map((cell, idx) => {
    const cleaned = cleanCellString(cell);
    return cleaned || `Column_${idx + 1}`;
  });

  // Deduplicate header names if the sheet has repeated header labels
  const headerCounts = new Map<string, number>();
  const headers = rawHeaders.map((h) => {
    const count = (headerCounts.get(h) || 0) + 1;
    headerCounts.set(h, count);
    return count === 1 ? h : `${h} (${count})`;
  });

  const rows: Record<string, unknown>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const rowArr = matrix[r] || [];
    const obj: Record<string, unknown> = {};
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const val = rowArr[c] ?? "";
      if (cleanCellString(val) !== "") hasValue = true;
      obj[headers[c]] = val;
    }
    if (hasValue) {
      rows.push(obj);
    }
  }

  const usedFields = new Set<DbLeadFieldKey>();
  const suggestedMapping: ColumnMapping = {};
  const columns: ColumnProfile[] = [];

  for (const header of headers) {
    const colValues = rows.map((r) => r[header]);
    const nonEmptyVals = colValues.filter((v) => cleanCellString(v) !== "");
    const inferredType = inferColumnType(colValues);

    let suggested: DbLeadFieldKey | "" = "";
    if (customTemplateMapping && customTemplateMapping[header]) {
      suggested = customTemplateMapping[header];
    } else {
      const candidate = suggestFieldForHeader(header);
      if (candidate && !usedFields.has(candidate)) {
        suggested = candidate;
      }
    }

    if (suggested) {
      usedFields.add(suggested);
    }
    suggestedMapping[header] = suggested;

    columns.push({
      header,
      inferredType,
      nonEmptyCount: nonEmptyVals.length,
      sampleValues: nonEmptyVals.slice(0, 3).map((v) => cleanCellString(v).slice(0, 60)),
      suggestedField: suggested,
    });
  }

  const mappedFieldSet = new Set(Object.values(suggestedMapping).filter(Boolean));
  const recommended: DbLeadFieldKey[] = ["title", "contactPhone", "addressLine", "locality"];
  const missingRecommendedFields = recommended.filter((f) => !mappedFieldSet.has(f));
  const unmappedColumns = headers.filter((h) => !suggestedMapping[h]);

  return {
    filename,
    sheetNames,
    activeSheet,
    totalRows: rows.length,
    headers,
    columns,
    suggestedMapping,
    missingRecommendedFields,
    unmappedColumns,
    rows,
  };
}
