import { eq, desc, and } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "./supabase";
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

// Short 60s TTL cache for reference tables in serverless runtime
const REF_CACHE_TTL_MS = 60_000;
const refCache = new Map<string, { expiresAt: number; data: unknown }>();

async function cachedRef<T>(key: string, loader: () => Promise<T>): Promise<T> {
  if (process.env.NODE_ENV === "test") {
    return loader();
  }
  const hit = refCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.data as T;
  }
  const data = await loader();
  refCache.set(key, { expiresAt: Date.now() + REF_CACHE_TTL_MS, data });
  return data;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

type PropRow = typeof schema.properties.$inferSelect;
type LocRow = typeof schema.localities.$inferSelect;
type RtRow = typeof schema.roomTypes.$inferSelect;
type PaRow = typeof schema.propertyAmenities.$inferSelect;
type AmRow = typeof schema.amenities.$inferSelect;
type LmRow = typeof schema.landmarks.$inferSelect;
type ArtRow = typeof schema.articles.$inferSelect;
type AdRow = typeof schema.adPlacements.$inferSelect;
type SettingRow = typeof schema.platformSettings.$inferSelect;

function mapSupabaseProperty(r: Record<string, unknown>): PropRow {
  return {
    id: String(r.id),
    slug: String(r.slug),
    ownerId: String(r.owner_id),
    cityId: String(r.city_id),
    localityId: String(r.locality_id),
    sourceId: (r.source_id as string | null) ?? null,
    title: String(r.title),
    description: String(r.description ?? ""),
    propertyType: String(r.property_type),
    genderPolicy: String(r.gender_policy),
    listingBy: String(r.listing_by ?? "owner"),
    addressLine: String(r.address_line ?? ""),
    pinCode: String(r.pin_code ?? ""),
    lat: Number(r.lat ?? 23.0225),
    lng: Number(r.lng ?? 72.5714),
    minRent: Number(r.min_rent ?? 0),
    maxRent: Number(r.max_rent ?? 0),
    securityDeposit: Number(r.security_deposit ?? 0),
    electricityCharges: (r.electricity_charges as string | null) ?? null,
    foodIncluded: Boolean(r.food_included),
    foodType: (r.food_type as string | null) ?? null,
    mealDetails: (r.meal_details as string | null) ?? null,
    furnishedStatus: String(r.furnished_status ?? "fully_furnished"),
    curfewTime: (r.curfew_time as string | null) ?? null,
    visitorPolicy: (r.visitor_policy as string | null) ?? null,
    houseRules: String(r.house_rules ?? "[]"),
    images: String(r.images ?? "[]"),
    contactConsent: Boolean(r.contact_consent),
    contactPhone: (r.contact_phone as string | null) ?? null,
    contactEmail: (r.contact_email as string | null) ?? null,
    whatsappNumber: (r.whatsapp_number as string | null) ?? null,
    externalId: (r.external_id as string | null) ?? null,
    leadSource: (r.lead_source as string | null) ?? null,
    stateName: (r.state_name as string | null) ?? null,
    importBatchId: (r.import_batch_id as string | null) ?? null,
    customMetadataJson: (r.custom_metadata_json as string | null) ?? "{}",
    quarantineReason: (r.quarantine_reason as string | null) ?? null,
    availableFrom: r.available_from ? new Date(String(r.available_from)) : null,
    totalBeds: Number(r.total_beds ?? 0),
    availableBeds: Number(r.available_beds ?? 0),
    status: String(r.status ?? "draft"),
    verificationStatus: String(r.verification_status ?? "unverified"),
    isDemo: Boolean(r.is_demo),
    viewsCount: Number(r.views_count ?? 0),
    lastConfirmedAt: r.last_confirmed_at ? new Date(String(r.last_confirmed_at)) : null,
    createdAt: r.created_at ? new Date(String(r.created_at)) : new Date(),
    updatedAt: r.updated_at ? new Date(String(r.updated_at)) : new Date(),
  };
}

