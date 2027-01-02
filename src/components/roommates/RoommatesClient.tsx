"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Sparkles, Users, AlertCircle } from "lucide-react";
import { computeCompatibility } from "@/lib/compatibility";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";

interface RoommateItem {
  id: string;
  userId: string;
  userName: string;
  userOccupation: string;
  listingMode: string;
  headline: string;
  bio: string;
  occupationType: string;
  gender: string;
  preferredLocalities: string[];
  budgetMin: number;
  budgetMax: number;
  foodPreference: string;
  smokingPreference: string;
  sleepSchedule: string;
  cleanlinessLevel: number;
  wfhFrequency: string;
  openToTeamUp: boolean;
  isDemo: boolean;
}

export function RoommatesClient({
  profiles,
  localities,
}: {
  profiles: RoommateItem[];
  localities: { slug: string; name: string }[];
}) {
  const [mode, setMode] = useState<"all" | "room_wanted" | "room_available">("all");
  const [localityFilter, setLocalityFilter] = useState("");
  const [foodPref, setFoodPref] = useState("veg");
  const [smokingPref, setSmokingPref] = useState("non_smoker");
  const [sleepPref, setSleepPref] = useState("early_bird");
  const [budgetMax, setBudgetMax] = useState(12000);
  const [cleanliness, setCleanliness] = useState(4);

  const scored = useMemo(() => {
    return profiles
      .filter((p) => (mode === "all" ? true : p.listingMode === mode))
      .filter((p) =>
        localityFilter ? p.preferredLocalities.includes(localityFilter) : true
      )
      .map((p) => {
        const compat = computeCompatibility(
          {
            preferredLocalities: localityFilter
              ? [localityFilter]
              : p.preferredLocalities,
            budgetMin: 4000,
            budgetMax,
            foodPreference: foodPref,
            smokingPreference: smokingPref,
            sleepSchedule: sleepPref,
            cleanlinessLevel: cleanliness,
            wfhFrequency: "sometimes",
          },
          {
            preferredLocalities: p.preferredLocalities,
            budgetMin: p.budgetMin,
            budgetMax: p.budgetMax,
            foodPreference: p.foodPreference,
            smokingPreference: p.smokingPreference,
            sleepSchedule: p.sleepSchedule,
            cleanlinessLevel: p.cleanlinessLevel,
            wfhFrequency: p.wfhFrequency,
          }
        );
        return { ...p, compat };
      })
      .sort((a, b) => b.compat.score - a.compat.score);
  }, [profiles, mode, localityFilter, foodPref, smokingPref, sleepPref, budgetMax, cleanliness]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e7e5e4] pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="verified">Transparent Compatibility Engine</Badge>
          <h1 className="mt-2 text-2xl font-bold text-[#1c1917] sm:text-3xl">
            Find Compatible Roommates in Ahmedabad
          </h1>
          <p className="mt-1 text-sm text-[#57534e]">
            Adjust your lifestyle preferences below to see why each match is
            suggested. Zero hidden profiling.
          </p>
        </div>
        <Link href="/dashboard">
          <Button>Post Your Roommate Profile</Button>
        </Link>
      </div>

      {/* Mode Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { val: "all" as const, label: "All Profiles" },
          { val: "room_wanted" as const, label: "Room Wanted (Seekers)" },
          { val: "room_available" as const, label: "Room Available (Hosts)" },
        ].map((t) => (
          <button
            key={t.val}
            type="button"
            onClick={() => setMode(t.val)}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer ${
              mode === t.val
                ? "border-[#c2410c] bg-[#fff7ed] text-[#c2410c]"
                : "border-[#e7e5e4] bg-white text-[#57534e]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Interactive Compatibility Preferences Bar */}
      <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#e7e5e4] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Locality
          </label>
          <Select
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            className="mt-1 h-9 text-xs"
          >
            <option value="">Any Locality</option>
            {localities.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Your Max Budget
          </label>
          <Select
            value={String(budgetMax)}
            onChange={(e) => setBudgetMax(Number(e.target.value))}
            className="mt-1 h-9 text-xs"
          >
            <option value="7500">Up to ₹7,500</option>
            <option value="10000">Up to ₹10,000</option>
            <option value="12000">Up to ₹12,000</option>
            <option value="16000">Up to ₹16,000</option>
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Food
          </label>
          <Select
            value={foodPref}
            onChange={(e) => setFoodPref(e.target.value)}
            className="mt-1 h-9 text-xs"
          >
            <option value="veg">Pure Veg</option>
            <option value="non_veg">Non-Veg OK</option>
            <option value="no_preference">No Preference</option>
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Smoking
          </label>
          <Select
            value={smokingPref}
            onChange={(e) => setSmokingPref(e.target.value)}
            className="mt-1 h-9 text-xs"
          >
            <option value="non_smoker">Non-Smoker</option>
            <option value="outside_only">Outside Only</option>
            <option value="okay">Okay</option>
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Sleep Schedule
          </label>
          <Select
            value={sleepPref}
            onChange={(e) => setSleepPref(e.target.value)}
            className="mt-1 h-9 text-xs"
          >
            <option value="early_bird">Early Bird</option>
            <option value="night_owl">Night Owl</option>
            <option value="flexible">Flexible</option>
          </Select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-[#57534e]">
            Cleanliness (1–5)
          </label>
          <Select
            value={String(cleanliness)}
            onChange={(e) => setCleanliness(Number(e.target.value))}
            className="mt-1 h-9 text-xs"
          >
            <option value="5">5 — Very Tidy</option>
            <option value="4">4 — Clean</option>
            <option value="3">3 — Moderate</option>
          </Select>
        </div>
      </div>

      {/* Profiles Grid */}
      {scored.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#E7E0D7] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#40243B]">
            No matching roommate profiles found
          </p>
          <p className="mt-1 text-xs text-[#6A5864]">
            Try clearing your locality or food preference filter, or post your own roommate profile.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {scored.map((p) => (
          <article
            key={p.id}
            className="flex flex-col rounded-xl border border-[#e7e5e4] bg-white p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {p.isDemo && <Badge variant="demo">Demo Profile</Badge>}
                <Badge
                  variant={p.listingMode === "room_available" ? "verified" : "brand"}
                >
                  {p.listingMode === "room_available"
                    ? "Room Available"
                    : "Room Wanted"}
                </Badge>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#f0fdfa] border border-[#99f6e4] px-2.5 py-1 text-xs font-bold text-[#0f766e]">
                <Sparkles className="h-3 w-3" />
                {p.compat.score}% Match
              </div>
            </div>

            <h2 className="mt-3 text-base font-bold text-[#1c1917] leading-snug">
              {p.headline}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#57534e]">
              {p.userName} · {p.userOccupation}
            </p>
            <p className="mt-2.5 text-sm text-[#57534e] line-clamp-3">{p.bio}</p>

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 rounded bg-[#faf9f6] px-2 py-1 font-mono font-semibold text-[#1c1917]">
                {formatINR(p.budgetMin)}–{formatINR(p.budgetMax)}/mo
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-[#faf9f6] px-2 py-1 text-[#57534e]">
                <MapPin className="h-3 w-3 text-[#c2410c]" />
                {p.preferredLocalities.join(", ")}
              </span>
              {p.openToTeamUp && (
                <span className="inline-flex items-center gap-1 rounded bg-[#eef2ff] px-2 py-1 text-[#4338ca]">
                  <Users className="h-3 w-3" />
                  Open to Team Up
                </span>
              )}
            </div>

            {/* Transparent Match Explanation */}
            <div className="mt-4 space-y-1.5 border-t border-[#e7e5e4] pt-3 text-xs">
              {p.compat.reasons.slice(0, 3).map((r, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[#0f766e]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{r}</span>
                </div>
              ))}
              {p.compat.conflicts.slice(0, 1).map((c, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[#b45309]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Note: {c}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
        </div>
      )}
    </div>
  );
}
