import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { checkRateLimit } from "@/lib/auth";
import { newId } from "@/lib/crypto";

const recoverSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`recover:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many recovery requests. Please wait." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, parsed.data.email))
      .limit(1);

    if (existing.length > 0) {
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: existing[0].id,
        action: "account_recovery_requested",
        entityType: "user",
        entityId: existing[0].id,
      });
    }

    // Always return generic success to prevent email enumeration
    return NextResponse.json({
      ok: true,
      message:
        "If an account exists for that email, recovery instructions have been queued.",
    });
  } catch {
    return NextResponse.json({ error: "Recovery failed" }, { status: 500 });
  }
}
