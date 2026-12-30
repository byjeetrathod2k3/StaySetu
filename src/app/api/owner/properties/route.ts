import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { slugify } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.ownerId, user.id))
    .orderBy(desc(schema.properties.updatedAt));

  return NextResponse.json({ items: rows });
}

const createPropertySchema = z.object({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(2000),
  propertyType: z.enum(["pg", "hostel", "coliving", "private_room", "shared_apartment"]),
  genderPolicy: z.enum(["boys", "girls", "unisex"]),
  localityId: z.string().min(1),
  addressLine: z.string().trim().min(5).max(240),
  pinCode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit PIN code required"),
  minRent: z.number().int().min(1500).max(100000),
  maxRent: z.number().int().min(1500).max(150000),
  securityDeposit: z.number().int().min(0).max(200000).default(0),
  electricityCharges: z.string().trim().max(120).optional(),
  foodIncluded: z.boolean().default(false),
  foodType: z.enum(["veg_only", "veg_nonveg", "none"]).default("veg_only"),
  mealDetails: z.string().trim().max(240).optional(),
  furnishedStatus: z.enum(["fully_furnished", "semi_furnished", "unfurnished"]).default("fully_furnished"),
  curfewTime: z.string().trim().max(60).default("No curfew"),
  visitorPolicy: z.string().trim().max(200).default("Daytime visitors allowed in common area"),
  houseRules: z.array(z.string()).default([]),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (u) =>
            u.startsWith("/uploads/") ||
            u.startsWith("/images/") ||
            u.startsWith("https://"),
          "Invalid image URL"
        )
    )
    .max(10)
    .default([]),
  amenityIds: z.array(z.string()).default([]),
  availableBeds: z.number().int().min(0).max(500).default(1),
  totalBeds: z.number().int().min(1).max(500).default(1),
  contactConsent: z.boolean().default(false),
  contactPhone: z.string().trim().max(20).optional(),
  whatsappNumber: z.string().trim().max(20).optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
  submitForReview: z.boolean().default(true),
  roomName: z.string().trim().min(2).max(80).default("Standard Sharing"),
  sharingCapacity: z.number().int().min(1).max(6).default(2),
  isAc: z.boolean().default(false),
  attachedBathroom: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const parsed = createPropertySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid property fields", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = await getDb();
    const locRows = await db
      .select()
      .from(schema.localities)
      .where(eq(schema.localities.id, parsed.data.localityId))
      .limit(1);

    if (locRows.length === 0) {
      return NextResponse.json({ error: "Invalid locality" }, { status: 400 });
    }
    const loc = locRows[0];

    // Duplicate check: same owner + similar title + locality
    const existing = await db
      .select({ id: schema.properties.id, title: schema.properties.title })
      .from(schema.properties)
      .where(
        and(
          eq(schema.properties.ownerId, user.id),
          eq(schema.properties.localityId, loc.id)
        )
      );

    if (
      existing.some(
        (e) => e.title.toLowerCase() === parsed.data.title.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: "You already have a listing with this title in this locality." },
        { status: 409 }
      );
    }

    const id = newId("prop");
    const slug = `${slugify(parsed.data.title)}-${loc.slug}-${id.slice(-4)}`;
    const status = parsed.data.submitForReview ? "pending_review" : "draft";

    await db
      .insert(schema.dataSources)
      .values({
        id: "src_owner_direct",
        name: "Direct Owner Submissions",
        sourceType: "owner_submission",
        license: "Owner Authorized",
        attribution: "Submitted directly by verified property owners.",
        isAuthorized: true,
      })
      .onConflictDoNothing();

    await db.insert(schema.properties).values({
      id,
      slug,
      ownerId: user.id,
      cityId: loc.cityId,
      localityId: loc.id,
      sourceId: "src_owner_direct",
      title: parsed.data.title,
      description: parsed.data.description,
      propertyType: parsed.data.propertyType,
      genderPolicy: parsed.data.genderPolicy,
      listingBy: "owner",
      addressLine: parsed.data.addressLine,
      pinCode: parsed.data.pinCode,
      lat: loc.lat + (Math.random() - 0.5) * 0.004,
      lng: loc.lng + (Math.random() - 0.5) * 0.004,
      minRent: parsed.data.minRent,
      maxRent: Math.max(parsed.data.minRent, parsed.data.maxRent),
      securityDeposit: parsed.data.securityDeposit,
      electricityCharges: parsed.data.electricityCharges || "Extra as per meter",
      foodIncluded: parsed.data.foodIncluded,
      foodType: parsed.data.foodType,
      mealDetails: parsed.data.mealDetails || null,
      furnishedStatus: parsed.data.furnishedStatus,
      curfewTime: parsed.data.curfewTime,
      visitorPolicy: parsed.data.visitorPolicy,
      houseRules: JSON.stringify(parsed.data.houseRules),
      images: JSON.stringify(parsed.data.images),
      contactConsent: parsed.data.contactConsent,
      contactPhone: parsed.data.contactPhone || null,
      whatsappNumber: parsed.data.whatsappNumber || parsed.data.contactPhone || null,
      contactEmail: parsed.data.contactEmail || null,
      totalBeds: parsed.data.totalBeds,
      availableBeds: parsed.data.availableBeds,
      status,
      verificationStatus: "unverified", // Owners cannot self-verify
      isDemo: false,
    });

    await db.insert(schema.roomTypes).values({
      id: newId("rt"),
      propertyId: id,
      name: parsed.data.roomName,
      sharingCapacity: parsed.data.sharingCapacity,
      isAc: parsed.data.isAc,
      attachedBathroom: parsed.data.attachedBathroom,
      monthlyRent: parsed.data.minRent,
      securityDeposit: parsed.data.securityDeposit,
      totalBeds: parsed.data.totalBeds,
      availableBeds: parsed.data.availableBeds,
    });

    for (const amId of parsed.data.amenityIds) {
      await db
        .insert(schema.propertyAmenities)
        .values({ propertyId: id, amenityId: amId })
        .onConflictDoNothing();
    }

    if (user.role === "seeker") {
      await db
        .update(schema.users)
        .set({ role: "owner", updatedAt: new Date() })
        .where(eq(schema.users.id, user.id));
    }
    await db
      .insert(schema.userRoles)
      .values({ userId: user.id, role: "owner" })
      .onConflictDoNothing();

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      action: "property_created",
      entityType: "property",
      entityId: id,
      details: JSON.stringify({ status }),
    });

    return NextResponse.json({ ok: true, id, slug, status }, { status: 201 });
  } catch (error) {
    console.error("Create property error:", error);
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to create property: ${detail}` },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, minRent, availableBeds, status, duplicateAsDraft, images } = body;
    if (!id) return NextResponse.json({ error: "Missing property id" }, { status: 400 });

    const db = await getDb();
    const existing = await db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }
    if (existing[0].ownerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (duplicateAsDraft) {
      const src = existing[0];
      const newPropId = newId("prop");
      const newSlug = `${src.slug}-copy-${newPropId.slice(-4)}`;
      await db.insert(schema.properties).values({
        ...src,
        id: newPropId,
        slug: newSlug,
        title: `${src.title} (Copy)`,
        status: "draft",
        verificationStatus: "unverified",
        isDemo: false,
        viewsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return NextResponse.json({ ok: true, id: newPropId, slug: newSlug });
    }

    const updates: Partial<typeof schema.properties.$inferInsert> = {
      updatedAt: new Date(),
      lastConfirmedAt: new Date(),
    };
    if (typeof minRent === "number" && minRent >= 1000) {
      updates.minRent = minRent;
      updates.maxRent = Math.max(minRent, existing[0].maxRent);
    }
    if (typeof availableBeds === "number" && availableBeds >= 0) {
      updates.availableBeds = availableBeds;
    }
    if (Array.isArray(images)) {
      const validImages = images
        .filter(
          (u): u is string =>
            typeof u === "string" &&
            (u.startsWith("/uploads/") ||
              u.startsWith("/images/") ||
              u.startsWith("https://"))
        )
        .slice(0, 10);
      updates.images = JSON.stringify(validImages);
    }
    // Owners can only move to draft, pending_review, or archived (never directly verified)
    if (
      typeof status === "string" &&
      ["draft", "pending_review", "archived"].includes(status)
    ) {
      updates.status = status;
    }

    await db
      .update(schema.properties)
      .set(updates)
      .where(eq(schema.properties.id, id));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
