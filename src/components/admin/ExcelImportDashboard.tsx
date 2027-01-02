"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { formatDateShort } from "@/lib/utils";
import type {
  ColumnMapping,
  ColumnProfile,
  DbLeadFieldKey,
  ImportMode,
  ImportPreviewSummary,
} from "@/lib/excel-import/types";

interface ImportStats {
  totalFiles: number;
  totalProcessed: number;
  importedRows: number;
  updatedRows: number;
  skippedRows: number;
  failedRows: number;
  pendingImports: number;
}

interface ImportHistoryItem {
  id: string;
  filename: string;
  sheetName: string | null;
  importMode: string;
  totalRows: number;
  importedRows: number;
  updatedRows: number;
  skippedRows: number;
  failedRows: number;
  migrationStatus: string;
  status: string;
  errorSummary: string | null;
  createdAt: string;
}

interface MappingTemplate {
  id: string;
  name: string;
  defaultMode: ImportMode;
  mappingJson: string;
}

interface SchemaReport {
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
  reviewWarnings: string[];
  plannedActions: {
    type: string;
    table: string;
    target: string;
    reason: string;
    destructive: boolean;
  }[];
}

interface DbFieldOption {
  key: DbLeadFieldKey;
  label: string;
  required: boolean;
  dataType: string;
}