function mapSupabaseLocality(r: Record<string, unknown>): LocRow {
  return {
    id: String(r.id),
    cityId: String(r.city_id),
    slug: String(r.slug),
    name: String(r.name),
    pinCodes: String(r.pin_codes ?? "[]"),
    aliases: String(r.aliases ?? "[]"),
    lat: Number(r.lat ?? 23.0225),
    lng: Number(r.lng ?? 72.5714),
    description: String(r.description ?? ""),
    avgRentMin: Number(r.avg_rent_min ?? 6000),
    avgRentMax: Number(r.avg_rent_max ?? 12000),
    isPopular: Boolean(r.is_popular),
  };
}

function mapSupabaseLandmark(r: Record<string, unknown>): LmRow {
  return {
    id: String(r.id),
    cityId: String(r.city_id),
    localityId: (r.locality_id as string | null) ?? null,
    slug: String(r.slug),
    name: String(r.name),
    category: String(r.category),
    lat: Number(r.lat ?? 23.0225),
    lng: Number(r.lng ?? 72.5714),
    description: (r.description as string | null) ?? null,
  };
}

function mapSupabaseAmenity(r: Record<string, unknown>): AmRow {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    icon: String(r.icon),
    category: String(r.category ?? "general"),
  };
}

function mapSupabaseRoomType(r: Record<string, unknown>): RtRow {
  return {
    id: String(r.id),
    propertyId: String(r.property_id),
    name: String(r.name),
    sharingCapacity: Number(r.sharing_capacity ?? 1),
    isAc: Boolean(r.is_ac),
    attachedBathroom: Boolean(r.attached_bathroom),
    monthlyRent: Number(r.monthly_rent ?? 0),
    securityDeposit: Number(r.security_deposit ?? 0),
    totalBeds: Number(r.total_beds ?? 1),
    availableBeds: Number(r.available_beds ?? 1),
  };
}

function mapSupabasePropertyAmenity(r: Record<string, unknown>): PaRow {
  return {
    propertyId: String(r.property_id),
    amenityId: String(r.amenity_id),
  };
}

function mapSupabaseArticle(r: Record<string, unknown>): ArtRow {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    excerpt: String(r.excerpt ?? ""),
    content: String(r.content ?? ""),
    category: String(r.category ?? "guide"),
    citySlug: String(r.city_slug ?? "ahmedabad"),
    readingTimeMins: Number(r.reading_time_mins ?? 5),
    isPublished: Boolean(r.is_published),
    publishedAt: r.published_at ? new Date(String(r.published_at)) : new Date(),
    status: String(r.status ?? (r.is_published ? "published" : "draft")),
    seoTitle: (r.seo_title as string | null) ?? null,
    metaDescription: (r.meta_description as string | null) ?? null,
    canonicalUrl: (r.canonical_url as string | null) ?? null,
    focusKeyword: (r.focus_keyword as string | null) ?? null,
    secondaryKeywords: String(r.secondary_keywords ?? "[]"),
    tags: String(r.tags ?? "[]"),
    clusterId: (r.cluster_id as string | null) ?? null,
    authorId: (r.author_id as string | null) ?? null,
    categoryId: (r.category_id as string | null) ?? null,
    featuredImageUrl: (r.featured_image_url as string | null) ?? null,
    featuredImageAlt: (r.featured_image_alt as string | null) ?? null,
    schemaType: String(r.schema_type ?? "Article"),
    faqJson: String(r.faq_json ?? "[]"),
    internalLinksJson: String(r.internal_links_json ?? "[]"),
    seoScore: Number(r.seo_score ?? 0),
    readabilityScore: Number(r.readability_score ?? 0),
    originalityScore: Number(r.originality_score ?? 100),
    wordCount: Number(r.word_count ?? 0),
    generationSource: String(r.generation_source ?? "manual"),
    scheduledAt: r.scheduled_at ? new Date(String(r.scheduled_at)) : null,
    updatedAt: r.updated_at ? new Date(String(r.updated_at)) : new Date(),
  };
}

function mapSupabaseAdPlacement(r: Record<string, unknown>): AdRow {
  return {
    id: String(r.id),
    slotKey: String(r.slot_key),
    label: String(r.label),
    locationDescription: String(r.location_description ?? ""),
    adUnitId: (r.ad_unit_id as string | null) ?? null,
    minHeightPx: Number(r.min_height_px ?? 90),
    isEnabled: Boolean(r.is_enabled),
    updatedAt: r.updated_at ? new Date(String(r.updated_at)) : new Date(),
  };
}

