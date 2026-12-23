import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { newId } from "@/lib/crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });
  const db = await getDb();
  const items = await db
    .select()
    .from(schema.savedSearches)
    .where(eq(schema.savedSearches.userId, user.id));
  return NextResponse.json({ items });
}

const saveSearchSchema = z.object({
  name: z.string().trim().min(2).max(80),
  queryParams: z.string().trim().min(1).max(500),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const parsed = saveSearchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid saved search" }, { status: 400 });
  }
  const db = await getDb();
  const id = newId("ss");
  await db.insert(schema.savedSearches).values({
    id,
    userId: user.id,
    name: parsed.data.name,
    queryParams: parsed.data.queryParams,
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = await getDb();
  await db
    .delete(schema.savedSearches)
    .where(
      and(eq(schema.savedSearches.id, id), eq(schema.savedSearches.userId, user.id))
    );
  return NextResponse.json({ ok: true });
}
