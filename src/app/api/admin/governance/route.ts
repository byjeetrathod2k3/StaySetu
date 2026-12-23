import { NextResponse } from "next/server";
import { desc, eq, lt } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdminRole } from "@/lib/rbac";
import { newId } from "@/lib/crypto";

const UpdateRequestSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "in_review", "completed", "rejected"]),
  resolutionNotes: z.string().max(1000).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = await getDb();
  const [consents, rights, policies, expiredSessions] = await Promise.all([
    db.select().from(schema.consentRecords).orderBy(desc(schema.consentRecords.createdAt)).limit(200),
    db.select().from(schema.dataRightsRequests).orderBy(desc(schema.dataRightsRequests.createdAt)).limit(100),
    db.select().from(schema.policyVersions).orderBy(desc(schema.policyVersions.effectiveDate)),
    db.select({ id: schema.sessions.id }).from(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())),
  ]);

  return NextResponse.json({
    consentSummary: {
      totalRecords: consents.length,
      acceptAll: consents.filter((c) => c.action === "accept_all").length,
      rejectOptional: consents.filter((c) => c.action === "reject_optional").length,
      custom: consents.filter((c) => c.action === "custom").length,
      withdraw: consents.filter((c) => c.action === "withdraw").length,
      analyticsEnabled: consents.filter((c) => c.analytics).length,
      functionalEnabled: consents.filter((c) => c.functional).length,
    },
    dataRightsRequests: rights,
    policyVersions: policies,
    expiredSessionsCount: expiredSessions.length,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = UpdateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const db = await getDb();
  await db
    .update(schema.dataRightsRequests)
    .set({
      status: parsed.data.status,
      resolutionNotes: parsed.data.resolutionNotes ?? null,
      handledBy: user.id,
      updatedAt: new Date(),
    })
    .where(eq(schema.dataRightsRequests.id, parsed.data.id));

  await db.insert(schema.auditLogs).values({
    id: newId("aud"),
    actorId: user.id,
    action: "data_rights_request_updated",
    entityType: "data_rights_request",
    entityId: parsed.data.id,
    details: JSON.stringify({ status: parsed.data.status }),
  });

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as { action?: string };
  const db = await getDb();

  if (body.action === "cleanup_expired_sessions") {
    const expired = await db
      .select({ id: schema.sessions.id })
      .from(schema.sessions)
      .where(lt(schema.sessions.expiresAt, new Date()));

    await db
      .delete(schema.sessions)
      .where(lt(schema.sessions.expiresAt, new Date()));

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      action: "retention_cleanup_sessions",
      entityType: "session",
      entityId: "batch",
      details: JSON.stringify({ deletedCount: expired.length }),
    });

    return NextResponse.json({ ok: true, deletedCount: expired.length });
  }

  return NextResponse.json({ error: "Unsupported governance action" }, { status: 400 });
}
