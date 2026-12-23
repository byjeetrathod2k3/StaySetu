import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { blockedId, reason } = await req.json();
  if (!blockedId || blockedId === session.id) {
    return NextResponse.json({ error: "Invalid user to block" }, { status: 400 });
  }

  const db = await getDb();
  await db
    .insert(schema.blockedUsers)
    .values({
      id: newId("blk"),
      blockerId: session.id,
      blockedId,
      reason: typeof reason === "string" ? reason.slice(0, 200) : null,
    })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true }, { status: 201 });
}
