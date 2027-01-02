"use client";

import React, { useEffect, useMemo, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Filter,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  RotateCcw,
  X,
} from "lucide-react";
import type { PropertyCardDTO } from "@/lib/queries";
import {
  AMENITY_OPTIONS,
  BUDGET_OPTIONS,
  buildSearchUrl,
  createEmptyFilterState,
  getActiveFilterChips,
  parseInitialFilters,
  PROPERTY_TYPE_OPTIONS,
  type SearchFilterState,
} from "@/lib/search-filters";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] w-full animate-pulse rounded-xl bg-[#ede9e3]" />
  ),
});

interface LocalityOption {
  slug: string;
  name: string;
}

interface SearchExperienceProps {
  initialItems: PropertyCardDTO[];
  total: number;
  page: number;
  totalPages: number;
  localities: LocalityOption[];
  initialFilters: Record<string, string | undefined>;
  defaultMapView?: boolean;
  basePath?: string;
  pageSize?: number;
  pageTitle?: string;
  pageSubtitle?: string;
}

export function SearchExperience({
  initialItems,
  total,
  page,
  totalPages,
  localities,
  initialFilters,
  defaultMapView = false,
  basePath = "/search",
  pageSize = 12,
  pageTitle = "Find Accommodation in Ahmedabad",
  pageSubtitle,
}: SearchExperienceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const [showMap, setShowMap] = useState(defaultMapView);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilterState>(() =>
    parseInitialFilters(initialFilters)
  );
  const qDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isEditingQRef = useRef(false);

  // Sync local filter state when URL-driven initialFilters change (e.g. Back/Forward or header links)
  const initialFiltersKey = JSON.stringify(initialFilters);
  useEffect(() => {
    if (isEditingQRef.current) return;
    setFilters(parseInitialFilters(initialFilters));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFiltersKey]);

  useEffect(() => {
    return () => {
      if (qDebounceRef.current) clearTimeout(qDebounceRef.current);
    };
  }, []);

  function navigateWithState(
    nextState: SearchFilterState,
    pageOverride?: string
  ) {
    const targetUrl = buildSearchUrl(nextState, basePath, {
      page: pageOverride,
    });
    startTransition(() => {
      if (pathname === basePath && !pageOverride) {
        router.replace(targetUrl, { scroll: false });
      } else {
        router.push(targetUrl);
      }
    });
  }

  function updateFilters(
    patch: Partial<SearchFilterState>,
    options: { debounceQ?: boolean } = {}
  ) {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (qDebounceRef.current) {
        clearTimeout(qDebounceRef.current);
        qDebounceRef.current = null;
      }

      if (options.debounceQ) {
        isEditingQRef.current = true;
        qDebounceRef.current = setTimeout(() => {
          isEditingQRef.current = false;
          navigateWithState(next);
        }, 300);
      } else {
        isEditingQRef.current = false;
        navigateWithState(next);
      }
      return next;
    });
  }

  function resetFilters() {
    if (qDebounceRef.current) {
      clearTimeout(qDebounceRef.current);
      qDebounceRef.current = null;
    }
    isEditingQRef.current = false;
    const empty = createEmptyFilterState("relevant");
    setFilters(empty);
    navigateWithState(empty);
  }

  function toggleType(value: string) {
    const nextTypes = filters.types.includes(value)
      ? filters.types.filter((t) => t !== value)
      : [...filters.types, value];
    updateFilters({ types: nextTypes });
  }

  function toggleAmenity(slug: string) {
    const nextAmenities = filters.amenities.includes(slug)
      ? filters.amenities.filter((s) => s !== slug)
      : [...filters.amenities, slug];
    updateFilters({ amenities: nextAmenities });
  }

  async function saveCurrentSearch() {
    const name = `${filters.locality || "Ahmedabad"} ${
      filters.types.length > 0 ? filters.types.join(", ") : "Stays"
    }`;
    const fullUrl = buildSearchUrl(filters, basePath);
    const queryParams = fullUrl.includes("?") ? fullUrl.split("?")[1] : "";
    const res = await fetch("/api/user/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        queryParams,
      }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(fullUrl)}`);
      return;
    }
    if (res.ok) {
      setSaveStatus("Search saved!");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }

  const activeChips = useMemo(
    () => getActiveFilterChips(filters, localities),
    [filters, localities]
  );

  const hasCustomMaxRent =
    Boolean(filters.maxRent) &&
    !BUDGET_OPTIONS.some((b) => b.value === filters.maxRent);

  const mapMarkers = useMemo(
    () =>
      initialItems.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        lat: p.lat,
        lng: p.lng,
        minRent: p.minRent,
        localityName: p.localityName,
        isDemo: p.isDemo,
      })),
    [initialItems]
  );

  const FilterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-[#e7e5e4] pb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-[#1c1917]">Filters</h2>
          {activeChips.length > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c2410c] px-1.5 text-[11px] font-semibold text-white">
              {activeChips.length}
            </span>
          )}
        </div>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#c2410c] hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Clear all
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor="filter-keyword"
          className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]"
        >
          Keyword / PIN
        </label>
        <div className="relative mt-1.5">
          <input
            id="filter-keyword"
            type="text"
            value={filters.q}
            onChange={(e) => updateFilters({ q: e.target.value }, { debounceQ: true })}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                updateFilters({ q: filters.q });
              }
            }}
            placeholder="Search name, street, PIN..."
            className="h-9 w-full rounded-lg border border-[#d6d3d1] bg-white pl-3 pr-8 text-sm focus:border-[#c2410c] focus:outline-none"
          />
          {filters.q && (
            <button
              type="button"
              aria-label="Clear keyword search"
              onClick={() => updateFilters({ q: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#78716c] hover:bg-[#f5f5f4] hover:text-[#1c1917] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-locality"
          className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]"
        >
          Locality
        </label>
        <Select
          id="filter-locality"
          value={filters.locality}
          onChange={(e) => updateFilters({ locality: e.target.value })}
          className="mt-1.5 h-9"
        >
          <option value="">All Ahmedabad Localities</option>
          {localities.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Property Type
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PROPERTY_TYPE_OPTIONS.map((opt) => {
            const active = filters.types.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleType(opt.value)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                    : "border-[#e7e5e4] bg-white text-[#57534e] hover:border-[#d6d3d1]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Gender Policy
        </span>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5">
          {[
            { val: "all", label: "All" },
            { val: "boys", label: "Boys" },
            { val: "girls", label: "Girls" },
            { val: "unisex", label: "Unisex" },
          ].map((g) => {
            const active = filters.gender === g.val;
            return (
              <button
                key={g.val}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateFilters({
                    gender: active && g.val !== "all" ? "all" : g.val,
                  })
                }
                className={`h-9 sm:h-8 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                    : "border-[#e7e5e4] bg-white text-[#57534e] hover:border-[#d6d3d1]"
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-max-rent"
          className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]"
        >
          Max Monthly Rent (₹)
        </label>
        <Select
          id="filter-max-rent"
          value={filters.maxRent}
          onChange={(e) => updateFilters({ maxRent: e.target.value })}
          className="mt-1.5 h-9"
        >
          <option value="">Any Budget</option>
          {BUDGET_OPTIONS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
          {hasCustomMaxRent && (
            <option value={filters.maxRent}>
              Up to ₹{Number(filters.maxRent).toLocaleString("en-IN")}
            </option>
          )}
        </Select>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Food &amp; Sharing
        </span>
        <div className="mt-1.5 space-y-2">
          <Select
            aria-label="Food option"
            value={filters.food}
            onChange={(e) => updateFilters({ food: e.target.value })}
            className="h-9"
          >
            <option value="">Any Food Option</option>
            <option value="included">Meals Included</option>
            <option value="veg_only">Pure Veg Only</option>
          </Select>

          <Select
            aria-label="Sharing capacity"
            value={filters.sharing}
            onChange={(e) => updateFilters({ sharing: e.target.value })}
            className="h-9"
          >
            <option value="">Any Sharing</option>
            <option value="1">Single / Private Room</option>
            <option value="2">Double Sharing</option>
            <option value="3">Triple Sharing</option>
          </Select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Must-Have Amenities
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {AMENITY_OPTIONS.map((am) => {
            const active = filters.amenities.includes(am.slug);
            return (
              <button
                key={am.slug}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAmenity(am.slug)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                    : "border-[#e7e5e4] bg-white text-[#57534e] hover:border-[#d6d3d1]"
                }`}
              >
                {am.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#e7e5e4] pt-4">
        <label className="flex items-center gap-2 text-xs font-medium text-[#1c1917] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={(e) => updateFilters({ verifiedOnly: e.target.checked })}
            className="h-4 w-4 accent-[#0f766e]"
          />
          Verified listings only
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[#1c1917] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.ownerOnly}
            onChange={(e) => updateFilters({ ownerOnly: e.target.checked })}
            className="h-4 w-4 accent-[#c2410c]"
          />
          Direct owner listings only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Top Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[#e7e5e4] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1c1917]">{pageTitle}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-[#57534e]">
            <span>
              {pageSubtitle ||
                `Showing ${total} accommodation${total === 1 ? "" : "s"} · Zero brokerage`}
            </span>
            {isPending && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#c2410c]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Updating…
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            <Filter className="h-4 w-4" />
            <span>
              Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}
            </span>
          </Button>

          <Select
            aria-label="Sort results"
            value={filters.sort}
            onChange={(e) => updateFilters({ sort: e.target.value })}
            className="h-9 w-full sm:w-44 text-xs"
          >
            <option value="relevant">Sort: Relevant</option>
            <option value="rent_asc">Rent: Low to High</option>
            <option value="rent_desc">Rent: High to Low</option>
            <option value="beds_desc">Most Beds Available</option>
            <option value="newest">Recently Updated</option>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={saveCurrentSearch}
          >
            <Bookmark className="h-4 w-4" />
            <span>{saveStatus || "Save Search"}</span>
          </Button>

          <Button
            type="button"
            variant={showMap ? "primary" : "outline"}
            size="sm"
            onClick={() => setShowMap((v) => !v)}
          >
            {showMap ? (
              <>
                <LayoutGrid className="h-4 w-4" />
                Grid Only
              </>
            ) : (
              <>
                <MapIcon className="h-4 w-4" />
                Show Map
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-xl border border-[#E7E0D7] bg-white p-4">
            {FilterPanel}
          </div>
        </aside>

        {/* Results + Optional Map */}
        <div className="flex-1 min-w-0">
          {activeChips.length > 0 && (
            <div
              aria-label="Active filters"
              className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#e7e5e4] bg-white px-3.5 py-2.5"
            >
              <span className="text-xs font-semibold text-[#57534e]">
                Active:
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => updateFilters(chip.removePatch)}
                  aria-label={`Remove ${chip.label}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#fed7aa] bg-[#fff7ed] px-2.5 py-1 text-xs font-medium text-[#9a3412] transition-colors hover:bg-[#ffedd5] cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 shrink-0" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto text-xs font-semibold text-[#57534e] hover:text-[#1c1917] hover:underline cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {showMap && (
            <div className="mb-6 overflow-hidden rounded-xl border border-[#e7e5e4] bg-white p-2">
              <LeafletMap
                items={mapMarkers}
                highlightedId={highlightedId}
                className="h-[380px] w-full rounded-lg"
              />
            </div>
          )}

          <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {initialItems.length === 0 ? (
              <EmptyState
                title="No matching accommodations found"
                description="Try widening your rent range, clearing amenity filters, or searching nearby Ahmedabad localities."
                action={
                  <Button variant="outline" onClick={resetFilters}>
                    Reset All Filters
                  </Button>
                }
              />
            ) : (
              <div
                className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                  showMap ? "xl:grid-cols-2" : "xl:grid-cols-3"
                }`}
              >
                {initialItems.map((prop, idx) => (
                  <PropertyCard
                    key={prop.id}
                    property={prop}
                    onHover={setHighlightedId}
                    priority={idx < 3}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={(nextPage) =>
              navigateWithState(filters, String(nextPage))
            }
          />
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter accommodations"
          className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e7e5e4] px-5 py-3.5">
              <h2 className="text-base font-bold text-[#1c1917]">
                Filter Accommodations
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-[#57534e]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanel}</div>
            <div className="border-t border-[#e7e5e4] bg-white px-5 py-3">
              <Button
                type="button"
                className="w-full"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Show {total} Result{total === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
