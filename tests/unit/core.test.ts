import { describe, expect, it, beforeAll } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { computeCompatibility } from "@/lib/compatibility";
import { formatINR, haversineKm, slugify } from "@/lib/utils";
import { getPropertyBySlug, searchProperties, computeDataQualityScore } from "@/lib/queries";
import { fuzzyMatch, normalizeSearchQuery } from "@/lib/search-intelligence";
import { hasPermission, isAdminRole, isOwnerRole } from "@/lib/rbac";
import { buildPaginationTokens } from "@/components/ui/pagination";
import {
  CONSENT_POLICY_VERSION,
  createConsentPreferences,
  isConsentValid,
  parseConsentJson,
} from "@/lib/consent";

describe("Crypto & Password Hashing", () => {
  it("hashes and verifies passwords with timing-safe comparison", () => {
    const hash = hashPassword("TestPass@123");
    expect(hash).toContain(":");
    expect(verifyPassword("TestPass@123", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);
  });
});

describe("Utils & Geo", () => {
  it("formats INR cleanly", () => {
    expect(formatINR(8500)).toBe("₹8,500");
  });

  it("computes Haversine distance accurately", () => {
    // Navrangpura to Prahlad Nagar ~ 6km
    const km = haversineKm(23.0365, 72.5611, 23.0124, 72.5074);
    expect(km).toBeGreaterThan(4);
    expect(km).toBeLessThan(8);
  });

  it("slugifies titles cleanly", () => {
    expect(slugify("Navrang Scholars PG (Demo)")).toBe("navrang-scholars-pg-demo");
  });
});

describe("Roommate Compatibility Engine", () => {
  it("scores aligned profiles higher than conflicting ones", () => {
    const seeker = {
      preferredLocalities: ["navrangpura"],
      budgetMin: 6000,
      budgetMax: 10000,
      foodPreference: "veg",
      smokingPreference: "non_smoker",
      sleepSchedule: "early_bird",
      cleanlinessLevel: 5,
      wfhFrequency: "sometimes",
    };

    const highMatch = computeCompatibility(seeker, {
      ...seeker,
      preferredLocalities: ["navrangpura", "vastrapur"],
    });
    const lowMatch = computeCompatibility(seeker, {
      preferredLocalities: ["maninagar"],
      budgetMin: 15000,
      budgetMax: 20000,
      foodPreference: "non_veg",
      smokingPreference: "okay",
      sleepSchedule: "night_owl",
      cleanlinessLevel: 2,
      wfhFrequency: "always",
    });

    expect(highMatch.score).toBeGreaterThanOrEqual(90);
    expect(lowMatch.score).toBeLessThan(40);
    expect(lowMatch.conflicts.length).toBeGreaterThan(0);
  });
});

describe("Database Search & Privacy Integration (PGlite)", () => {
  beforeAll(() => {
    process.env.PGLITE_DATA_DIR = ":memory:";
  });

  it("searches seeded Ahmedabad properties and filters by locality and gender", async () => {
    const all = await searchProperties({ limit: 20 });
    expect(all.total).toBeGreaterThanOrEqual(12);

    const girls = await searchProperties({ gender: "girls" });
    expect(girls.items.length).toBeGreaterThan(0);
    expect(girls.items.every((p) => p.genderPolicy === "girls")).toBe(true);

    const navrang = await searchProperties({ locality: "navrangpura" });
    expect(navrang.items.some((p) => p.localitySlug === "navrangpura")).toBe(true);
  });

  it("hides private contact info when contactConsent is false", async () => {
    const propWithConsent = await getPropertyBySlug("navrang-scholars-pg-navrangpura");
    expect(propWithConsent?.publicContactPhone).toBeTruthy();

    const propWithoutConsent = await getPropertyBySlug("prahlad-hub-coliving-prahlad-nagar");
    expect(propWithoutConsent?.contactConsent).toBe(false);
    expect(propWithoutConsent?.publicContactPhone).toBeNull();
    expect(propWithoutConsent?.publicWhatsappNumber).toBeNull();
  });

  it("supports Gujarati, Hindi, and typo-tolerant locality search", () => {
    expect(normalizeSearchQuery("નવરંગપુરા")).toBe("navrangpura");
    expect(normalizeSearchQuery("सेटेलाइट")).toBe("satellite");
    expect(fuzzyMatch("navrngpura", "Navrangpura")).toBe(true);
    expect(fuzzyMatch("satelite", "Satellite")).toBe(true);
  });

  it("computes data quality score accurately", () => {
    const score = computeDataQualityScore({
      description: "A".repeat(80),
      addressLine: "Near Commerce Six Road, Navrangpura",
      pinCode: "380009",
      imagesCount: 2,
      amenitiesCount: 6,
      roomsCount: 2,
      foodDetails: "3 veg meals",
      updatedAt: new Date(),
    });
    expect(score).toBe(100);
  });

  it("enforces centralized RBAC permissions without escalation", () => {
    expect(hasPermission(["seeker"], "admin:moderation")).toBe(false);
    expect(hasPermission(["seeker"], "owner:manage")).toBe(false);
    expect(isOwnerRole(["owner"])).toBe(true);
    expect(isAdminRole(["owner"])).toBe(false);
    expect(hasPermission(["moderator"], "admin:moderation")).toBe(true);
    expect(hasPermission(["moderator"], "admin:roles")).toBe(false);
    expect(hasPermission(["super_admin"], "admin:roles")).toBe(true);
  });

  it("builds windowed pagination tokens without continuous overflow", () => {
    expect(buildPaginationTokens(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPaginationTokens(29, 48)).toEqual([
      1,
      "ellipsis-left",
      28,
      29,
      30,
      "ellipsis-right",
      48,
    ]);
    expect(buildPaginationTokens(1, 48)).toEqual([
      1,
      2,
      "ellipsis-right",
      48,
    ]);
    expect(buildPaginationTokens(48, 48)).toEqual([
      1,
      "ellipsis-left",
      47,
      48,
    ]);
  });

  it("enforces consent policy versioning and expiration", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    const prefs = createConsentPreferences(
      { functional: true, analytics: false, advertising: false },
      now
    );
    expect(prefs.version).toBe(CONSENT_POLICY_VERSION);
    expect(isConsentValid(prefs, now)).toBe(true);

    // Expired consent becomes invalid
    const future = new Date("2027-07-01T00:00:00Z");
    expect(isConsentValid(prefs, future)).toBe(false);

    // Outdated policy version becomes invalid
    const stale = JSON.stringify({ ...prefs, version: "2025-01-01.1" });
    expect(parseConsentJson(stale, now)).toBeNull();
  });
});
