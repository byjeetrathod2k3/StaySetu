import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { ensureSeoBootstrap } from "@/lib/seo/bootstrap";
import { executeSeoJob } from "@/lib/seo/scheduler";

export const dynamic = "force-dynamic";

function isValidCronAuth(authHeader: string, secret: string | undefined): boolean {
  if (!secret || secret.length < 16) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function handleCron(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";
  if (!isValidCronAuth(authHeader, secret)) {
    return NextResponse.json(
      { error: "Unauthorized cron trigger. Configure CRON_SECRET." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  await ensureSeoBootstrap();
  const db = await getDb();
  const settings = await db
    .select()
    .from(schema.seoAutomationSettings)
    .where(eq(schema.seoAutomationSettings.id, "default"))
    .limit(1);

  if (!settings[0]?.dailyContentGeneration && !settings[0]?.dailyKeywordDiscovery) {
    return NextResponse.json(
      {
        ok: true,
        skipped: true,
        reason: "Daily SEO automation is disabled in settings.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await executeSeoJob("daily_pipeline", { triggerSource: "cron" });

  await db
    .insert(schema.auditLogs)
    .values({
      id: newId("aud"),
      actorId: null,
      actorRole: "system_cron",
      action: "seo_daily_cron",
      entityType: "seo_job_run",
      entityId: result.runId,
      result: result.status === "completed" ? "success" : "failure",
      details: JSON.stringify({ summary: result.summary }),
    })
    .catch(() => {});

  return NextResponse.json(
    { ok: result.status === "completed", result },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
