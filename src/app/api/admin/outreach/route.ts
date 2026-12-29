import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ensureOwnerClaimTokensTable } from "@/lib/owner-claim-db";
import { getCurrentUser } from "@/lib/auth";
import { isAdminRole } from "@/lib/rbac";
import { generateToken, hashToken, newId } from "@/lib/crypto";
import {
  buildOwnerOutreachMessage,
  buildWhatsAppAppUrl,
  buildWhatsAppUrl,
  buildWhatsAppWebUrl,
  maskPhone,
  normalizeIndianPhone,
} from "@/lib/phone";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const createOutreachSchema = z.object({
  propertyId: z.string().trim().min(1),
  markSent: z.boolean().optional(),
});

const patchOutreachSchema = z.object({
  tokenId: z.string().trim().min(1),
  action: z.enum(["mark_sent", "revoke"]),
});

function getAppOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return req.nextUrl.origin;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await getDb();
  await ensureOwnerClaimTokensTable(db);
  const tokens = await db
    .select({
      id: schema.ownerClaimTokens.id,
      propertyId: schema.ownerClaimTokens.propertyId,
      phoneNormalized: schema.ownerClaimTokens.phoneNormalized,
      status: schema.ownerClaimTokens.status,
      sentAt: schema.ownerClaimTokens.sentAt,
      claimedAt: schema.ownerClaimTokens.claimedAt,
      expiresAt: schema.ownerClaimTokens.expiresAt,
      createdAt: schema.ownerClaimTokens.createdAt,
    })
    .from(schema.ownerClaimTokens)
    .orderBy(desc(schema.ownerClaimTokens.createdAt))
    .limit(500);

  return NextResponse.json({ items: tokens });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const parsed = createOutreachSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const db = await getDb();
    await ensureOwnerClaimTokensTable(db);
    const propRows = await db
      .select({
        id: schema.properties.id,
        title: schema.properties.title,
        localityId: schema.properties.localityId,
        contactPhone: schema.properties.contactPhone,
        whatsappNumber: schema.properties.whatsappNumber,
      })
      .from(schema.properties)
      .where(eq(schema.properties.id, parsed.data.propertyId))
      .limit(1);

    if (propRows.length === 0) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const prop = propRows[0];
    const rawPhone = prop.whatsappNumber || prop.contactPhone;
    const phoneNormalized = normalizeIndianPhone(rawPhone);
    if (!phoneNormalized) {
      return NextResponse.json(
        { error: "This PG does not have a valid 10-digit owner phone number." },
        { status: 400 }
      );
    }

    const locRows = await db
      .select({ name: schema.localities.name })
      .from(schema.localities)
      .where(eq(schema.localities.id, prop.localityId))
      .limit(1);

    // Revoke any previous un-claimed tokens for this property so only the latest link is active
    await db
      .update(schema.ownerClaimTokens)
      .set({ status: "revoked" })
      .where(
        and(
          eq(schema.ownerClaimTokens.propertyId, prop.id),
          eq(schema.ownerClaimTokens.status, "pending")
        )
      );

    const rawToken = generateToken(24);
    const tokenHash = hashToken(rawToken);
    const tokenId = newId("clm");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + TOKEN_TTL_MS);
    const status = parsed.data.markSent ? "sent" : "pending";

    await db.insert(schema.ownerClaimTokens).values({
      id: tokenId,
      propertyId: prop.id,
      tokenHash,
      phoneNormalized,
      createdBy: user.id,
      status,
      sentAt: parsed.data.markSent ? now : null,
      expiresAt,
    });

    const origin = getAppOrigin(req);
    const claimUrl = `${origin}/claim/${rawToken}`;
    const message = buildOwnerOutreachMessage({
      pgTitle: prop.title,
      localityName: locRows[0]?.name ?? null,
      claimUrl,
    });
    const whatsappUrl = buildWhatsAppUrl({
      phone: phoneNormalized,
      message,
    });
    const whatsappWebUrl = buildWhatsAppWebUrl({
      phone: phoneNormalized,
      message,
    });
    const whatsappAppUrl = buildWhatsAppAppUrl({
      phone: phoneNormalized,
      message,
    });

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      actorRole: user.role,
      action: "owner_outreach_link_created",
      entityType: "property",
      entityId: prop.id,
      details: JSON.stringify({ tokenId, status }),
    });

    return NextResponse.json(
      {
        ok: true,
        tokenId,
        status,
        claimUrl,
        whatsappUrl,
        whatsappWebUrl,
        whatsappAppUrl,
        message,
        maskedPhone: maskPhone(phoneNormalized),
        expiresAt: expiresAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin outreach error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to generate outreach link: ${detail}` },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const parsed = patchOutreachSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const db = await getDb();
    await ensureOwnerClaimTokensTable(db);
    if (parsed.data.action === "mark_sent") {
      await db
        .update(schema.ownerClaimTokens)
        .set({ status: "sent", sentAt: new Date() })
        .where(eq(schema.ownerClaimTokens.id, parsed.data.tokenId));
    } else {
      await db
        .update(schema.ownerClaimTokens)
        .set({ status: "revoked" })
        .where(eq(schema.ownerClaimTokens.id, parsed.data.tokenId));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin outreach PATCH error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
