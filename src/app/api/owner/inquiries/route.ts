import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const db = await getDb();
  const received = await db
    .select()
    .from(schema.inquiries)
    .where(eq(schema.inquiries.recipientId, user.id))
    .orderBy(desc(schema.inquiries.createdAt));

  return NextResponse.json({ items: received });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { id, status, ownerReply } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = await getDb();
  const existing = await db
    .select()
    .from(schema.inquiries)
    .where(eq(schema.inquiries.id, id))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
  }
  if (existing[0].recipientId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db
    .update(schema.inquiries)
    .set({
      status: ["new", "replied", "visit_scheduled", "closed"].includes(status)
        ? status
        : existing[0].status,
      ownerReply: typeof ownerReply === "string" ? ownerReply.slice(0, 1000) : existing[0].ownerReply,
      updatedAt: new Date(),
    })
    .where(eq(schema.inquiries.id, id));

  return NextResponse.json({ ok: true });
}