async function loadPublishedProperties(): Promise<PropRow[]> {
  return cachedRef("published_properties", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb
        .from("properties")
        .select("*")
        .eq("status", "published")
        .order("updated_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return (data || []).map((r) => mapSupabaseProperty(r as Record<string, unknown>));
    }
    const db = await getDb();
    return db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.status, "published"))
      .orderBy(desc(schema.properties.updatedAt));
  });
}

async function loadRoomTypesAndAmenities(): Promise<{ rtRows: RtRow[]; paRows: PaRow[] }> {
  return cachedRef("rt_and_pa", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const [rtRes, paRes] = await Promise.all([
        sb.from("room_types").select("*").limit(2000),
        sb.from("property_amenities").select("*").limit(5000),
      ]);
      if (rtRes.error) throw rtRes.error;
      if (paRes.error) throw paRes.error;
      return {
        rtRows: (rtRes.data || []).map((r) => mapSupabaseRoomType(r as Record<string, unknown>)),
        paRows: (paRes.data || []).map((r) => mapSupabasePropertyAmenity(r as Record<string, unknown>)),
      };
    }
    const db = await getDb();
    const [rtRows, paRows] = await Promise.all([
      db.select().from(schema.roomTypes),
      db.select().from(schema.propertyAmenities),
    ]);
    return { rtRows, paRows };
  });
}

export async function searchProperties(filters: SearchFilters = {}): Promise<{
  items: PropertyCardDTO[];
  total: number;
  page: number;
  totalPages: number;
  anchorLandmark?: { name: string; slug: string; lat: number; lng: number } | null;
}> {
  const [propRows, locRows, rtPa, amRows, lmRows] = await Promise.all([
    loadPublishedProperties(),
    getAllLocalities(),
    loadRoomTypesAndAmenities(),
    getAllAmenities(),
    getAllLandmarks(),
  ]);
  const { rtRows, paRows } = rtPa;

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
    const parsedImages = safeJsonParse<string[]>(p.images, []);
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
      images: parsedImages,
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
        imagesCount: parsedImages.length,
        amenitiesCount: (amByProp.get(p.id) || []).length,
        roomsCount: (rtByProp.get(p.id) || []).length,
        foodDetails: p.mealDetails,
        updatedAt: p.updatedAt,
      }),
      distanceKm,
      updatedAt: p.updatedAt.toISOString(),
    };
  });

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
    items.sort((a, b) => {
      const pa = a.images.length > 0 ? 1 : 0;
      const pb = b.images.length > 0 ? 1 : 0;
      if (pb !== pa) return pb - pa;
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
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: propData, error } = await sb
      .from("properties")
      .select("*")
      .eq("slug", slug)
      .limit(1);
    if (error) throw error;
    if (!propData || propData.length === 0) return null;
    const p = mapSupabaseProperty(propData[0] as Record<string, unknown>);

    const [locRes, rtRes, paRes, amRows, ownerRes, ownerProfRes, lmRows, srcRes] =
      await Promise.all([
        sb.from("localities").select("*").eq("id", p.localityId).limit(1),
        sb.from("room_types").select("*").eq("property_id", p.id),
        sb.from("property_amenities").select("*").eq("property_id", p.id),
        getAllAmenities(),
        sb.from("users").select("id, name").eq("id", p.ownerId).limit(1),
        sb.from("owner_profiles").select("*").eq("user_id", p.ownerId).limit(1),
        getAllLandmarks(),
        p.sourceId
          ? sb.from("data_sources").select("*").eq("id", p.sourceId).limit(1)
          : Promise.resolve({ data: [] }),
      ]);

    const amMap = new Map(amRows.map((a) => [a.id, a]));
    const amenities = (paRes.data || [])
      .map((pa) => amMap.get(String((pa as Record<string, unknown>).amenity_id)))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    const nearbyLandmarks = lmRows
      .map((lm) => ({
        ...lm,
        distanceKm: haversineKm(p.lat, p.lng, lm.lat, lm.lng),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 5);

    const allowDirectContact = Boolean(p.contactConsent);
    const loc = locRes.data?.[0]
      ? mapSupabaseLocality(locRes.data[0] as Record<string, unknown>)
      : null;
    const owner = ownerRes.data?.[0] as { id?: string; name?: string } | undefined;
    const ownerProf = ownerProfRes.data?.[0] as Record<string, unknown> | undefined;
    const src = srcRes.data?.[0] as Record<string, unknown> | undefined;

    return {
      ...p,
      images: safeJsonParse<string[]>(p.images, []),
      houseRules: safeJsonParse<string[]>(p.houseRules, []),
      locality: loc,
      roomTypes: (rtRes.data || []).map((r) => mapSupabaseRoomType(r as Record<string, unknown>)),
      amenities,
      nearbyLandmarks,
      owner: {
        id: owner?.id || p.ownerId,
        name: owner?.name || "Property Owner",
        businessName: (ownerProf?.business_name as string | null) || null,
        ownerType: (ownerProf?.owner_type as string | null) || p.listingBy,
      },
      sourceName: (src?.name as string | null) || "Direct Owner Submission",
      publicContactPhone: allowDirectContact ? p.contactPhone : null,
      publicWhatsappNumber: allowDirectContact ? p.whatsappNumber : null,
    };
  }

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

  const allowDirectContact = Boolean(p.contactConsent);

  return {
    ...p,
    images: safeJsonParse<string[]>(p.images, []),
    houseRules: safeJsonParse<string[]>(p.houseRules, []),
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

export async function getAllLocalities(): Promise<LocRow[]> {
  return cachedRef("localities", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.from("localities").select("*");
      if (error) throw error;
      return (data || []).map((r) => mapSupabaseLocality(r as Record<string, unknown>));
    }
    const db = await getDb();
    return db.select().from(schema.localities);
  });
}

export async function getAllLandmarks(): Promise<LmRow[]> {
  return cachedRef("landmarks", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.from("landmarks").select("*");
      if (error) throw error;
      return (data || []).map((r) => mapSupabaseLandmark(r as Record<string, unknown>));
    }
    const db = await getDb();
    return db.select().from(schema.landmarks);
  });
}

