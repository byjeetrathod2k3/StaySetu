import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ items: [], unreadCount: 0 });

  const db = await getDb();
  const items = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, session.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(50);

  const unreadCount = items.filter((n) => !n.isRead).length;
  return NextResponse.json({ items, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const db = await getDb();

  if (body.markAll) {
    await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.userId, session.id));
    return NextResponse.json({ ok: true });
  }

  if (body.id) {
    await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(schema.notifications.id, body.id),
          eq(schema.notifications.userId, session.id)
        )
      );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
