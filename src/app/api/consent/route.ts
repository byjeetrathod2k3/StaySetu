import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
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
    const db = await getDb();
    const ua = (request.headers.get("user-agent") || "").slice(0, 120);

    await db.insert(schema.consentRecords).values({
      id: newId("cns"),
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
