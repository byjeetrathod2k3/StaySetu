import { describe, expect, it } from "vitest";
import {
  buildSearchUrl,
  createEmptyFilterState,
  getActiveFilterChips,
  parseInitialFilters,
} from "@/lib/search-filters";

describe("search-filters helpers", () => {
  const localities = [
    { slug: "navrangpura", name: "Navrangpura" },
    { slug: "satellite", name: "Satellite" },
  ];

  it("parses initialFilters including multi-value types and amenities", () => {
    const parsed = parseInitialFilters({
      q: "university",
      locality: "navrangpura",
      type: "pg,hostel",
      gender: "boys",
      maxRent: "8000",
      amenities: "wifi,ac",
      verifiedOnly: "true",
      ownerOnly: "false",
    });

    expect(parsed.q).toBe("university");
    expect(parsed.locality).toBe("navrangpura");
    expect(parsed.types).toEqual(["pg", "hostel"]);
    expect(parsed.gender).toBe("boys");
    expect(parsed.maxRent).toBe("8000");
    expect(parsed.amenities).toEqual(["wifi", "ac"]);
    expect(parsed.verifiedOnly).toBe(true);
    expect(parsed.ownerOnly).toBe(false);
  });

  it("builds additive URLs and omits default/empty values", () => {
    const state = {
      ...createEmptyFilterState(),
      locality: "satellite",
      types: ["pg", "coliving"],
      amenities: ["wifi", "laundry"],
      verifiedOnly: true,
    };

    expect(buildSearchUrl(state)).toBe(
      "/search?locality=satellite&type=pg%2Ccoliving&amenities=wifi%2Claundry&verifiedOnly=true"
    );
    expect(buildSearchUrl(state, "/map", { page: "2" })).toBe(
      "/map?locality=satellite&type=pg%2Ccoliving&amenities=wifi%2Claundry&verifiedOnly=true&page=2"
    );
    expect(buildSearchUrl(createEmptyFilterState())).toBe("/search");
  });

  it("creates removable chips that only remove the targeted filter", () => {
    const state = {
      ...createEmptyFilterState(),
      locality: "navrangpura",
      types: ["pg", "hostel"],
      amenities: ["wifi", "ac"],
      gender: "girls",
      maxRent: "10000",
      verifiedOnly: true,
    };

    const chips = getActiveFilterChips(state, localities);
    expect(chips.map((c) => c.label)).toEqual([
      "Locality: Navrangpura",
      "PG",
      "Hostel",
      "Girls",
      "Max ₹10,000",
      "Wi-Fi",
      "AC",
      "Verified Only",
    ]);

    const acChip = chips.find((c) => c.id === "amenity-ac");
    expect(acChip).toBeDefined();
    const afterRemovingAc = { ...state, ...acChip!.removePatch };
    expect(afterRemovingAc.amenities).toEqual(["wifi"]);
    expect(afterRemovingAc.types).toEqual(["pg", "hostel"]);
    expect(afterRemovingAc.locality).toBe("navrangpura");

    const pgChip = chips.find((c) => c.id === "type-pg");
    expect(pgChip).toBeDefined();
    const afterRemovingPg = { ...state, ...pgChip!.removePatch };
    expect(afterRemovingPg.types).toEqual(["hostel"]);
    expect(afterRemovingPg.amenities).toEqual(["wifi", "ac"]);
  });
});
