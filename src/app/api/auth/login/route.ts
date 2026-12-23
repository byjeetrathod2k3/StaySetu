import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { verifyPassword, newId } from "@/lib/crypto";
import { checkRateLimit, createSession, getClientIp } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rlIp = checkRateLimit(`login:ip:${ip}`, 15, 60_000);
  if (!rlIp.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    }

    const rlEmail = checkRateLimit(
      `login:email:${parsed.data.email}`,
      8,
      300_000
    );
    if (!rlEmail.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts for this account. Please wait 5 minutes." },
        { status: 429, headers: { "Retry-After": "300" } }
      );
    }

    const db = await getDb();
    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, parsed.data.email))
      .limit(1);

    if (rows.length === 0 || !rows[0].isActive) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = rows[0];
    if (!verifyPassword(parsed.data.password, user.passwordHash)) {
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        action: "user_login_failed",
        entityType: "user",
        entityId: user.id,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(user.id, user.role);

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      action: "user_login",
      entityType: "user",
      entityId: user.id,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
