import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { newId } from "@/lib/crypto";
import { slugify } from "@/lib/utils";

// Admin CSV Bulk Import with Source Attribution & Duplicate Prevention
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { csvText, sourceName, license, filename } = await req.json();
    if (!csvText || typeof csvText !== "string") {
      return NextResponse.json({ error: "CSV text is required" }, { status: 400 });
    }

    const db = await getDb();
    const sourceId = newId("src");
    await db.insert(schema.dataSources).values({
      id: sourceId,
      name: (sourceName || "Admin Authorized CSV Import").slice(0, 120),
      sourceType: "csv_import",
      license: (license || "Owner Authorized").slice(0, 80),
      attribution: `Imported by ${user.name}`,
      isAuthorized: true,
    });

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return NextResponse.json(
        { error: "CSV must include header row and at least 1 data row" },
        { status: 400 }
      );
    }

    const localities = await db.select().from(schema.localities);
    const locBySlug = new Map(localities.map((l) => [l.slug.toLowerCase(), l]));

    let importedRows = 0;
    let skippedRows = 0;

    // Expected columns: title,locality_slug,property_type,gender_policy,min_rent,pin_code,address_line
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      const [title, localitySlug, propertyType, genderPolicy, rentStr, pinCode, addressLine] = cols;
      const loc = locBySlug.get((localitySlug || "").toLowerCase());
      const minRent = Number(rentStr);
      if (!title || !loc || Number.isNaN(minRent) || minRent < 1500) {
        skippedRows++;
        continue;
      }

      const existing = await db
        .select({ id: schema.properties.id })
        .from(schema.properties)
        .where(eq(schema.properties.title, title))
        .limit(1);
      if (existing.length > 0) {
        skippedRows++;
        continue;
      }

      const id = newId("prop");
      await db.insert(schema.properties).values({
        id,
        slug: `${slugify(title)}-${loc.slug}-${id.slice(-4)}`,
        ownerId: user.id,
        cityId: loc.cityId,
        localityId: loc.id,
        sourceId,
        title,
        description: `Imported authorized accommodation listing in ${loc.name}, Ahmedabad.`,
        propertyType: ["pg", "hostel", "coliving", "private_room", "shared_apartment"].includes(propertyType)
          ? propertyType
          : "pg",
        genderPolicy: ["boys", "girls", "unisex"].includes(genderPolicy) ? genderPolicy : "unisex",
        listingBy: "owner",
        addressLine: addressLine || `${loc.name}, Ahmedabad`,
        pinCode: /^\d{6}$/.test(pinCode || "") ? pinCode : "380009",
        lat: loc.lat,
        lng: loc.lng,
        minRent,
        maxRent: minRent,
        securityDeposit: minRent,
        images: JSON.stringify(["/images/rooms/pg-double.svg"]),
        totalBeds: 10,
        availableBeds: 2,
        status: "pending_review",
        verificationStatus: "unverified",
        isDemo: false,
      });
      importedRows++;
    }

    const importId = newId("imp");
    await db.insert(schema.dataImports).values({
      id: importId,
      sourceId,
      uploadedBy: user.id,
      filename: filename || "import.csv",
      totalRows: lines.length - 1,
      importedRows,
      skippedRows,
      status: "completed",
    });

    return NextResponse.json({
      ok: true,
      importId,
      totalRows: lines.length - 1,
      importedRows,
      skippedRows,
    });
  } catch (error) {
    console.error("CSV import error:", error);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
