export interface SearchFilterState {
  q: string;
  locality: string;
  types: string[];
  gender: string;
  minRent: string;
  maxRent: string;
  food: string;
  sharing: string;
  furnished: string;
  amenities: string[];
  verifiedOnly: boolean;
  ownerOnly: boolean;
  landmark: string;
  lat: string;
  lng: string;
  radiusKm: string;
  sort: string;
}

export interface ActiveFilterChip {
  id: string;
  label: string;
  removePatch: Partial<SearchFilterState>;
}

export const PROPERTY_TYPE_OPTIONS = [
  { value: "pg", label: "PG" },
  { value: "hostel", label: "Hostel" },
  { value: "coliving", label: "Co-Living" },
  { value: "private_room", label: "Private Room" },
  { value: "shared_apartment", label: "Shared Apt" },
] as const;

export const AMENITY_OPTIONS = [
  { slug: "wifi", label: "Wi-Fi" },
  { slug: "ac", label: "AC" },
  { slug: "attached-bath", label: "Attached Bath" },
  { slug: "laundry", label: "Laundry" },
  { slug: "parking", label: "Parking" },
  { slug: "kitchen", label: "Kitchen" },
  { slug: "cctv", label: "CCTV" },
  { slug: "power-backup", label: "Power Backup" },
] as const;

export const BUDGET_OPTIONS = [
  { value: "5000", label: "Up to ₹5,000" },
  { value: "6000", label: "Up to ₹6,000" },
  { value: "8000", label: "Up to ₹8,000" },
  { value: "10000", label: "Up to ₹10,000" },
  { value: "12000", label: "Up to ₹12,000" },
  { value: "15000", label: "Up to ₹15,000" },
  { value: "20000", label: "Up to ₹20,000" },
] as const;

const TYPE_LABEL_MAP: Record<string, string> = {
  pg: "PG",
  hostel: "Hostel",
  coliving: "Co-Living",
  private_room: "Private Room",
  shared_apartment: "Shared Apartment",
};

const GENDER_LABEL_MAP: Record<string, string> = {
  boys: "Boys",
  girls: "Girls",
  unisex: "Unisex",
};

const FOOD_LABEL_MAP: Record<string, string> = {
  included: "Meals Included",
  veg_only: "Pure Veg Only",
};

const SHARING_LABEL_MAP: Record<string, string> = {
  "1": "Single / Private",
  "2": "Double Sharing",
  "3": "Triple Sharing",
};

const FURNISHED_LABEL_MAP: Record<string, string> = {
  furnished: "Furnished",
  semi_furnished: "Semi-Furnished",
  unfurnished: "Unfurnished",
};

const AMENITY_LABEL_MAP: Record<string, string> = Object.fromEntries(
  AMENITY_OPTIONS.map((a) => [a.slug, a.label])
);

function splitCsv(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== "all");
}

export function createEmptyFilterState(sort = "relevant"): SearchFilterState {
  return {
    q: "",
    locality: "",
    types: [],
    gender: "all",
    minRent: "",
    maxRent: "",
    food: "",
    sharing: "",
    furnished: "",
    amenities: [],
    verifiedOnly: false,
    ownerOnly: false,
    landmark: "",
    lat: "",
    lng: "",
    radiusKm: "",
    sort,
  };
}

export function parseInitialFilters(
  initialFilters: Record<string, string | undefined>
): SearchFilterState {
  return {
    q: initialFilters.q || "",
    locality: initialFilters.locality || "",
    types: splitCsv(initialFilters.type),
    gender: initialFilters.gender || "all",
    minRent: initialFilters.minRent || "",
    maxRent: initialFilters.maxRent || "",
    food: initialFilters.food || "",
    sharing: initialFilters.sharing || "",
    furnished: initialFilters.furnished || "",
    amenities: splitCsv(initialFilters.amenities),
    verifiedOnly: initialFilters.verifiedOnly === "true",
    ownerOnly: initialFilters.ownerOnly === "true",
    landmark: initialFilters.landmark || "",
    lat: initialFilters.lat || "",
    lng: initialFilters.lng || "",
    radiusKm: initialFilters.radiusKm || "",
    sort: initialFilters.sort || "relevant",
  };
}

