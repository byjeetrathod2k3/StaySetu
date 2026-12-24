import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { getDb } from "./index";
import * as schema from "./schema";
import {
  dataImports,
  dataSources,
  localities,
  properties,
} from "./schema";
import { newId } from "../lib/crypto";

interface LeadRecord {
  title: string;
  slug: string;
  categoryRaw: string;
  propertyType: "pg" | "hostel" | "coliving" | "private_room" | "shared_apartment";
  genderPolicy: "boys" | "girls" | "unisex";
  addressLine: string;
  pinCode: string;
  localitySlug: string;
  phone: string | null;
  placeId: string | null;
  cid: string | null;
}

const EXTRA_LOCALITIES = [
  {
    id: "loc_ellisbridge",
    slug: "ellisbridge",
    name: "Ellisbridge",
    pinCodes: JSON.stringify(["380006"]),
    lat: 23.0205,
    lng: 72.567,
    description:
      "Central educational & heritage hub near Gujarat College, Pritam Nagar, Law Garden, and Riverfront.",
    avgRentMin: 5500,
    avgRentMax: 12000,
    isPopular: true,
  },
  {
    id: "loc_memnagar",
    slug: "memnagar",
    name: "Memnagar",
    pinCodes: JSON.stringify(["380052"]),
    lat: 23.0471,
    lng: 72.5364,
    description:
      "Student & coaching hub around Gurukul Road and Drive-In Road with easy BRTS and metro access.",
    avgRentMin: 5500,
    avgRentMax: 11500,
    isPopular: true,
  },
  {
    id: "loc_usmanpura",
    slug: "usmanpura",
    name: "Usmanpura",
    pinCodes: JSON.stringify(["380013", "380014"]),
    lat: 23.0498,
    lng: 72.5701,
    description:
      "Well-connected residential neighbourhood between Ashram Road and Vadaj with metro connectivity.",
    avgRentMin: 5500,
    avgRentMax: 11000,
    isPopular: false,
  },
  {
    id: "loc_ghatlodiya",
    slug: "ghatlodiya",
    name: "Ghatlodiya",
    pinCodes: JSON.stringify(["380061"]),
    lat: 23.063,
    lng: 72.5372,
    description:
      "Affordable residential locality in northwest Ahmedabad near Chanakyapuri and SG Highway.",
    avgRentMin: 5000,
    avgRentMax: 9500,
    isPopular: false,
  },
  {
    id: "loc_shahibag",
    slug: "shahibag",
    name: "Shahibag",
    pinCodes: JSON.stringify(["380004", "380016"]),
    lat: 23.0585,
    lng: 72.5937,
    description:
      "Green cantonment and hospital corridor near Civil Hospital Asarwa and Sabarmati Riverfront.",
    avgRentMin: 5000,
    avgRentMax: 10000,
    isPopular: false,
  },
  {
    id: "loc_old_city",
    slug: "old-city",
    name: "Old City (Kalupur / Bhadra)",
    pinCodes: JSON.stringify(["380001", "380002"]),
    lat: 23.0273,
    lng: 72.5936,
    description:
      "Historic city centre around Kalupur Railway Station, Lal Darwaja, and Relief Road.",
    avgRentMin: 4500,
    avgRentMax: 9000,
    isPopular: false,
  },
  {
    id: "loc_sarkhej",
    slug: "sarkhej",
    name: "Sarkhej",
    pinCodes: JSON.stringify(["380055", "382210"]),
    lat: 22.9875,
    lng: 72.4981,
    description:
      "Southern SG Highway gateway with access to Makarba, Sanand GIDC, and ring road.",
    avgRentMin: 5000,
    avgRentMax: 10500,
    isPopular: false,
  },
];

function normTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9\u0A80-\u0AFF]+/g, " ")
    .trim();
}

