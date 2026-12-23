import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { checkRateLimit, getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

const inquirySchema = z.object({
  senderName: z.string().trim().min(2).max(80),
  senderEmail: z.string().trim().email(),
  senderPhone: z.string().trim().max(20).optional(),
  moveInDate: z.string().trim().max(30).optional(),
  message: z.string().trim().min(10).max(1000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`inquire:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many inquiries sent. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill all required inquiry fields.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = await getDb();
    const props = await db
      .select({
        id: schema.properties.id,
        ownerId: schema.properties.ownerId,
        title: schema.properties.title,
      })
      .from(schema.properties)
      .where(eq(schema.properties.id, id))
      .limit(1);

    if (props.length === 0) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const currentUser = await getCurrentUser();
    const inquiryId = newId("inq");

    await db.insert(schema.inquiries).values({
      id: inquiryId,
      propertyId: props[0].id,
      senderId: currentUser?.id || null,
      recipientId: props[0].ownerId,
      senderName: parsed.data.senderName,
      senderEmail: parsed.data.senderEmail,
      senderPhone: parsed.data.senderPhone || null,
      moveInDate: parsed.data.moveInDate || null,
      message: parsed.data.message,
      status: "new",
    });

    await db.insert(schema.notifications).values({
      id: newId("notif"),
      userId: props[0].ownerId,
      category: "inquiry",
      title: `New inquiry for ${props[0].title}`,
      body: `${parsed.data.senderName} sent a visit/availability inquiry.`,
      actionUrl: "/owner?tab=inquiries",
    });

    return NextResponse.json({ ok: true, id: inquiryId }, { status: 201 });
  } catch (error) {
    console.error("Inquiry error:", error);
    return NextResponse.json({ error: "Could not send inquiry" }, { status: 500 });
  }
}
