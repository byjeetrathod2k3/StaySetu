import { eq, desc, and } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { haversineKm } from "./utils";
import { fuzzyMatch, normalizeSearchQuery } from "./search-intelligence";

export interface PropertyCardDTO {
  id: string;
  slug: string;
  title: string;
  propertyType: string;
  genderPolicy: string;
  listingBy: string;
  localitySlug: string;
  localityName: string;
  addressLine: string;
  pinCode: string;
  lat: number;
  lng: number;
  minRent: number;
  maxRent: number;
  securityDeposit: number;
  foodIncluded: boolean;
  foodType: string | null;
  furnishedStatus: string;
  curfewTime: string | null;
  availableBeds: number;
  totalBeds: number;
  images: string[];
  amenities: { slug: string; name: string; icon: string }[];
  roomTypes: {
    id: string;
    name: string;
    sharingCapacity: number;
    isAc: boolean;
    attachedBathroom: boolean;
    monthlyRent: number;
    availableBeds: number;
  }[];
  verificationStatus: string;
  isDemo: boolean;
  contactConsent: boolean;
  dataQualityScore: number;
  distanceKm?: number;
  updatedAt: string;
}

export function computeDataQualityScore(p: {
  description: string;
  addressLine: string;
  pinCode: string;
  imagesCount: number;
  amenitiesCount: number;
  roomsCount: number;
  foodDetails: string | null;
  updatedAt: Date;
}): number {
  let score = 20; // base
  if (p.description.length >= 60) score += 15;
  if (p.addressLine.length >= 10 && /^\d{6}$/.test(p.pinCode)) score += 15;
  if (p.imagesCount >= 2) score += 15;
  else if (p.imagesCount >= 1) score += 8;
  if (p.amenitiesCount >= 4) score += 15;
  if (p.roomsCount >= 1) score += 10;
  if (p.foodDetails) score += 5;
  const ageDays = (Date.now() - p.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays <= 30) score += 5;
  return Math.min(100, score);
}

