import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser, destroyOtherUserSessions } from "@/lib/auth";
import {
  hashPassword,
  newId,
  validatePasswordStrength,
  verifyPassword,
} from "@/lib/crypto";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getDb();
  const [sessionsList, blockedList] = await Promise.all([
    db
      .select({
        id: schema.sessions.id,
        createdAt: schema.sessions.createdAt,
        expiresAt: schema.sessions.expiresAt,
      })
      .from(schema.sessions)
      .where(eq(schema.sessions.userId, session.id))
      .orderBy(desc(schema.sessions.createdAt)),
    db
      .select({
        id: schema.blockedUsers.id,
        blockedId: schema.blockedUsers.blockedId,
        reason: schema.blockedUsers.reason,
        createdAt: schema.blockedUsers.createdAt,
      })
      .from(schema.blockedUsers)
      .where(eq(schema.blockedUsers.blockerId, session.id)),
  ]);

  return NextResponse.json({ sessions: sessionsList, blockedUsers: blockedList });
}

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = passwordSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const pwCheck = validatePasswordStrength(parsed.data.newPassword);
  if (!pwCheck.valid) {
    return NextResponse.json({ error: pwCheck.message }, { status: 400 });
  }

  const db = await getDb();
  const rows = await db
    .select({ passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.id, session.id))
    .limit(1);

  if (
    rows.length === 0 ||
    !verifyPassword(parsed.data.currentPassword, rows[0].passwordHash)
  ) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 403 }
    );
  }

  await db
    .update(schema.users)
    .set({
      passwordHash: hashPassword(parsed.data.newPassword),
      updatedAt: new Date(),
    })
    .where(eq(schema.users.id, session.id));

  await destroyOtherUserSessions(session.id);

  await db.insert(schema.notifications).values({
    id: newId("notif"),
    userId: session.id,
    category: "security",
    title: "Password updated",
    body: "Your StaySetu account password was changed.",
    actionUrl: "/dashboard?tab=settings",
  });

  await db.insert(schema.auditLogs).values({
    id: newId("aud"),
    actorId: session.id,
    actorRole: session.role,
    action: "password_changed",
    entityType: "user",
    entityId: session.id,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sessionId = req.nextUrl.searchParams.get("sessionId");
  const unblockId = req.nextUrl.searchParams.get("unblockId");
  const db = await getDb();

  if (sessionId) {
    await db
      .delete(schema.sessions)
      .where(
        and(eq(schema.sessions.id, sessionId), eq(schema.sessions.userId, session.id))
      );
    return NextResponse.json({ ok: true });
  }

  if (unblockId) {
    await db
      .delete(schema.blockedUsers)
      .where(
        and(
          eq(schema.blockedUsers.id, unblockId),
          eq(schema.blockedUsers.blockerId, session.id)
        )
      );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Missing parameter" }, { status: 400 });
}
