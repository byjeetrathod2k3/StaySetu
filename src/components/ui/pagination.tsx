"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

type PageToken = number | "ellipsis-left" | "ellipsis-right";

export function buildPaginationTokens(
  current: number,
  total: number
): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) {
    tokens.push("ellipsis-left");
  } else {
    for (let p = 2; p < left; p++) tokens.push(p);
  }

  for (let p = left; p <= right; p++) {
    tokens.push(p);
  }

  if (right < total - 1) {
    tokens.push("ellipsis-right");
  } else {
    for (let p = right + 1; p < total; p++) tokens.push(p);
  }

  tokens.push(total);
  return tokens;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize = 12,
  onPageChange,
  itemLabel = "properties",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const tokens = buildPaginationTokens(safePage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-col items-center justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white px-4 py-3 sm:flex-row"
    >
      <p className="text-xs font-medium text-[#6A5864] sm:text-sm">
        Showing{" "}
        <span className="font-semibold text-[#162B2B]">
          {start}–{end}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-[#162B2B]">{totalItems}</span>{" "}
        {itemLabel}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E7E0D7] bg-white px-2.5 text-xs font-medium text-[#162B2B] transition-colors hover:bg-[#FFFAF1] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Desktop & Tablet windowed page numbers */}
        <div className="hidden items-center gap-1 sm:flex">
          {tokens.map((token) =>
            typeof token === "string" ? (
              <span
                key={token}
                aria-hidden="true"
                className="flex h-9 w-8 items-center justify-center text-sm text-[#6A5864]"
              >
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                aria-current={token === safePage ? "page" : undefined}
                aria-label={`Page ${token}`}
                className={`h-9 min-w-9 rounded-lg border px-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  token === safePage
                    ? "border-[#40243B] bg-[#40243B] text-white"
                    : "border-[#E7E0D7] bg-white text-[#162B2B] hover:border-[#40243B]/40 hover:bg-[#FFFAF1]"
                }`}
              >
                {token}
              </button>
            )
          )}
        </div>

        {/* Mobile compact indicator */}
        <div className="flex items-center gap-1.5 sm:hidden">
          <span className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-semibold text-[#40243B]">
            Page {safePage} of {totalPages}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E7E0D7] bg-white px-2.5 text-xs font-medium text-[#162B2B] transition-colors hover:bg-[#FFFAF1] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:px-3 sm:text-sm"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
