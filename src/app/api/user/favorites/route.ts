import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ favorites: [] });

  const db = await getDb();
  const rows = await db
    .select({ propertyId: schema.favorites.propertyId })
    .from(schema.favorites)
    .where(eq(schema.favorites.userId, user.id));

  return NextResponse.json({ favorites: rows.map((r) => r.propertyId) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save properties" }, { status: 401 });
  }

  const { propertyId } = await req.json();
  if (!propertyId || typeof propertyId !== "string") {
    return NextResponse.json({ error: "Invalid propertyId" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.favorites)
    .where(
      and(
        eq(schema.favorites.userId, user.id),
        eq(schema.favorites.propertyId, propertyId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    await db.delete(schema.favorites).where(eq(schema.favorites.id, existing[0].id));
    return NextResponse.json({ saved: false });
  }

  await db.insert(schema.favorites).values({
    id: newId("fav"),
    userId: user.id,
    propertyId,
  });
  return NextResponse.json({ saved: true });
}