export async function getAllAmenities(): Promise<AmRow[]> {
  return cachedRef("amenities", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.from("amenities").select("*");
      if (error) throw error;
      return (data || []).map((r) => mapSupabaseAmenity(r as Record<string, unknown>));
    }
    const db = await getDb();
    return db.select().from(schema.amenities);
  });
}

export async function getPublishedArticles(): Promise<ArtRow[]> {
  return cachedRef("published_articles", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb
        .from("articles")
        .select("*")
        .eq("is_published", true)
        .order("published_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((r) => mapSupabaseArticle(r as Record<string, unknown>));
    }
    const db = await getDb();
    try {
      return await db
        .select()
        .from(schema.articles)
        .where(eq(schema.articles.isPublished, true))
        .orderBy(desc(schema.articles.publishedAt));
    } catch {
      const { ensureSeoSchema } = await import("./seo/bootstrap");
      await ensureSeoSchema(db);
      return db
        .select()
        .from(schema.articles)
        .where(eq(schema.articles.isPublished, true))
        .orderBy(desc(schema.articles.publishedAt));
    }
  });
}

export async function getArticleBySlug(slug: string): Promise<ArtRow | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("articles")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .limit(1);
    if (error) throw error;
    return data?.[0] ? mapSupabaseArticle(data[0] as Record<string, unknown>) : null;
  }
  const db = await getDb();
  try {
    const rows = await db
      .select()
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, slug), eq(schema.articles.isPublished, true)))
      .limit(1);
    return rows[0] || null;
  } catch {
    const { ensureSeoSchema } = await import("./seo/bootstrap");
    await ensureSeoSchema(db);
    const rows = await db
      .select()
      .from(schema.articles)
      .where(and(eq(schema.articles.slug, slug), eq(schema.articles.isPublished, true)))
      .limit(1);
    return rows[0] || null;
  }
}

