import { NextRequest, NextResponse } from "next/server";
import { eq, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ensureOwnerClaimTokensTable } from "@/lib/owner-claim-db";
import {
  checkRateLimit,
  createSession,
  getClientIp,
} from "@/lib/auth";
import {
  generateToken,
  hashPassword,
  hashToken,
  newId,
} from "@/lib/crypto";
import { maskPhone, normalizeIndianPhone } from "@/lib/phone";

const MAX_ATTEMPTS = 5;

const verifySchema = z.object({
  token: z.string().trim().min(16).max(128),
  phone: z.string().trim().min(10).max(20),
  ownerName: z.string().trim().min(2).max(80).optional(),
  next: z.string().trim().max(200).optional(),
});

function parseImageCount(raw: string | null | undefined): number {
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() || "";
  if (token.length < 16 || token.length > 128) {
    return NextResponse.json(
      { valid: false, reason: "Invalid or malformed link." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await ensureOwnerClaimTokensTable(db);
  const tokenHash = hashToken(token);
  const rows = await db
    .select()
    .from(schema.ownerClaimTokens)
    .where(eq(schema.ownerClaimTokens.tokenHash, tokenHash))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json(
      { valid: false, reason: "This invite link is invalid." },
      { status: 404 }
    );
  }

  const tok = rows[0];
  if (tok.status === "revoked" || tok.attempts >= MAX_ATTEMPTS) {
    return NextResponse.json(
      {
        valid: false,
        reason: "This invite link is no longer active. Please request a new link from StaySetu.",
      },
      { status: 410 }
    );
  }
  if (new Date(tok.expiresAt).getTime() < Date.now()) {
    return NextResponse.json(
      {
        valid: false,
        reason: "This invite link has expired. Please request a fresh link from StaySetu.",
      },
      { status: 410 }
    );
  }

  const propRows = await db
    .select({
      id: schema.properties.id,
      title: schema.properties.title,
      slug: schema.properties.slug,
      addressLine: schema.properties.addressLine,
      images: schema.properties.images,
    })
    .from(schema.properties)
    .where(eq(schema.properties.id, tok.propertyId))
    .limit(1);

  if (propRows.length === 0) {
    return NextResponse.json(
      { valid: false, reason: "PG listing not found." },
      { status: 404 }
    );
  }

  const prop = propRows[0];
  return NextResponse.json({
    valid: true,
    property: {
      id: prop.id,
      title: prop.title,
      slug: prop.slug,
      addressLine: prop.addressLine,
      imagesCount: parseImageCount(prop.images),
    },
    maskedPhone: maskPhone(tok.phoneNormalized),
    expiresAt: tok.expiresAt,
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`claim:ip:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const parsed = verifySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const inputPhone = normalizeIndianPhone(parsed.data.phone);
    if (!inputPhone) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await ensureOwnerClaimTokensTable(db);
    const tokenHash = hashToken(parsed.data.token);
    const rows = await db
      .select()
      .from(schema.ownerClaimTokens)
      .where(eq(schema.ownerClaimTokens.tokenHash, tokenHash))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid invite link." },
        { status: 404 }
      );
    }

    const tok = rows[0];
    if (tok.status === "revoked" || tok.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "This link has been locked due to too many failed attempts." },
        { status: 410 }
      );
    }
    if (new Date(tok.expiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This invite link has expired." },
        { status: 410 }
      );
    }

    if (inputPhone !== tok.phoneNormalized) {
      const nextAttempts = tok.attempts + 1;
      await db
        .update(schema.ownerClaimTokens)
        .set({
          attempts: nextAttempts,
          ...(nextAttempts >= MAX_ATTEMPTS ? { status: "revoked" } : {}),
        })
        .where(eq(schema.ownerClaimTokens.id, tok.id));

      return NextResponse.json(
        {
          error:
            nextAttempts >= MAX_ATTEMPTS
              ? "Too many incorrect attempts. This link is now locked."
              : "Mobile number does not match the number registered for this PG.",
        },
        { status: 401 }
      );
    }

    // Phone matched! Find or create the owner user for this phone number.
    const allUsers = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        phone: schema.users.phone,
        role: schema.users.role,
        isActive: schema.users.isActive,
      })
      .from(schema.users)
      .where(
        or(
          eq(schema.users.phone, inputPhone),
          eq(schema.users.email, `owner.${inputPhone}@phone.staysetu.local`)
        )
      )
      .limit(5);

    let ownerUser = allUsers.find((u) => u.isActive);
    const now = new Date();

    if (!ownerUser) {
      const newUserId = newId("usr");
      const displayName = parsed.data.ownerName?.trim() || "PG Owner";
      await db.insert(schema.users).values({
        id: newUserId,
        email: `owner.${inputPhone}@phone.staysetu.local`,
        passwordHash: hashPassword(generateToken(24)),
        name: displayName,
        phone: inputPhone,
        role: "owner",
        isActive: true,
        dpdpConsentAt: now,
      });
      ownerUser = {
        id: newUserId,
        email: `owner.${inputPhone}@phone.staysetu.local`,
        name: displayName,
        phone: inputPhone,
        role: "owner",
        isActive: true,
      };
    } else if (ownerUser.role === "seeker") {
      await db
        .update(schema.users)
        .set({ role: "owner", updatedAt: now })
        .where(eq(schema.users.id, ownerUser.id));
    }

    await db
      .insert(schema.userRoles)
      .values({ userId: ownerUser.id, role: "owner" })
      .onConflictDoNothing();

    const existingProfile = await db
      .select({ id: schema.ownerProfiles.id })
      .from(schema.ownerProfiles)
      .where(eq(schema.ownerProfiles.userId, ownerUser.id))
      .limit(1);

    if (existingProfile.length === 0) {
      await db.insert(schema.ownerProfiles).values({
        id: newId("own"),
        userId: ownerUser.id,
        ownerType: "individual",
        contactPhone: inputPhone,
        whatsappNumber: inputPhone,
        contactConsent: true,
      });
    }

    // Link the target property (and any other imported properties sharing this exact phone)
    const adminUsers = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(inArray(schema.users.role, ["admin", "super_admin"]));
    const adminIds = new Set(adminUsers.map((a) => a.id));

    const candidateProps = await db
      .select({
        id: schema.properties.id,
        ownerId: schema.properties.ownerId,
        contactPhone: schema.properties.contactPhone,
        whatsappNumber: schema.properties.whatsappNumber,
      })
      .from(schema.properties);

    const propertyIdsToClaim = candidateProps
      .filter((p) => {
        if (p.id === tok.propertyId) return true;
        if (!adminIds.has(p.ownerId)) return false;
        const pPhone = normalizeIndianPhone(p.whatsappNumber || p.contactPhone);
        return pPhone === inputPhone;
      })
      .map((p) => p.id);

    if (propertyIdsToClaim.length > 0) {
      await db
        .update(schema.properties)
        .set({
          ownerId: ownerUser.id,
          contactConsent: true,
          updatedAt: now,
        })
        .where(inArray(schema.properties.id, propertyIdsToClaim));

      // Transfer any existing inquiries on claimed properties so the owner sees all leads immediately
      await db
        .update(schema.inquiries)
        .set({ recipientId: ownerUser.id })
        .where(inArray(schema.inquiries.propertyId, propertyIdsToClaim));
    }

    await db
      .update(schema.ownerClaimTokens)
      .set({
        status: "claimed",
        claimedAt: now,
        claimedByUserId: ownerUser.id,
      })
      .where(eq(schema.ownerClaimTokens.id, tok.id));

    await createSession(ownerUser.id, "owner");

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: ownerUser.id,
      actorRole: "owner",
      action: "owner_pg_claimed_via_phone",
      entityType: "property",
      entityId: tok.propertyId,
      details: JSON.stringify({
        claimedCount: propertyIdsToClaim.length,
        tokenId: tok.id,
      }),
    });

    const rawNext = parsed.data.next?.trim() || "";
    const safeNext =
      rawNext.startsWith("/owner") && !rawNext.startsWith("//")
        ? rawNext
        : `/owner?claimed=${encodeURIComponent(tok.propertyId)}&tab=photos`;

    return NextResponse.json({
      ok: true,
      claimedCount: propertyIdsToClaim.length,
      redirectTo: safeNext,
    });
  } catch (err) {
    console.error("Claim verify error:", err);
    return NextResponse.json(
      { error: "Unable to verify phone number right now." },
      { status: 500 }
    );
  }
}
