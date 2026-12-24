import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "@/lib/supabase";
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

    const sb = getSupabaseAdmin();
    let user:
      | {
          id: string;
          email: string;
          name: string;
          role: string;
          passwordHash: string;
          isActive: boolean;
        }
      | undefined;

    if (sb) {
      const { data, error } = await sb
        .from("users")
        .select("id, email, name, role, password_hash, is_active")
        .eq("email", parsed.data.email)
        .limit(1);
      if (error) throw error;
      if (data && data[0]) {
        const r = data[0] as Record<string, unknown>;
        user = {
          id: String(r.id),
          email: String(r.email),
          name: String(r.name),
          role: String(r.role),
          passwordHash: String(r.password_hash),
          isActive: Boolean(r.is_active),
        };
      }
    } else {
      const db = await getDb();
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, parsed.data.email))
        .limit(1);
      user = rows[0];
    }

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const logAudit = async (action: string) => {
      if (sb) {
        await sb.from("audit_logs").insert({
          id: newId("aud"),
          actor_id: user.id,
          action,
          entity_type: "user",
          entity_id: user.id,
        });
      } else {
        const db = await getDb();
        await db.insert(schema.auditLogs).values({
          id: newId("aud"),
          actorId: user.id,
          action,
          entityType: "user",
          entityId: user.id,
        });
      }
    };

    if (!verifyPassword(parsed.data.password, user.passwordHash)) {
      await logAudit("user_login_failed");
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(user.id, user.role);
    await logAudit("user_login");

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
