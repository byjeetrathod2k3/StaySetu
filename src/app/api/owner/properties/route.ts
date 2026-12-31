import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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

const updatePropertySchema = z.object({
  id: z.string().trim().min(1),
  duplicateAsDraft: z.boolean().optional(),
  title: z.string().trim().min(5).max(140).optional(),
  description: z.string().trim().min(20).max(2000).optional(),
  propertyType: z
    .enum(["pg", "hostel", "coliving", "private_room", "shared_apartment"])
    .optional(),
  genderPolicy: z.enum(["boys", "girls", "unisex"]).optional(),
  localityId: z.string().trim().min(1).optional(),
  addressLine: z.string().trim().min(5).max(240).optional(),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Valid 6-digit PIN code required")
    .optional(),
  minRent: z.number().int().min(1000).max(100000).optional(),
  maxRent: z.number().int().min(1000).max(150000).optional(),
  securityDeposit: z.number().int().min(0).max(200000).optional(),
  electricityCharges: z.string().trim().max(120).optional(),
  foodIncluded: z.boolean().optional(),
  foodType: z.enum(["veg_only", "veg_nonveg", "none"]).optional(),
  furnishedStatus: z
    .enum(["fully_furnished", "semi_furnished", "unfurnished"])
    .optional(),
  curfewTime: z.string().trim().max(60).optional(),
  totalBeds: z.number().int().min(1).max(500).optional(),
  availableBeds: z.number().int().min(0).max(500).optional(),
  contactConsent: z.boolean().optional(),
  contactPhone: z.string().trim().max(20).optional().nullable(),
  whatsappNumber: z.string().trim().max(20).optional().nullable(),
  contactEmail: z.string().trim().email().optional().or(z.literal("")).nullable(),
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
    .optional(),
  status: z.enum(["draft", "pending_review", "archived"]).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  try {
    const parsed = updatePropertySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid property update fields", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = await getDb();
    const existing = await db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.id, d.id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }
    if (existing[0].ownerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (d.duplicateAsDraft) {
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

    if (d.title !== undefined) updates.title = d.title;
    if (d.description !== undefined) updates.description = d.description;
    if (d.propertyType !== undefined) updates.propertyType = d.propertyType;
    if (d.genderPolicy !== undefined) updates.genderPolicy = d.genderPolicy;
    if (d.addressLine !== undefined) updates.addressLine = d.addressLine;
    if (d.pinCode !== undefined) updates.pinCode = d.pinCode;
    if (d.securityDeposit !== undefined) updates.securityDeposit = d.securityDeposit;
    if (d.electricityCharges !== undefined)
      updates.electricityCharges = d.electricityCharges || "Extra as per meter";
    if (d.foodIncluded !== undefined) updates.foodIncluded = d.foodIncluded;
    if (d.foodType !== undefined) updates.foodType = d.foodType;
    if (d.furnishedStatus !== undefined) updates.furnishedStatus = d.furnishedStatus;
    if (d.curfewTime !== undefined) updates.curfewTime = d.curfewTime || "No curfew";
    if (d.totalBeds !== undefined) updates.totalBeds = d.totalBeds;
    if (d.availableBeds !== undefined) updates.availableBeds = d.availableBeds;
    if (d.contactConsent !== undefined) updates.contactConsent = d.contactConsent;
    if (d.contactPhone !== undefined) updates.contactPhone = d.contactPhone || null;
    if (d.whatsappNumber !== undefined)
      updates.whatsappNumber = d.whatsappNumber || null;
    if (d.contactEmail !== undefined) updates.contactEmail = d.contactEmail || null;
    if (d.status !== undefined) updates.status = d.status;

    if (d.localityId !== undefined && d.localityId !== existing[0].localityId) {
      const [loc] = await db
        .select()
        .from(schema.localities)
        .where(eq(schema.localities.id, d.localityId))
        .limit(1);
      if (!loc) {
        return NextResponse.json({ error: "Invalid locality" }, { status: 400 });
      }
      updates.localityId = loc.id;
      updates.cityId = loc.cityId;
    }

    if (d.minRent !== undefined || d.maxRent !== undefined) {
      const nextMin = d.minRent ?? existing[0].minRent;
      const nextMax = Math.max(nextMin, d.maxRent ?? existing[0].maxRent);
      updates.minRent = nextMin;
      updates.maxRent = nextMax;
    }

    if (d.images !== undefined) {
      updates.images = JSON.stringify(d.images);
    }

    await db
      .update(schema.properties)
      .set(updates)
      .where(eq(schema.properties.id, d.id));

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      action: "property_updated",
      entityType: "property",
      entityId: d.id,
      details: JSON.stringify({ fields: Object.keys(updates) }),
    });

    try {
      revalidatePath("/");
      revalidatePath("/search");
      revalidatePath("/ahmedabad");
      revalidatePath("/sitemap.xml");
      revalidatePath("/sitemaps/properties.xml");
      revalidatePath(`/property/${existing[0].slug}`);
    } catch {
      // ignore outside Next.js request context
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update property error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Update failed: ${detail}` }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  try {
    let id = req.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = typeof body?.id === "string" ? body.id.trim() : "";
    }
    if (!id) {
      return NextResponse.json({ error: "Missing property id" }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db
      .select({
        id: schema.properties.id,
        ownerId: schema.properties.ownerId,
        title: schema.properties.title,
        slug: schema.properties.slug,
      })
      .from(schema.properties)
      .where(eq(schema.properties.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }
    if (existing[0].ownerId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await db.delete(schema.properties).where(eq(schema.properties.id, id));

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      action: "property_deleted",
      entityType: "property",
      entityId: id,
      details: JSON.stringify({ title: existing[0].title }),
    });

    try {
      revalidatePath("/");
      revalidatePath("/search");
      revalidatePath("/ahmedabad");
      revalidatePath("/sitemap.xml");
      revalidatePath("/sitemaps/properties.xml");
      revalidatePath(`/property/${existing[0].slug}`);
    } catch {
      // ignore outside Next.js request context
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete property error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Delete failed: ${detail}` }, { status: 500 });
  }
}
