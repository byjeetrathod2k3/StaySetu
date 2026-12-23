import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  const { propertyId, notes } = await req.json();
  if (!propertyId || typeof notes !== "string" || notes.trim().length < 10) {
    return NextResponse.json(
      { error: "Provide propertyId and verification notes (min 10 chars)." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const prop = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.id, propertyId))
    .limit(1);

  if (prop.length === 0 || (prop[0].ownerId !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Property not found or forbidden" }, { status: 403 });
  }

  // Owners can only request verification ("pending"); only admin can approve ("verified")
  await db.insert(schema.verificationRequests).values({
    id: newId("ver"),
    propertyId,
    ownerId: user.id,
    notes: notes.trim().slice(0, 500),
    status: "pending",
  });

  await db
    .update(schema.properties)
    .set({ verificationStatus: "pending", updatedAt: new Date() })
    .where(eq(schema.properties.id, propertyId));

  return NextResponse.json({ ok: true, verificationStatus: "pending" }, { status: 201 });
}
