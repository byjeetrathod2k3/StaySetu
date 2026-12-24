import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

const ConsentSchema = z.object({
  consentToken: z.string().min(4).max(120),
  policyVersion: z.string().min(2).max(40),
  functional: z.boolean(),
  analytics: z.boolean(),
  advertising: z.boolean(),
  action: z.enum(["accept_all", "reject_optional", "custom", "withdraw"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ConsentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid consent payload" }, { status: 400 });
    }

    const user = await getCurrentUser();
    const ua = (request.headers.get("user-agent") || "").slice(0, 120);
    const id = newId("cns");

    const sb = getSupabaseAdmin();
    if (sb) {
      const { error } = await sb.from("consent_records").insert({
        id,
        consent_token: parsed.data.consentToken,
        user_id: user?.id ?? null,
        policy_version: parsed.data.policyVersion,
        strictly_necessary: true,
        functional: parsed.data.functional,
        analytics: parsed.data.analytics,
        advertising: parsed.data.advertising,
        action: parsed.data.action,
        user_agent_summary: ua,
      });
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    const db = await getDb();
    await db.insert(schema.consentRecords).values({
      id,
      consentToken: parsed.data.consentToken,
      userId: user?.id ?? null,
      policyVersion: parsed.data.policyVersion,
      strictlyNecessary: true,
      functional: parsed.data.functional,
      analytics: parsed.data.analytics,
      advertising: parsed.data.advertising,
      action: parsed.data.action,
      userAgentSummary: ua,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Consent audit error:", err);
    return NextResponse.json({ error: "Failed to record consent" }, { status: 500 });
  }
}