export function ExcelImportDashboard() {
  const [stats, setStats] = useState<ImportStats>({
    totalFiles: 0,
    totalProcessed: 0,
    importedRows: 0,
    updatedRows: 0,
    skippedRows: 0,
    failedRows: 0,
    pendingImports: 0,
  });
  const [history, setHistory] = useState<ImportHistoryItem[]>([]);
  const [fields, setFields] = useState<DbFieldOption[]>([]);
  const [templates, setTemplates] = useState<MappingTemplate[]>([]);
  const [schemaReport, setSchemaReport] = useState<SchemaReport | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState("");
  const [columns, setColumns] = useState<ColumnProfile[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [mode, setMode] = useState<ImportMode>("insert_only");
  const [sourceName, setSourceName] = useState("Admin Excel Lead Import");
  const [preview, setPreview] = useState<ImportPreviewSummary | null>(null);

  const [templateName, setTemplateName] = useState("");
  const [loadingParse, setLoadingParse] = useState(false);
  const [loadingImport, setLoadingImport] = useState(false);
  const [loadingMigration, setLoadingMigration] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    try {
      const [impRes, tplRes, schemaRes] = await Promise.all([
        fetch("/api/admin/imports"),
        fetch("/api/admin/imports/templates"),
        fetch("/api/admin/schema-check"),
      ]);
      if (impRes.ok) {
        const d = await impRes.json();
        setStats(d.stats);
        setHistory(d.history || []);
        setFields(d.fields || []);
      }
      if (tplRes.ok) {
        const d = await tplRes.json();
        setTemplates(d.templates || []);
      }
      if (schemaRes.ok) {
        const d = await schemaRes.json();
        setSchemaReport(d.report || null);
      }
    } catch {
      // ignore initial transient fetch errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await loadDashboardData();
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadDashboardData]);

  async function parseSelectedFile(
    file: File,
    overrideSheet?: string,
    overrideMapping?: ColumnMapping
  ) {
    setLoadingParse(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("action", "parse");
      fd.append("mode", mode);
      if (overrideSheet) fd.append("sheetName", overrideSheet);
      if (overrideMapping) fd.append("mappingJson", JSON.stringify(overrideMapping));

      const res = await fetch("/api/admin/imports", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to parse spreadsheet.");
        return;
      }

      setSheetNames(data.parsed.sheetNames || []);
      setActiveSheet(data.parsed.activeSheet || "");
      setColumns(data.parsed.columns || []);
      setMapping(data.parsed.suggestedMapping || {});
      setPreview(data.preview || null);
      setStatusMessage(
        `Parsed ${data.parsed.totalRows} rows from "${data.parsed.activeSheet || file.name}".`
      );
    } catch {
      setErrorMessage("Error uploading or parsing spreadsheet.");
    } finally {
      setLoadingParse(false);
    }
  }

  function handleFileChosen(file: File | undefined) {
    if (!file) return;
    setSelectedFile(file);
    parseSelectedFile(file);
  }

  async function handleRefreshPreview(nextMapping: ColumnMapping, nextMode: ImportMode) {
    if (!selectedFile) return;
    await parseSelectedFile(selectedFile, activeSheet, nextMapping);
    setMode(nextMode);
  }

  async function handleExecuteImport() {
    if (!selectedFile) return;
    setLoadingImport(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("action", "execute");
      fd.append("sheetName", activeSheet);
      fd.append("mode", mode);
      fd.append("sourceName", sourceName);
      fd.append("mappingJson", JSON.stringify(mapping));

      const res = await fetch("/api/admin/imports", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Import execution failed.");
        return;
      }

      setStatusMessage(
        `Import ${data.status}: ${data.importedRows} inserted, ${data.updatedRows} updated, ${data.skippedRows} skipped, ${data.failedRows} failed.`
      );
      await loadDashboardData();
    } catch {
      setErrorMessage("Import request failed.");
    } finally {
      setLoadingImport(false);
    }
  }

  async function handleRunSafeMigration() {
    setLoadingMigration(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/schema-check", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Safe migration failed.");
        return;
      }
      setSchemaReport(data.report || null);
      if (data.status === "requires_review") {
        setErrorMessage("Migration paused: destructive type mismatches require manual review.");
      } else if (data.status === "already_up_to_date") {
        setStatusMessage("Database schema is already up-to-date.");
      } else {
        setStatusMessage(`Applied ${data.appliedCount} safe idempotent schema changes.`);
      }
    } catch {
      setErrorMessage("Failed to run schema migration.");
    } finally {
      setLoadingMigration(false);
    }
  }

  async function handleSaveTemplate() {
    if (!templateName.trim()) return;
    try {
      const res = await fetch("/api/admin/imports/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: templateName.trim(),
          defaultMode: mode,
          mapping,
        }),
      });
      if (res.ok) {
        setTemplateName("");
        setStatusMessage("Saved mapping template.");
        await loadDashboardData();
      }
    } catch {
      setErrorMessage("Failed to save template.");
    }
  }

  async function handleDeleteTemplate(id: string) {
    await fetch(`/api/admin/imports/templates?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadDashboardData();
  }

  function applyTemplate(tpl: MappingTemplate) {
    try {
      const parsed = JSON.parse(tpl.mappingJson) as ColumnMapping;
      setMapping(parsed);
      setMode(tpl.defaultMode);
      if (selectedFile) {
        parseSelectedFile(selectedFile, activeSheet, parsed);
      }
    } catch {
      setErrorMessage("Invalid template JSON.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#40243B]">
              Lead Management → Excel Import &amp; Data Seeding
            </h2>
            <p className="text-xs text-[#6A5864]">
              Upload .xlsx, .xls, or .csv workbooks, inspect PostgreSQL schema compatibility, map columns dynamically, and deduplicate safely.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadDashboardData}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {[
            { label: "Uploaded Files", val: stats.totalFiles },
            { label: "Total Processed", val: stats.totalProcessed },
            { label: "Imported", val: stats.importedRows },
            { label: "Updated", val: stats.updatedRows },
            { label: "Skipped Dups", val: stats.skippedRows },
            { label: "Failed Rows", val: stats.failedRows },
            { label: "Pending", val: stats.pendingImports },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-lg border border-[#E7E0D7] bg-[#FFFDF9] p-3"
            >
              <p className="text-[11px] font-medium text-[#6A5864]">{s.label}</p>
              <p className="mt-1 text-lg font-bold text-[#40243B]">{s.val}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Schema Compatibility & Safe Migration */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#40243B]" />
            <h3 className="text-sm font-bold text-[#40243B]">
              Database Schema Introspection &amp; Safe Migration
            </h3>
            {schemaReport && (
              <Badge
                variant={
                  schemaReport.requiresApproval
                    ? "danger"
                    : schemaReport.compatible
                      ? "verified"
                      : "warning"
                }
              >
                {schemaReport.requiresApproval
                  ? "Manual Review Required"
                  : schemaReport.compatible
                    ? "Schema Compatible"
                    : "Safe Migration Available"}
              </Badge>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={loadingMigration || Boolean(schemaReport?.compatible)}
            onClick={handleRunSafeMigration}
          >
            {loadingMigration ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
            )}
            Apply Safe Idempotent Migration
          </Button>
        </div>

        {schemaReport && (
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-6">
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Tables: <strong>{schemaReport.summary.existingTables}/{schemaReport.summary.totalTables}</strong>
            </div>
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Missing Tables: <strong>{schemaReport.summary.missingTables}</strong>
            </div>
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Missing Cols: <strong>{schemaReport.summary.missingColumns}</strong>
            </div>
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Missing Indexes: <strong>{schemaReport.summary.missingIndexes}</strong>
            </div>
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Type Mismatches: <strong>{schemaReport.summary.typeMismatches}</strong>
            </div>
            <div className="rounded bg-[#FAF6F0] px-3 py-2">
              Custom Cols Preserved: <strong>{schemaReport.summary.extraCustomColumns}</strong>
            </div>
          </div>
        )}

        {schemaReport && schemaReport.reviewWarnings.length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
            {schemaReport.reviewWarnings.map((w, i) => (
              <p key={i} className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {w}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Drag & Drop Upload + Mode */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFileChosen(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
            isDragging
              ? "border-[#126859] bg-[#126859]/5"
              : "border-[#D9CFC2] bg-[#FFFDF9]"
          }`}
        >
          <FileSpreadsheet className="mx-auto h-8 w-8 text-[#40243B]" />
          <p className="mt-2 text-sm font-semibold text-[#40243B]">
            Drag &amp; drop an Excel or CSV file here, or browse
          </p>
          <p className="mt-1 text-xs text-[#6A5864]">
            Supports .xlsx, .xls, .csv up to 15 MB. Formulas are never executed.
          </p>
          <div className="mt-3 flex items-center justify-center gap-3">
            <label className="cursor-pointer rounded-lg bg-[#40243B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#53304D]">
              <Upload className="inline h-3.5 w-3.5 mr-1.5" />
              Choose File
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => handleFileChosen(e.target.files?.[0])}
              />
            </label>
            {selectedFile && (
              <span className="text-xs font-medium text-[#126859]">
                {selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
              </span>
            )}
          </div>
        </div>

        {(statusMessage || errorMessage) && (
          <div
            className={`rounded-lg px-4 py-2.5 text-xs font-medium flex items-center gap-2 ${
              errorMessage
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
            }`}
          >
            {errorMessage ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{errorMessage || statusMessage}</span>
          </div>
        )}

        {/* Controls: Sheet, Mode, Source, Templates */}
        {columns.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#6A5864] mb-1">
                Worksheet
              </label>
              <Select
                value={activeSheet}
                onChange={(e) => {
                  const s = e.target.value;
                  setActiveSheet(s);
                  if (selectedFile) parseSelectedFile(selectedFile, s);
                }}
              >
                {sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6A5864] mb-1">
                Import Mode
              </label>
              <Select
                value={mode}
                onChange={(e) => {
                  const next = e.target.value as ImportMode;
                  setMode(next);
                  handleRefreshPreview(mapping, next);
                }}
              >
                <option value="insert_only">Insert Only (Skip Duplicates)</option>
                <option value="update_existing">Update Existing Only</option>
                <option value="insert_or_update">Insert + Update Matching</option>
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6A5864] mb-1">
                Data Source Label
              </label>
              <Input
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. Ahmedabad Leads Q4"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#6A5864] mb-1">
                Save Mapping Template
              </label>
              <div className="flex gap-1.5">
                <Input
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Template name"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSaveTemplate}
                >
                  <Save className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Saved Templates Pills */}
        {templates.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-[#6A5864]">
              Saved Templates:
            </span>
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="inline-flex items-center gap-1 rounded-full border border-[#E7E0D7] bg-[#FAF6F0] px-2.5 py-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="font-medium text-[#40243B] hover:underline"
                >
                  {tpl.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(tpl.id)}
                  className="text-[#6A5864] hover:text-red-600"
                  aria-label={`Delete template ${tpl.name}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Column Mapping Table */}
        {columns.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-[#E7E0D7]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF6F0] text-[#40243B]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Excel Column</th>
                  <th className="px-3 py-2 font-semibold">Detected Type</th>
                  <th className="px-3 py-2 font-semibold">Sample Values</th>
                  <th className="px-3 py-2 font-semibold">Map To StaySetu Field</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D7]">
                {columns.map((col) => (
                  <tr key={col.header}>
                    <td className="px-3 py-2 font-medium text-[#40243B]">
                      {col.header}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="outline">{col.inferredType}</Badge>
                    </td>
                    <td className="px-3 py-2 text-[#6A5864] max-w-xs truncate">
                      {col.sampleValues.join(" | ") || "—"}
                    </td>
                    <td className="px-3 py-2">
                      <Select
                        value={mapping[col.header] || ""}
                        onChange={(e) => {
                          const next = {
                            ...mapping,
                            [col.header]: e.target.value as DbLeadFieldKey | "",
                          };
                          setMapping(next);
                          handleRefreshPreview(next, mode);
                        }}
                      >
                        <option value="">-- Ignore Column --</option>
                        {fields.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label} {f.required ? "*" : ""}
                          </option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Preview Summary & Confirmation */}
        {preview && (
          <div className="space-y-4 rounded-lg border border-[#E7E0D7] bg-[#FFFDF9] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="outline">Total: {preview.totalRows}</Badge>
                <Badge variant="verified">Valid: {preview.validRows}</Badge>
                <Badge variant="outline">New: {preview.newRows}</Badge>
                <Badge variant="warning">Duplicates: {preview.duplicateRows}</Badge>
                <Badge variant="outline">Updates: {preview.updateCandidates}</Badge>
                <Badge variant={preview.invalidRows > 0 ? "danger" : "outline"}>
                  Invalid: {preview.invalidRows}
                </Badge>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={
                  loadingImport ||
                  loadingParse ||
                  preview.validRows === 0 ||
                  Boolean(schemaReport && !schemaReport.compatible)
                }
                onClick={handleExecuteImport}
              >
                {loadingImport ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                )}
                Confirm &amp; Execute Import
              </Button>
            </div>

            {preview.duplicatePreviews.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#40243B]">
                  Duplicate Resolution Preview (showing up to {preview.duplicatePreviews.length}):
                </p>
                <div className="max-h-40 overflow-y-auto rounded border border-[#E7E0D7] bg-white text-xs divide-y divide-[#E7E0D7]">
                  {preview.duplicatePreviews.slice(0, 10).map((d) => (
                    <div key={d.rowNumber} className="px-3 py-2 flex flex-wrap justify-between gap-2">
                      <span>
                        Row {d.rowNumber}: <strong>{d.incomingTitle}</strong> matched{" "}
                        <em>{d.matchedTitle}</em> ({d.matchReason})
                      </span>
                      <span className="text-[#6A5864]">
                        {mode === "insert_only"
                          ? "Will Skip"
                          : d.changes.length > 0
                            ? `Will Update: ${d.changes.map((c) => c.field).join(", ")}`
                            : "No field changes"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Import History */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-3">
        <h3 className="text-sm font-bold text-[#40243B]">Import History &amp; Audit Logs</h3>
        {history.length === 0 ? (
          <p className="text-xs text-[#6A5864]">No imports recorded yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E7E0D7]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF6F0] text-[#40243B]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Filename</th>
                  <th className="px-3 py-2 font-semibold">Mode</th>
                  <th className="px-3 py-2 font-semibold">Total</th>
                  <th className="px-3 py-2 font-semibold">Inserted</th>
                  <th className="px-3 py-2 font-semibold">Updated</th>
                  <th className="px-3 py-2 font-semibold">Skipped</th>
                  <th className="px-3 py-2 font-semibold">Failed</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Errors</th>
                  <th className="px-3 py-2 font-semibold text-right">Rollback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D7]">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 font-medium text-[#40243B]">
                      {item.filename}
                      {item.sheetName ? ` (${item.sheetName})` : ""}
                    </td>
                    <td className="px-3 py-2">{item.importMode}</td>
                    <td className="px-3 py-2">{item.totalRows}</td>
                    <td className="px-3 py-2 text-emerald-700 font-semibold">{item.importedRows}</td>
                    <td className="px-3 py-2">{item.updatedRows}</td>
                    <td className="px-3 py-2">{item.skippedRows}</td>
                    <td className="px-3 py-2 text-red-700 font-semibold">{item.failedRows}</td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          item.status === "completed"
                            ? "verified"
                            : item.status === "partial"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-[#6A5864]">
                      {formatDateShort(item.createdAt)}
                    </td>
                    <td className="px-3 py-2">
                      {item.failedRows > 0 ? (
                        <a
                          href={`/api/admin/imports/${encodeURIComponent(item.id)}/errors`}
                          className="inline-flex items-center gap-1 text-[#40243B] font-semibold hover:underline"
                        >
                          <Download className="h-3 w-3" />
                          CSV
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {item.status !== "rolled_back" && item.importedRows > 0 ? (
                        <button
                          type="button"
                          onClick={async () => {
                            if (
                              !confirm(
                                `Roll back "${item.filename}"? This deletes ${item.importedRows} imported property record(s).`
                              )
                            ) {
                              return;
                            }
                            const res = await fetch(
                              `/api/admin/imports?id=${encodeURIComponent(item.id)}`,
                              { method: "DELETE" }
                            );
                            if (res.ok) {
                              await loadDashboardData();
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Rollback
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