export async function getRoommateProfiles() {
  const sb = getSupabaseAdmin();
  if (sb) {
    const [profRes, usersRes] = await Promise.all([
      sb
        .from("roommate_profiles")
        .select("*")
        .eq("status", "published")
        .eq("is_visible", true)
        .order("updated_at", { ascending: false }),
      sb.from("users").select("id, name, occupation"),
    ]);
    if (profRes.error) throw profRes.error;
    if (usersRes.error) throw usersRes.error;
    const userMap = new Map(
      (usersRes.data || []).map((u) => [String(u.id), u as { id: string; name: string; occupation: string | null }])
    );
    return (profRes.data || []).map((r) => {
      const rec = r as Record<string, unknown>;
      const userId = String(rec.user_id);
      return {
        id: String(rec.id),
        userId,
        cityId: String(rec.city_id),
        listingMode: String(rec.listing_mode),
        headline: String(rec.headline),
        bio: String(rec.bio),
        occupationType: String(rec.occupation_type),
        gender: String(rec.gender),
        preferredLocalities: safeJsonParse<string[]>(String(rec.preferred_localities ?? "[]"), []),
        budgetMin: Number(rec.budget_min ?? 0),
        budgetMax: Number(rec.budget_max ?? 0),
        moveInDate: rec.move_in_date ? new Date(String(rec.move_in_date)) : null,
        preferredAccommodation: String(rec.preferred_accommodation ?? "shared_apartment"),
        foodPreference: String(rec.food_preference ?? "veg"),
        smokingPreference: String(rec.smoking_preference ?? "non_smoker"),
        sleepSchedule: String(rec.sleep_schedule ?? "flexible"),
        cleanlinessLevel: Number(rec.cleanliness_level ?? 4),
        wfhFrequency: String(rec.wfh_frequency ?? "sometimes"),
        expenseSharing: String(rec.expense_sharing ?? "split_equally"),
        openToTeamUp: Boolean(rec.open_to_team_up),
        isVisible: Boolean(rec.is_visible),
        isDemo: Boolean(rec.is_demo),
        status: String(rec.status ?? "published"),
        createdAt: rec.created_at ? new Date(String(rec.created_at)) : new Date(),
        updatedAt: rec.updated_at ? new Date(String(rec.updated_at)) : new Date(),
        userName: userMap.get(userId)?.name || "Member",
        userOccupation: userMap.get(userId)?.occupation || String(rec.occupation_type),
      };
    });
  }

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
    preferredLocalities: safeJsonParse<string[]>(p.preferredLocalities, []),
    userName: userMap.get(p.userId)?.name || "Member",
    userOccupation: userMap.get(p.userId)?.occupation || p.occupationType,
  }));
}

export async function getAdConfig(): Promise<{
  globalEnabled: boolean;
  publisherId: string;
  placements: AdRow[];
}> {
  return cachedRef("ad_config", async () => {
    const sb = getSupabaseAdmin();
    if (sb) {
      const [settingsRes, placementsRes] = await Promise.all([
        sb.from("platform_settings").select("*"),
        sb.from("ad_placements").select("*"),
      ]);
      if (settingsRes.error) throw settingsRes.error;
      if (placementsRes.error) throw placementsRes.error;
      const settingMap = new Map(
        (settingsRes.data || []).map((s) => [String(s.key), String(s.value ?? "")])
      );
      return {
        globalEnabled: settingMap.get("ads_global_enabled") === "true",
        publisherId: settingMap.get("adsense_publisher_id") || "",
        placements: (placementsRes.data || []).map((r) =>
          mapSupabaseAdPlacement(r as Record<string, unknown>)
        ),
      };
    }

    const db = await getDb();
    const [settings, placements] = await Promise.all([
      db.select().from(schema.platformSettings),
      db.select().from(schema.adPlacements),
    ]);
    const settingMap = new Map((settings as SettingRow[]).map((s) => [s.key, s.value]));
    return {
      globalEnabled: settingMap.get("ads_global_enabled") === "true",
      publisherId: settingMap.get("adsense_publisher_id") || "",
      placements,
    };
  });
}
