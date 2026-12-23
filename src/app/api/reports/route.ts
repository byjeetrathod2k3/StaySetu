import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { checkRateLimit, getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

const reportSchema = z.object({
  targetType: z.enum(["property", "roommate", "user", "general"]),
  targetId: z.string().trim().min(1).max(100),
  reporterEmail: z.string().trim().email().optional(),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().min(10).max(1000),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`report:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reports" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide report reason and details." },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const db = await getDb();
    const id = newId("rep");
    await db.insert(schema.moderationReports).values({
      id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reporterId: user?.id || null,
      reporterEmail: parsed.data.reporterEmail || user?.email || null,
      reason: parsed.data.reason,
      details: parsed.data.details,
      status: "open",
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    console.error("Report error:", error);
    return NextResponse.json({ error: "Could not submit report" }, { status: 500 });
  }
}
