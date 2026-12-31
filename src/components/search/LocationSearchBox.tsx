"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface Suggestion {
  kind: "locality" | "landmark";
  slug: string;
  label: string;
  sublabel: string;
}

export function LocationSearchBox({
  initialQuery = "",
  initialType = "all",
}: {
  initialQuery?: string;
  initialType?: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/locations/autocomplete?q=${encodeURIComponent(query)}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => setSuggestions(d.results || []))
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (type !== "all") params.set("type", type);
    setOpen(false);
    router.push(`/search?${params.toString()}`);
  }

  function selectSuggestion(s: Suggestion) {
    const params = new URLSearchParams();
    if (s.kind === "locality") params.set("locality", s.slug);
    if (s.kind === "landmark") params.set("landmark", s.slug);
    if (type !== "all") params.set("type", type);
    setQuery(s.label);
    setOpen(false);
    router.push(`/search?${params.toString()}`);
  }

  function handleNearMe() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const params = new URLSearchParams();
        params.set("lat", pos.coords.latitude.toFixed(5));
        params.set("lng", pos.coords.longitude.toFixed(5));
        params.set("sort", "distance");
        if (type !== "all") params.set("type", type);
        router.push(`/search?${params.toString()}`);
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000 }
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-xl border border-[#E7E0D7] bg-white p-2 shadow-[var(--shadow-sm)] sm:flex-row sm:items-center"
      >
        <div className="relative flex flex-1 items-center">
          <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#6A5864]" />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            className="h-10 w-full bg-transparent px-3 text-sm text-[#162B2B] placeholder:text-[#6A5864]/75 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleNearMe}
            title="Use my current location"
            aria-label="Search near my current location"
            className="mr-1 inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#126859] hover:bg-[#eef7f5] cursor-pointer shrink-0"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {locating ? "Locating..." : "Near me"}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 border-t border-[#E7E0D7] pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
          <select
            aria-label="Accommodation type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="h-10 flex-1 min-w-0 rounded-lg bg-[#FFFAF1] px-3 text-sm font-medium text-[#40243B] focus:outline-none sm:flex-initial"
          >
            <option value="all">All Stays</option>
            <option value="pg">PG</option>
            <option value="hostel">Hostel</option>
            <option value="coliving">Co-Living</option>
            <option value="private_room">Private Room</option>
            <option value="shared_apartment">Shared Flat</option>
          </select>

          <Button type="submit" size="md" className="shrink-0">
            {t.searchBtn}
          </Button>
        </div>
      </form>

      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[#E7E0D7] bg-white p-1.5 shadow-[var(--shadow-md)]"
        >
          {suggestions.map((s) => (
            <button
              key={`${s.kind}-${s.slug}`}
              type="button"
              onClick={() => selectSuggestion(s)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-[#FFFAF1] cursor-pointer"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#AE432E]" />
              <div>
                <div className="text-sm font-medium text-[#162B2B]">{s.label}</div>
                <div className="text-xs text-[#6A5864]">{s.sublabel}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
