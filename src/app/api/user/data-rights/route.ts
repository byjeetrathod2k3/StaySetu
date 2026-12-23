import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

const RequestSchema = z.object({
  requesterEmail: z.string().email().optional(),
  requestType: z.enum([
    "access",
    "correction",
    "erasure",
    "grievance",
    "copyright_takedown",
  ]),
  subject: z.string().min(3).max(160),
  details: z.string().min(10).max(2000),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.dataRightsRequests)
    .where(eq(schema.dataRightsRequests.userId, user.id))
    .orderBy(desc(schema.dataRightsRequests.createdAt));
  return NextResponse.json({ requests: rows });
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide valid request details (subject >= 3 chars, details >= 10 chars)." },
        { status: 400 }
      );
    }

    const email = user?.email || parsed.data.requesterEmail;
    if (!email) {
      return NextResponse.json(
        { error: "Email address is required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const id = newId("drr");
    await db.insert(schema.dataRightsRequests).values({
      id,
      userId: user?.id ?? null,
      requesterEmail: email,
      requestType: parsed.data.requestType,
      subject: parsed.data.subject,
      details: parsed.data.details,
      status: "pending",
    });

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user?.id ?? null,
      action: "data_rights_request_submitted",
      entityType: "data_rights_request",
      entityId: id,
      details: JSON.stringify({ requestType: parsed.data.requestType }),
    });

    return NextResponse.json({ ok: true, id, status: "pending" }, { status: 201 });
  } catch (err) {
    console.error("Data rights request error:", err);
    return NextResponse.json({ error: "Failed to submit request" }, { status: 500 });
  }
}
