import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

// DPDP Act 2023: Right to Access personal data
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const db = await getDb();
  const [userRow, favs, searches, inquiries, roommates] = await Promise.all([
    db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        phone: schema.users.phone,
        role: schema.users.role,
        occupation: schema.users.occupation,
        dpdpConsentAt: schema.users.dpdpConsentAt,
        marketingConsent: schema.users.marketingConsent,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.id, user.id))
      .limit(1),
    db.select().from(schema.favorites).where(eq(schema.favorites.userId, user.id)),
    db.select().from(schema.savedSearches).where(eq(schema.savedSearches.userId, user.id)),
    db.select().from(schema.inquiries).where(eq(schema.inquiries.senderId, user.id)),
    db.select().from(schema.roommateProfiles).where(eq(schema.roommateProfiles.userId, user.id)),
  ]);

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    profile: userRow[0] || null,
    favorites: favs,
    savedSearches: searches,
    inquiriesSent: inquiries,
    roommateProfiles: roommates,
  });
}

// DPDP Act 2023: Right to Erasure / Account Deletion
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const db = await getDb();
  await db.insert(schema.auditLogs).values({
    id: newId("aud"),
    actorId: null,
    action: "user_account_deleted",
    entityType: "user",
    entityId: user.id,
  });

  await destroySession();
  await db.delete(schema.users).where(eq(schema.users.id, user.id));

  return NextResponse.json({ ok: true, deleted: true });
}