export function buildSearchUrl(
  state: SearchFilterState,
  basePath = "/search",
  overrides: Partial<SearchFilterState> & { page?: string } = {}
): string {
  const merged: SearchFilterState = {
    ...state,
    ...overrides,
  };

  const params = new URLSearchParams();
  const entries: Record<string, string | undefined> = {
    q: merged.q.trim() || undefined,
    locality: merged.locality || undefined,
    type: merged.types.length > 0 ? merged.types.join(",") : undefined,
    gender: merged.gender && merged.gender !== "all" ? merged.gender : undefined,
    minRent: merged.minRent || undefined,
    maxRent: merged.maxRent || undefined,
    food: merged.food || undefined,
    sharing: merged.sharing || undefined,
    furnished: merged.furnished || undefined,
    amenities: merged.amenities.length > 0 ? merged.amenities.join(",") : undefined,
    verifiedOnly: merged.verifiedOnly ? "true" : undefined,
    ownerOnly: merged.ownerOnly ? "true" : undefined,
    landmark: merged.landmark || undefined,
    lat: merged.lat || undefined,
    lng: merged.lng || undefined,
    radiusKm: merged.radiusKm || undefined,
    sort: merged.sort && merged.sort !== "relevant" ? merged.sort : undefined,
    page: overrides.page,
  };

  for (const [k, v] of Object.entries(entries)) {
    if (v) params.set(k, v);
  }

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function getActiveFilterChips(
  state: SearchFilterState,
  localities: { slug: string; name: string }[]
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (state.q.trim()) {
    chips.push({
      id: "q",
      label: `Search: "${state.q.trim()}"`,
      removePatch: { q: "" },
    });
  }

  if (state.locality) {
    const locName =
      localities.find((l) => l.slug === state.locality)?.name || state.locality;
    chips.push({
      id: "locality",
      label: `Locality: ${locName}`,
      removePatch: { locality: "" },
    });
  }

  if (state.landmark) {
    chips.push({
      id: "landmark",
      label: `Near: ${state.landmark.replace(/-/g, " ")}`,
      removePatch: { landmark: "" },
    });
  }

  if (state.lat && state.lng) {
    chips.push({
      id: "near-me",
      label: "Near My Location",
      removePatch: { lat: "", lng: "", radiusKm: "" },
    });
  }

  for (const typeSlug of state.types) {
    chips.push({
      id: `type-${typeSlug}`,
      label: TYPE_LABEL_MAP[typeSlug] || typeSlug,
      removePatch: {
        types: state.types.filter((t) => t !== typeSlug),
      },
    });
  }

  if (state.gender && state.gender !== "all") {
    chips.push({
      id: "gender",
      label: GENDER_LABEL_MAP[state.gender] || state.gender,
      removePatch: { gender: "all" },
    });
  }

  if (state.minRent) {
    chips.push({
      id: "minRent",
      label: `Min ₹${Number(state.minRent).toLocaleString("en-IN")}`,
      removePatch: { minRent: "" },
    });
  }

  if (state.maxRent) {
    chips.push({
      id: "maxRent",
      label: `Max ₹${Number(state.maxRent).toLocaleString("en-IN")}`,
      removePatch: { maxRent: "" },
    });
  }

  if (state.food) {
    chips.push({
      id: "food",
      label: FOOD_LABEL_MAP[state.food] || state.food,
      removePatch: { food: "" },
    });
  }

  if (state.sharing) {
    chips.push({
      id: "sharing",
      label: SHARING_LABEL_MAP[state.sharing] || `${state.sharing} Sharing`,
      removePatch: { sharing: "" },
    });
  }

  if (state.furnished) {
    chips.push({
      id: "furnished",
      label: FURNISHED_LABEL_MAP[state.furnished] || state.furnished,
      removePatch: { furnished: "" },
    });
  }

  for (const slug of state.amenities) {
    chips.push({
      id: `amenity-${slug}`,
      label: AMENITY_LABEL_MAP[slug] || slug,
      removePatch: {
        amenities: state.amenities.filter((a) => a !== slug),
      },
    });
  }

  if (state.verifiedOnly) {
    chips.push({
      id: "verifiedOnly",
      label: "Verified Only",
      removePatch: { verifiedOnly: false },
    });
  }

  if (state.ownerOnly) {
    chips.push({
      id: "ownerOnly",
      label: "Direct Owner",
      removePatch: { ownerOnly: false },
    });
  }

  return chips;
}