export async function importLeads(dbArg?: PostgresJsDatabase<typeof schema>) {
  const jsonPath = path.join(process.cwd(), "src/db/imported-ahmedabad-leads.json");
  if (!fs.existsSync(jsonPath)) {
    return { totalLeadsInFile: 0, importedRows: 0, skippedDuplicatesInDb: 0 };
  }
  const leads: LeadRecord[] = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  const db = dbArg ?? (await getDb());

  // 1. Ensure all extra localities exist
  const existingLocs = await db.select().from(localities);
  const locBySlug = new Map(existingLocs.map((l) => [l.slug, l]));

  for (const loc of EXTRA_LOCALITIES) {
    if (!locBySlug.has(loc.slug)) {
      const row = {
        ...loc,
        cityId: "city_ahmedabad",
        aliases: JSON.stringify([loc.name.toLowerCase(), loc.slug]),
      };
      await db.insert(localities).values(row).onConflictDoNothing();
      locBySlug.set(loc.slug, row);
    }
  }

  // 2. Ensure data source exists
  const sourceId = "src_ahmedabad_leads_2026";
  const existingSrc = await db
    .select()
    .from(dataSources)
    .where(eq(dataSources.id, sourceId));
  if (existingSrc.length === 0) {
    await db
      .insert(dataSources)
      .values({
        id: sourceId,
        name: "Ahmedabad Accommodation Directory Import (2026)",
        sourceType: "csv_import",
        license: "Directory Lead Import — Owner Verification Pending",
        attribution: "Deduplicated Ahmedabad PG & Hostel Leads (leads-2f75460e & leads-baf076e5)",
        isAuthorized: true,
      })
      .onConflictDoNothing();
  }

  // 3. Load existing properties to prevent duplicates & slug collisions
  const existingProps = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      title: properties.title,
      pinCode: properties.pinCode,
      contactPhone: properties.contactPhone,
    })
    .from(properties);

  const existingTitlePin = new Set(
    existingProps.map((p) => `${normTitle(p.title)}|${p.pinCode}`)
  );
  const existingTitlePhone = new Set(
    existingProps
      .filter((p) => Boolean(p.contactPhone))
      .map((p) => `${normTitle(p.title)}|${p.contactPhone}`)
  );
  const existingSlugs = new Set(existingProps.map((p) => p.slug));

  const toInsert: (typeof properties.$inferInsert)[] = [];
  let skippedCount = 0;

  for (const item of leads) {
    const tpKey = `${normTitle(item.title)}|${item.pinCode}`;
    const phoneKey = item.phone ? `${normTitle(item.title)}|${item.phone}` : null;
    if (
      existingTitlePin.has(tpKey) ||
      (phoneKey && existingTitlePhone.has(phoneKey))
    ) {
      skippedCount++;
      continue;
    }

    let slug = item.slug;
    let suffix = 2;
    while (existingSlugs.has(slug)) {
      slug = `${item.slug}-${suffix}`;
      suffix++;
    }
    existingSlugs.add(slug);
    existingTitlePin.add(tpKey);
    if (phoneKey) existingTitlePhone.add(phoneKey);

    const loc = locBySlug.get(item.localitySlug) ?? locBySlug.get("navrangpura")!;

    const genderLabel =
      item.genderPolicy === "boys"
        ? "Boys"
        : item.genderPolicy === "girls"
          ? "Girls"
          : "Co-ed / Unisex";
    const typeLabel =
      item.propertyType === "coliving"
        ? "Co-living"
        : item.propertyType === "hostel"
          ? "Hostel"
          : item.propertyType === "private_room"
            ? "Private Room / Guest House"
            : item.propertyType === "shared_apartment"
              ? "Shared Apartment"
              : "PG Accommodation";

    const description = `${item.title} is a ${genderLabel.toLowerCase()} ${typeLabel.toLowerCase()} located in ${loc.name}, Ahmedabad (${item.pinCode}). Address: ${item.addressLine}. This is a directory listing awaiting direct owner verification for detailed room pricing and live bed availability.`;

    toInsert.push({
      id: newId("prop"),
      slug,
      ownerId: "usr_admin",
      cityId: "city_ahmedabad",
      localityId: loc.id,
      sourceId,
      title: item.title,
      description,
      propertyType: item.propertyType,
      genderPolicy: item.genderPolicy,
      listingBy: "owner",
      addressLine: item.addressLine || `${loc.name}, Ahmedabad`,
      pinCode: item.pinCode || "380009",
      lat: loc.lat,
      lng: loc.lng,
      minRent: 0,
      maxRent: 0,
      securityDeposit: 0,
      electricityCharges: "Confirm with owner",
      foodIncluded: false,
      foodType: "veg_only",
      mealDetails: null,
      furnishedStatus: "semi_furnished",
      curfewTime: "Confirm with owner",
      visitorPolicy: "Confirm with owner",
      houseRules: JSON.stringify([
        "Confirm monthly rent, deposit, and house rules directly with the owner.",
      ]),
      images: JSON.stringify([]),
      contactConsent: false,
      contactPhone: item.phone,
      whatsappNumber: item.phone,
      totalBeds: 0,
      availableBeds: 0,
      status: "published",
      verificationStatus: "unverified",
      isDemo: false,
    });
  }

  // Batch insert in chunks of 50 for fast production seeding
  const CHUNK_SIZE = 50;
  for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
    const chunk = toInsert.slice(i, i + CHUNK_SIZE);
    await db.insert(properties).values(chunk).onConflictDoNothing();
  }

  const importedCount = toInsert.length;

  // 4. Record import summary in data_imports only when new rows were added
  if (importedCount > 0) {
    await db.insert(dataImports).values({
      id: newId("imp"),
      sourceId,
      uploadedBy: "usr_admin",
      filename: "leads-2f75460e.xlsx + leads-baf076e5.xlsx (deduplicated)",
      totalRows: leads.length,
      importedRows: importedCount,
      skippedRows: skippedCount,
      status: "completed",
    });
  }

  return {
    totalLeadsInFile: leads.length,
    importedRows: importedCount,
    skippedDuplicatesInDb: skippedCount,
  };
}

const isCliEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  (process.argv[1]?.endsWith("import-leads.ts") ||
    process.argv[1]?.endsWith("import-leads.js"));

if (isCliEntry) {
  importLeads()
    .then((summary) => {
      console.log(JSON.stringify(summary));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
