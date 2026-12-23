import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hashPassword, newId, validatePasswordStrength } from "@/lib/crypto";
import { checkRateLimit, createSession, getClientIp } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(["seeker", "owner"]).default("seeker"),
  phone: z.string().trim().max(20).optional(),
  occupation: z.string().trim().max(80).optional(),
  dpdpConsent: z.literal(true, {
    error: "Consent to Privacy Policy is required",
  }),
  marketingConsent: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid registration input", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const pwCheck = validatePasswordStrength(parsed.data.password);
    if (!pwCheck.valid) {
      return NextResponse.json(
        { error: pwCheck.message },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, parsed.data.email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = newId("usr");
    await db.insert(schema.users).values({
      id: userId,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
      occupation: parsed.data.occupation || null,
      dpdpConsentAt: new Date(),
      marketingConsent: parsed.data.marketingConsent,
      isActive: true,
    });

    if (parsed.data.role === "owner") {
      await db.insert(schema.ownerProfiles).values({
        id: newId("op"),
        userId,
        ownerType: "individual",
        citySlug: "ahmedabad",
        contactPhone: parsed.data.phone || null,
        contactConsent: false,
        verificationStatus: "unverified",
      });
    }

    await db.insert(schema.policyAcceptances).values([
      {
        id: newId("pa"),
        userId,
        policyKey: "privacy",
        policyVersion: "2026-12-20.1",
      },
      {
        id: newId("pa"),
        userId,
        policyKey: "terms",
        policyVersion: "2026-12-20.1",
      },
    ]);

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: userId,
      action: "user_registered",
      entityType: "user",
      entityId: userId,
      details: JSON.stringify({ role: parsed.data.role }),
    });

    await createSession(userId);

    return NextResponse.json(
      {
        user: {
          id: userId,
          email: parsed.data.email,
          name: parsed.data.name,
          role: parsed.data.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
