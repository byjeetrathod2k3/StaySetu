import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { checkRateLimit, getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { normalizeIndianPhone } from "@/lib/phone";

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

    let normalizedPhone: string | null = null;
    if (parsed.data.senderPhone && parsed.data.senderPhone.trim().length > 0) {
      normalizedPhone = normalizeIndianPhone(parsed.data.senderPhone);
      if (!normalizedPhone) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit Indian mobile number." },
          { status: 400 }
        );
      }
    }

    let validatedMoveIn: string | null = null;
    if (parsed.data.moveInDate && parsed.data.moveInDate.trim().length > 0) {
      const rawDate = parsed.data.moveInDate.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        return NextResponse.json(
          { error: "Move-in date must be in YYYY-MM-DD format." },
          { status: 400 }
        );
      }
      const d = new Date(`${rawDate}T00:00:00Z`);
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const maxFuture = new Date(today);
      maxFuture.setUTCMonth(maxFuture.getUTCMonth() + 18);
      if (Number.isNaN(d.getTime()) || d < today || d > maxFuture) {
        return NextResponse.json(
          { error: "Move-in date must be today or within the next 18 months." },
          { status: 400 }
        );
      }
      validatedMoveIn = rawDate;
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
      senderPhone: normalizedPhone,
      moveInDate: validatedMoveIn,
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
