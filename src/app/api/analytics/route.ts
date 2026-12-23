import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";

const eventSchema = z.object({
  eventType: z.string().trim().min(2).max(60),
  path: z.string().trim().max(200).optional(),
  propertyId: z.string().trim().max(80).optional(),
  localitySlug: z.string().trim().max(80).optional(),
  deviceType: z.string().trim().max(30).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const db = await getDb();
    await db.insert(schema.analyticsEvents).values({
      id: newId("evt"),
      eventType: parsed.data.eventType,
      path: parsed.data.path || null,
      propertyId: parsed.data.propertyId || null,
      localitySlug: parsed.data.localitySlug || null,
      deviceType: parsed.data.deviceType || null,
      metadata: JSON.stringify(parsed.data.metadata || {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
