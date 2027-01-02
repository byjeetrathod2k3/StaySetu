"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  csvValue?: (row: T) => string;
}

interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  statusFilter?: {
    label: string;
    getValue: (row: T) => string;
    options: { value: string; label: string }[];
  };
  exportFilename?: string;
  emptyText?: string;
  bulkActions?: {
    label: string;
    variant?: "primary" | "outline" | "danger" | "verified";
    onAction: (selectedIds: string[]) => Promise<void> | void;
  }[];
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = "Search records...",
  searchKeys,
  statusFilter,
  exportFilename,
  emptyText = "No matching records found.",
  bulkActions,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [statusVal, setStatusVal] = useState("all");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    let rows = [...data];
    if (query.trim() && searchKeys) {
      const q = query.trim().toLowerCase();
      rows = rows.filter((r) => searchKeys(r).toLowerCase().includes(q));
    }
    if (statusFilter && statusVal !== "all") {
      rows = rows.filter((r) => statusFilter.getValue(r) === statusVal);
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        rows.sort((a, b) => {
          const va = col.sortValue!(a);
          const vb = col.sortValue!(b);
          const cmp =
            typeof va === "number" && typeof vb === "number"
              ? va - vb
              : String(va).localeCompare(String(vb));
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }
    return rows;
  }, [data, query, searchKeys, statusFilter, statusVal, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function exportCsv() {
    const csvCols = columns.filter((c) => c.csvValue);
    const header = csvCols.map((c) => `"${c.header}"`).join(",");
    const lines = filtered.map((row) =>
      csvCols
        .map((c) => `"${String(c.csvValue!(row)).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFilename || "staysetu-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {searchKeys && (
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#6A5864]" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="h-9 pl-9 text-xs"
              />
            </div>
          )}
          {statusFilter && (
            <Select
              aria-label={statusFilter.label}
              value={statusVal}
              onChange={(e) => {
                setStatusVal(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full sm:w-44 text-xs"
            >
              <option value="all">All {statusFilter.label}</option>
              {statusFilter.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bulkActions && selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#DCE78A]/40 px-2.5 py-1">
              <span className="text-xs font-semibold text-[#40243B]">
                {selected.length} selected:
              </span>
              {bulkActions.map((ba) => (
                <Button
                  key={ba.label}
                  type="button"
                  size="sm"
                  variant={ba.variant || "outline"}
                  onClick={async () => {
                    await ba.onAction(selected);
                    setSelected([]);
                  }}
                >
                  {ba.label}
                </Button>
              ))}
            </div>
          )}

          {exportFilename && (
            <Button type="button" size="sm" variant="outline" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              CSV
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E7E0D7] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E7E0D7] bg-[#FFFAF1] text-[#6A5864]">
            <tr>
              {bulkActions && (
                <th className="w-10 p-3">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={
                      paged.length > 0 &&
                      paged.every((r) => selected.includes(r.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelected(paged.map((r) => r.id));
                      } else {
                        setSelected([]);
                      }
                    }}
                    className="h-4 w-4 accent-[#40243B]"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th key={col.key} className="p-3 font-semibold">
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#40243B] cursor-pointer"
                    >
                      {col.header}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E0D7]">
            {paged.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (bulkActions ? 1 : 0)}
                  className="p-8 text-center text-sm text-[#6A5864]"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              paged.map((row) => (
                <tr key={row.id} className="hover:bg-[#FFFAF1]/60">
                  {bulkActions && (
                    <td className="p-3">
                      <input
                        type="checkbox"
                        aria-label={`Select row ${row.id}`}
                        checked={selected.includes(row.id)}
                        onChange={(e) => {
                          setSelected((prev) =>
                            e.target.checked
                              ? [...prev, row.id]
                              : prev.filter((id) => id !== row.id)
                          );
                        }}
                        className="h-4 w-4 accent-[#40243B]"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className="p-3 align-middle">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Adaptation */}
      <div className="space-y-3 md:hidden">
        {paged.length === 0 ? (
          <div className="rounded-xl border border-[#E7E0D7] bg-white p-6 text-center text-sm text-[#6A5864]">
            {emptyText}
          </div>
        ) : (
          paged.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-[#E7E0D7] bg-white p-4 space-y-2.5 text-xs"
            >
              {bulkActions && (
                <label className="flex items-center gap-2 border-b border-[#E7E0D7] pb-2 text-[11px] font-semibold text-[#40243B] cursor-pointer">
                  <input
                    type="checkbox"
                    aria-label={`Select row ${row.id}`}
                    checked={selected.includes(row.id)}
                    onChange={(e) => {
                      setSelected((prev) =>
                        e.target.checked
                          ? [...prev, row.id]
                          : prev.filter((x) => x !== row.id)
                      );
                    }}
                    className="h-4 w-4 accent-[#40243B]"
                  />
                  <span>Select</span>
                </label>
              )}
              {columns.map((col) => (
                <div
                  key={col.key}
                  className="flex items-start justify-between gap-3"
                >
                  <span className="shrink-0 font-semibold text-[#6A5864]">
                    {col.header}:
                  </span>
                  <div className="min-w-0 flex flex-wrap justify-end text-right break-words">
                    {col.render(row)}
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#6A5864]">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
