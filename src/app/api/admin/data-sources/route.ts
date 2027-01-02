import { desc, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { hasPermission } from "@/lib/rbac";
import { ensureDataLicensingSchema } from "@/lib/data-sources/manager";
import { getConnectorStatuses } from "@/lib/connectors/registry";

const createSourceSchema = z.object({
  name: z.string().trim().min(2).max(140),
  sourceType: z
    .enum([
      "excel_import",
      "owner_submission",
      "partner_api",
      "licensed_dataset",
      "public_directory",
      "demo_seed",
    ])
    .default("licensed_dataset"),
  websiteUrl: z.string().trim().url().optional().or(z.literal("")),
  acquisitionMethod: z
    .enum(["excel_csv", "partner_api", "owner_portal", "licensed_feed", "manual"])
    .default("excel_csv"),
  sourceOwner: z.string().trim().max(140).optional(),
  license: z.string().trim().min(2).max(160),
  attribution: z.string().trim().max(300).optional(),
  authorizationStatus: z
    .enum([
      "pending_review",
      "approved",
      "restricted",
      "rejected",
      "expired",
      "revoked",
    ])
    .default("pending_review"),
  commercialUseAllowed: z.boolean().default(false),
  redistributionAllowed: z.boolean().default(false),
  imageReuseAllowed: z.boolean().default(false),
  permissionDocUrl: z.string().trim().max(300).optional(),
  permissionExpiresAt: z.string().trim().optional(),
  notes: z.string().trim().max(500).optional(),
});

const patchSourceSchema = z.object({
  id: z.string().trim().min(1),
  authorizationStatus: z
    .enum([
      "pending_review",
      "approved",
      "restricted",
      "rejected",
      "expired",
      "revoked",
    ])
    .optional(),
  commercialUseAllowed: z.boolean().optional(),
  redistributionAllowed: z.boolean().optional(),
  imageReuseAllowed: z.boolean().optional(),
  license: z.string().trim().min(2).max(160).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const db = await getDb();
    await ensureDataLicensingSchema(db);

    const [sources, propCounts, cityCounts] = await Promise.all([
      db
        .select()
        .from(schema.dataSources)
        .orderBy(desc(schema.dataSources.createdAt))
        .limit(100),
      db
        .select({
          sourceId: schema.properties.sourceId,
          status: schema.properties.status,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.properties)
        .groupBy(schema.properties.sourceId, schema.properties.status),
      db
        .select({
          cityId: schema.properties.cityId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.properties)
        .groupBy(schema.properties.cityId),
    ]);

    return NextResponse.json({
      sources,
      connectors: getConnectorStatuses(),
      analytics: {
        bySource: propCounts,
        byCity: cityCounts,
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to load data sources: ${detail}` },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const parsed = createSourceSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data source fields", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = await getDb();
    await ensureDataLicensingSchema(db);

    const id = newId("src");
    const isApproved = d.authorizationStatus === "approved";

    await db.insert(schema.dataSources).values({
      id,
      name: d.name,
      sourceType: d.sourceType,
      websiteUrl: d.websiteUrl || null,
      acquisitionMethod: d.acquisitionMethod,
      sourceOwner: d.sourceOwner || null,
      license: d.license,
      attribution: d.attribution || null,
      isAuthorized: isApproved,
      authorizationStatus: d.authorizationStatus,
      commercialUseAllowed: d.commercialUseAllowed,
      redistributionAllowed: d.redistributionAllowed,
      imageReuseAllowed: d.imageReuseAllowed,
      permissionDocUrl: d.permissionDocUrl || null,
      permissionExpiresAt: d.permissionExpiresAt
        ? new Date(d.permissionExpiresAt)
        : null,
      verifiedBy: isApproved ? user.id : null,
      verifiedAt: isApproved ? new Date() : null,
      notes: d.notes || null,
    });

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      actorRole: user.role,
      action: "admin.data_source_created",
      entityType: "data_source",
      entityId: id,
      details: JSON.stringify({
        name: d.name,
        authorizationStatus: d.authorizationStatus,
      }),
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to create data source: ${detail}` },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const parsed = patchSourceSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const d = parsed.data;
    const db = await getDb();
    await ensureDataLicensingSchema(db);

    const updates: Partial<typeof schema.dataSources.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (d.authorizationStatus !== undefined) {
      updates.authorizationStatus = d.authorizationStatus;
      updates.isAuthorized = d.authorizationStatus === "approved";
      if (d.authorizationStatus === "approved") {
        updates.verifiedBy = user.id;
        updates.verifiedAt = new Date();
      }
    }
    if (d.commercialUseAllowed !== undefined)
      updates.commercialUseAllowed = d.commercialUseAllowed;
    if (d.redistributionAllowed !== undefined)
      updates.redistributionAllowed = d.redistributionAllowed;
    if (d.imageReuseAllowed !== undefined)
      updates.imageReuseAllowed = d.imageReuseAllowed;
    if (d.license !== undefined) updates.license = d.license;
    if (d.notes !== undefined) updates.notes = d.notes;

    await db
      .update(schema.dataSources)
      .set(updates)
      .where(eq(schema.dataSources.id, d.id));

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      actorRole: user.role,
      action: "admin.data_source_updated",
      entityType: "data_source",
      entityId: d.id,
      details: JSON.stringify(updates),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to update data source: ${detail}` },
      { status: 500 }
    );
  }
}