export interface SearchFilters {
  q?: string;
  locality?: string;
  landmark?: string;
  type?: string;
  gender?: string;
  minRent?: number;
  maxRent?: number;
  maxDeposit?: number;
  food?: string;
  furnished?: string;
  amenities?: string;
  sharing?: number;
  verifiedOnly?: boolean;
  ownerOnly?: boolean;
  availableOnly?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export async function searchProperties(filters: SearchFilters = {}): Promise<{
  items: PropertyCardDTO[];
  total: number;
  page: number;
  totalPages: number;
  anchorLandmark?: { name: string; slug: string; lat: number; lng: number } | null;
}> {
  const db = await getDb();

  const [propRows, locRows, rtRows, paRows, amRows, lmRows] = await Promise.all([
    db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.status, "published"))
      .orderBy(desc(schema.properties.updatedAt)),
    db.select().from(schema.localities),
    db.select().from(schema.roomTypes),
    db.select().from(schema.propertyAmenities),
    db.select().from(schema.amenities),
    db.select().from(schema.landmarks),
  ]);

  const locMap = new Map(locRows.map((l) => [l.id, l]));
  const amMap = new Map(amRows.map((a) => [a.id, a]));
  const rtByProp = new Map<string, typeof rtRows>();
  for (const rt of rtRows) {
    const arr = rtByProp.get(rt.propertyId) || [];
    arr.push(rt);
    rtByProp.set(rt.propertyId, arr);
  }
  const amByProp = new Map<string, { slug: string; name: string; icon: string }[]>();
  for (const pa of paRows) {
    const am = amMap.get(pa.amenityId);
    if (!am) continue;
    const arr = amByProp.get(pa.propertyId) || [];
    arr.push({ slug: am.slug, name: am.name, icon: am.icon });
    amByProp.set(pa.propertyId, arr);
  }

  let anchorLat = filters.lat;
  let anchorLng = filters.lng;
  let anchorLandmark: { name: string; slug: string; lat: number; lng: number } | null = null;
  if (filters.landmark) {
    const lm = lmRows.find((l) => l.slug === filters.landmark);
    if (lm) {
      anchorLat = lm.lat;
      anchorLng = lm.lng;
      anchorLandmark = { name: lm.name, slug: lm.slug, lat: lm.lat, lng: lm.lng };
    }
  }

  let items: PropertyCardDTO[] = propRows.map((p) => {
    const loc = locMap.get(p.localityId);
    const distanceKm =
      anchorLat != null && anchorLng != null
        ? haversineKm(anchorLat, anchorLng, p.lat, p.lng)
        : undefined;
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      propertyType: p.propertyType,
      genderPolicy: p.genderPolicy,
      listingBy: p.listingBy,
      localitySlug: loc?.slug || "",
      localityName: loc?.name || "Ahmedabad",
      addressLine: p.addressLine,
      pinCode: p.pinCode,
      lat: p.lat,
      lng: p.lng,
      minRent: p.minRent,
      maxRent: p.maxRent,
      securityDeposit: p.securityDeposit,
      foodIncluded: p.foodIncluded,
      foodType: p.foodType,
      furnishedStatus: p.furnishedStatus,
      curfewTime: p.curfewTime,
      availableBeds: p.availableBeds,
      totalBeds: p.totalBeds,
      images: JSON.parse(p.images || "[]"),
      amenities: amByProp.get(p.id) || [],
      roomTypes: (rtByProp.get(p.id) || []).map((r) => ({
        id: r.id,
        name: r.name,
        sharingCapacity: r.sharingCapacity,
        isAc: r.isAc,
        attachedBathroom: r.attachedBathroom,
        monthlyRent: r.monthlyRent,
        availableBeds: r.availableBeds,
      })),
      verificationStatus: p.verificationStatus,
      isDemo: p.isDemo,
      contactConsent: p.contactConsent,
      dataQualityScore: computeDataQualityScore({
        description: p.description,
        addressLine: p.addressLine,
        pinCode: p.pinCode,
        imagesCount: (JSON.parse(p.images || "[]") as string[]).length,
        amenitiesCount: (amByProp.get(p.id) || []).length,
        roomsCount: (rtByProp.get(p.id) || []).length,
        foodDetails: p.mealDetails,
        updatedAt: p.updatedAt,
      }),
      distanceKm,
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  // Apply filters (with typo-tolerant & multilingual search)
  if (filters.q?.trim()) {
    const q = normalizeSearchQuery(filters.q);
    items = items.filter(
      (p) =>
        fuzzyMatch(q, p.title) ||
        fuzzyMatch(q, p.localityName) ||
        fuzzyMatch(q, p.addressLine) ||
        p.pinCode.includes(q) ||
        p.propertyType.includes(q)
    );
  }

  if (filters.radiusKm != null && anchorLat != null && anchorLng != null) {
    items = items.filter((p) => (p.distanceKm ?? 999) <= filters.radiusKm!);
  }

  if (filters.locality?.trim()) {
    const locs = filters.locality.split(",").map((s) => s.trim().toLowerCase());
    items = items.filter((p) => locs.includes(p.localitySlug.toLowerCase()));
  }

  if (filters.type && filters.type !== "all") {
    const types = filters.type.split(",").map((s) => s.trim());
    items = items.filter((p) => types.includes(p.propertyType));
  }

  if (filters.gender && filters.gender !== "all") {
    items = items.filter((p) => p.genderPolicy === filters.gender);
  }

  if (filters.minRent != null && !Number.isNaN(filters.minRent)) {
    items = items.filter((p) => p.maxRent >= filters.minRent!);
  }

  if (filters.maxRent != null && !Number.isNaN(filters.maxRent)) {
    items = items.filter((p) => p.minRent > 0 && p.minRent <= filters.maxRent!);
  }

  if (filters.maxDeposit != null && !Number.isNaN(filters.maxDeposit)) {
    items = items.filter((p) => p.securityDeposit <= filters.maxDeposit!);
  }

  if (filters.food === "included") {
    items = items.filter((p) => p.foodIncluded);
  } else if (filters.food === "veg_only") {
    items = items.filter((p) => p.foodType === "veg_only");
  }

  if (filters.furnished && filters.furnished !== "all") {
    items = items.filter((p) => p.furnishedStatus === filters.furnished);
  }

  if (filters.amenities?.trim()) {
    const required = filters.amenities.split(",").map((s) => s.trim());
    items = items.filter((p) =>
      required.every((slug) => p.amenities.some((a) => a.slug === slug))
    );
  }

  if (filters.sharing != null && !Number.isNaN(filters.sharing)) {
    items = items.filter((p) =>
      p.roomTypes.some((r) => r.sharingCapacity === filters.sharing)
    );
  }

  if (filters.verifiedOnly) {
    items = items.filter((p) => p.verificationStatus === "verified");
  }

  if (filters.ownerOnly) {
    items = items.filter((p) => p.listingBy === "owner");
  }

  if (filters.availableOnly) {
    items = items.filter((p) => p.availableBeds > 0);
  }

  // Sort
  const sort = filters.sort || (anchorLandmark ? "distance" : "relevant");
  if (sort === "rent_asc") {
    items.sort((a, b) => {
      if (a.minRent <= 0 && b.minRent <= 0) return 0;
      if (a.minRent <= 0) return 1;
      if (b.minRent <= 0) return -1;
      return a.minRent - b.minRent;
    });
  } else if (sort === "rent_desc") {
    items.sort((a, b) => b.minRent - a.minRent);
  } else if (sort === "beds_desc") {
    items.sort((a, b) => b.availableBeds - a.availableBeds);
  } else if (sort === "distance" && anchorLat != null) {
    items.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  } else if (sort === "newest") {
    items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } else {
    // relevant: verified first, then available beds, then newest
    items.sort((a, b) => {
      const va = a.verificationStatus === "verified" ? 1 : 0;
      const vb = b.verificationStatus === "verified" ? 1 : 0;
      if (vb !== va) return vb - va;
      return b.availableBeds - a.availableBeds;
    });
  }

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(48, Math.max(1, filters.limit || 12));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paged = items.slice((page - 1) * limit, page * limit);

  return { items: paged, total, page, totalPages, anchorLandmark };
}

export async function getPropertyBySlug(slug: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.slug, slug))
    .limit(1);

  if (rows.length === 0) return null;
  const p = rows[0];

  const [locRows, rtRows, paRows, amRows, ownerRows, ownerProfileRows, lmRows, srcRows] =
    await Promise.all([
      db.select().from(schema.localities).where(eq(schema.localities.id, p.localityId)).limit(1),
      db.select().from(schema.roomTypes).where(eq(schema.roomTypes.propertyId, p.id)),
      db.select().from(schema.propertyAmenities).where(eq(schema.propertyAmenities.propertyId, p.id)),
      db.select().from(schema.amenities),
      db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(eq(schema.users.id, p.ownerId)).limit(1),
      db.select().from(schema.ownerProfiles).where(eq(schema.ownerProfiles.userId, p.ownerId)).limit(1),
      db.select().from(schema.landmarks),
      p.sourceId
        ? db.select().from(schema.dataSources).where(eq(schema.dataSources.id, p.sourceId)).limit(1)
        : Promise.resolve([]),
    ]);

  const amMap = new Map(amRows.map((a) => [a.id, a]));
  const amenities = paRows
    .map((pa) => amMap.get(pa.amenityId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const nearbyLandmarks = lmRows
    .map((lm) => ({
      ...lm,
      distanceKm: haversineKm(p.lat, p.lng, lm.lat, lm.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 5);

  // Only expose contactPhone / whatsappNumber when contactConsent is explicitly true
  const allowDirectContact = Boolean(p.contactConsent);

  return {
    ...p,
    images: JSON.parse(p.images || "[]") as string[],
    houseRules: JSON.parse(p.houseRules || "[]") as string[],
    locality: locRows[0] || null,
    roomTypes: rtRows,
    amenities,
    nearbyLandmarks,
    owner: {
      id: ownerRows[0]?.id || p.ownerId,
      name: ownerRows[0]?.name || "Property Owner",
      businessName: ownerProfileRows[0]?.businessName || null,
      ownerType: ownerProfileRows[0]?.ownerType || p.listingBy,
    },
    sourceName: srcRows[0]?.name || "Direct Owner Submission",
    publicContactPhone: allowDirectContact ? p.contactPhone : null,
    publicWhatsappNumber: allowDirectContact ? p.whatsappNumber : null,
  };
}

export async function getAllLocalities() {
  const db = await getDb();
  return db.select().from(schema.localities);
}

export async function getAllLandmarks() {
  const db = await getDb();
  return db.select().from(schema.landmarks);
}

export async function getAllAmenities() {
  const db = await getDb();
  return db.select().from(schema.amenities);
}

export async function getPublishedArticles() {
  const db = await getDb();
  return db
    .select()
    .from(schema.articles)
    .where(eq(schema.articles.isPublished, true))
    .orderBy(desc(schema.articles.publishedAt));
}

export async function getArticleBySlug(slug: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.articles)
    .where(and(eq(schema.articles.slug, slug), eq(schema.articles.isPublished, true)))
    .limit(1);
  return rows[0] || null;
}

export async function getRoommateProfiles() {
  const db = await getDb();
  const [profiles, usersList] = await Promise.all([
    db
      .select()
      .from(schema.roommateProfiles)
      .where(
        and(
          eq(schema.roommateProfiles.status, "published"),
          eq(schema.roommateProfiles.isVisible, true)
        )
      )
      .orderBy(desc(schema.roommateProfiles.updatedAt)),
    db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        occupation: schema.users.occupation,
      })
      .from(schema.users),
  ]);

  const userMap = new Map(usersList.map((u) => [u.id, u]));
  return profiles.map((p) => ({
    ...p,
    preferredLocalities: JSON.parse(p.preferredLocalities || "[]") as string[],
    userName: userMap.get(p.userId)?.name || "Member",
    userOccupation: userMap.get(p.userId)?.occupation || p.occupationType,
  }));
}

export async function getAdConfig() {
  const db = await getDb();
  const [settings, placements] = await Promise.all([
    db.select().from(schema.platformSettings),
    db.select().from(schema.adPlacements),
  ]);
  const settingMap = new Map(settings.map((s) => [s.key, s.value]));
  return {
    globalEnabled: settingMap.get("ads_global_enabled") === "true",
    publisherId: settingMap.get("adsense_publisher_id") || "",
    placements,
  };
}
