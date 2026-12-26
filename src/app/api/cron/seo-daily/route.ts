import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureSeoBootstrap } from "@/lib/seo/bootstrap";
import { executeSeoJob } from "@/lib/seo/scheduler";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json(
      { error: "Unauthorized cron trigger. Configure CRON_SECRET." },
      { status: 401 }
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
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "Daily SEO automation is disabled in settings.",
    });
  }

  const result = await executeSeoJob("daily_pipeline", { triggerSource: "cron" });
  return NextResponse.json({ ok: result.status === "completed", result });
}
