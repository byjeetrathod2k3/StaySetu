"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Filter,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  X,
} from "lucide-react";
import type { PropertyCardDTO } from "@/lib/queries";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] w-full animate-pulse rounded-xl bg-[#ede9e3]" />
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
  pageTitle = "Find Accommodation in Ahmedabad",
  pageSubtitle,
}: SearchExperienceProps) {
  const router = useRouter();
  const [showMap, setShowMap] = useState(defaultMapView);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const [q, setQ] = useState(initialFilters.q || "");
  const [locality, setLocality] = useState(initialFilters.locality || "");
  const [type, setType] = useState(initialFilters.type || "all");
  const [gender, setGender] = useState(initialFilters.gender || "all");
  const [maxRent, setMaxRent] = useState(initialFilters.maxRent || "");
  const [food, setFood] = useState(initialFilters.food || "");
  const [sharing, setSharing] = useState(initialFilters.sharing || "");
  const [sort, setSort] = useState(initialFilters.sort || "relevant");
  const [verifiedOnly, setVerifiedOnly] = useState(
    initialFilters.verifiedOnly === "true"
  );
  const [ownerOnly, setOwnerOnly] = useState(
    initialFilters.ownerOnly === "true"
  );
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    initialFilters.amenities ? initialFilters.amenities.split(",") : []
  );

  function buildUrl(overrides: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams();
    const state: Record<string, string | undefined> = {
      q: q || undefined,
      locality: locality || undefined,
      type: type !== "all" ? type : undefined,
      gender: gender !== "all" ? gender : undefined,
      maxRent: maxRent || undefined,
      food: food || undefined,
      sharing: sharing || undefined,
      sort: sort !== "relevant" ? sort : undefined,
      verifiedOnly: verifiedOnly ? "true" : undefined,
      ownerOnly: ownerOnly ? "true" : undefined,
      amenities:
        selectedAmenities.length > 0 ? selectedAmenities.join(",") : undefined,
      landmark: initialFilters.landmark,
      ...overrides,
    };

    for (const [k, v] of Object.entries(state)) {
      if (v) params.set(k, v);
    }
    return `/search?${params.toString()}`;
  }

  function applyFilters() {
    setMobileFiltersOpen(false);
    router.push(buildUrl({ page: undefined }));
  }

  function resetFilters() {
    setQ("");
    setLocality("");
    setType("all");
    setGender("all");
    setMaxRent("");
    setFood("");
    setSharing("");
    setSort("relevant");
    setVerifiedOnly(false);
    setOwnerOnly(false);
    setSelectedAmenities([]);
    router.push("/search");
  }

  function toggleAmenity(slug: string) {
    setSelectedAmenities((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function saveCurrentSearch() {
    const name = `${locality || "Ahmedabad"} ${type !== "all" ? type : "Stays"}`;
    const res = await fetch("/api/user/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        queryParams: buildUrl().replace("/search?", ""),
      }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(buildUrl())}`);
      return;
    }
    if (res.ok) {
      setSaveStatus("Search saved!");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }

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
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Keyword / PIN
        </label>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, street, PIN..."
          className="mt-1.5 h-9 w-full rounded-lg border border-[#d6d3d1] bg-white px-3 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Locality
        </label>
        <Select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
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
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Property Type
        </label>
        <Select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="mt-1.5 h-9"
        >
          <option value="all">All Types</option>
          <option value="pg">PG</option>
          <option value="hostel">Hostel</option>
          <option value="coliving">Co-Living</option>
          <option value="private_room">Private Room</option>
          <option value="shared_apartment">Shared Apartment</option>
        </Select>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Gender Policy
        </label>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5">
          {[
            { val: "all", label: "All" },
            { val: "boys", label: "Boys" },
            { val: "girls", label: "Girls" },
            { val: "unisex", label: "Unisex" },
          ].map((g) => (
            <button
              key={g.val}
              type="button"
              onClick={() => setGender(g.val)}
              className={`h-8 rounded-md border text-xs font-medium cursor-pointer ${
                gender === g.val
                  ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                  : "border-[#e7e5e4] bg-white text-[#57534e]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Max Monthly Rent (₹)
        </label>
        <Select
          value={maxRent}
          onChange={(e) => setMaxRent(e.target.value)}
          className="mt-1.5 h-9"
        >
          <option value="">Any Budget</option>
          <option value="6500">Up to ₹6,500</option>
          <option value="8500">Up to ₹8,500</option>
          <option value="10500">Up to ₹10,500</option>
          <option value="13000">Up to ₹13,000</option>
          <option value="17000">Up to ₹17,000</option>
        </Select>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Food &amp; Sharing
        </label>
        <div className="mt-1.5 space-y-2">
          <Select
            value={food}
            onChange={(e) => setFood(e.target.value)}
            className="h-9"
          >
            <option value="">Any Food Option</option>
            <option value="included">Meals Included</option>
            <option value="veg_only">Pure Veg Only</option>
          </Select>

          <Select
            value={sharing}
            onChange={(e) => setSharing(e.target.value)}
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
          {[
            { slug: "wifi", label: "Wi-Fi" },
            { slug: "ac", label: "AC" },
            { slug: "attached-bath", label: "Attached Bath" },
            { slug: "laundry", label: "Laundry" },
            { slug: "parking", label: "Parking" },
            { slug: "kitchen", label: "Kitchen" },
            { slug: "cctv", label: "CCTV" },
            { slug: "power-backup", label: "Power Backup" },
          ].map((am) => {
            const active = selectedAmenities.includes(am.slug);
            return (
              <button
                key={am.slug}
                type="button"
                onClick={() => toggleAmenity(am.slug)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                    : "border-[#e7e5e4] bg-white text-[#57534e]"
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
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="h-4 w-4 accent-[#0f766e]"
          />
          Verified listings only
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[#1c1917] cursor-pointer">
          <input
            type="checkbox"
            checked={ownerOnly}
            onChange={(e) => setOwnerOnly(e.target.checked)}
            className="h-4 w-4 accent-[#c2410c]"
          />
          Direct owner listings only
        </label>
      </div>

      <div className="flex gap-2 pt-2">
        <Button onClick={applyFilters} className="flex-1">
          Apply Filters
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={resetFilters}
          aria-label="Reset filters"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Top Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[#e7e5e4] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1c1917]">{pageTitle}</h1>
          <p className="mt-1 text-sm text-[#57534e]">
            {pageSubtitle ||
              `Showing ${total} accommodation${total === 1 ? "" : "s"} · Zero brokerage`}
          </p>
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
            Filters
          </Button>

          <Select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              router.push(buildUrl({ sort: e.target.value, page: undefined }));
            }}
            className="h-9 w-44 text-xs"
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
          <div className="sticky top-20 rounded-xl border border-[#e7e5e4] bg-white p-4">
            {FilterPanel}
          </div>
        </aside>

        {/* Results + Optional Map */}
        <div className="flex-1 min-w-0">
          {showMap && (
            <div className="mb-6 overflow-hidden rounded-xl border border-[#e7e5e4] bg-white p-2">
              <LeafletMap
                items={mapMarkers}
                highlightedId={highlightedId}
                className="h-[380px] w-full rounded-lg"
              />
            </div>
          )}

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
              {initialItems.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  onHover={setHighlightedId}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={12}
            onPageChange={(nextPage) => router.push(buildUrl({ page: String(nextPage) }))}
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
        >
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#e7e5e4] pb-3">
              <h2 className="text-base font-bold text-[#1c1917]">Filters</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-[#57534e]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
