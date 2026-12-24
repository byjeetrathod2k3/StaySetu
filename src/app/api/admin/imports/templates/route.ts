import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { newId } from "@/lib/crypto";

const templateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
  sheetPattern: z.string().trim().max(100).optional(),
  defaultMode: z.enum(["insert_only", "update_existing", "insert_or_update"]).default("insert_only"),
  mapping: z.record(z.string(), z.string()),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const db = await getDb();
    const templates = await db
      .select()
      .from(schema.importMappingTemplates)
      .orderBy(desc(schema.importMappingTemplates.updatedAt));
    return NextResponse.json({ templates });
  } catch {
    return NextResponse.json({ templates: [] });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = templateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid mapping template payload." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const id = newId("tpl");
    const [created] = await db
      .insert(schema.importMappingTemplates)
      .values({
        id,
        name: parsed.data.name,
        description: parsed.data.description || null,
        sheetPattern: parsed.data.sheetPattern || null,
        mappingJson: JSON.stringify(parsed.data.mapping),
        defaultMode: parsed.data.defaultMode,
        createdBy: user.id,
      })
      .returning();

    return NextResponse.json({ template: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save mapping template." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Template id required." }, { status: 400 });
  }

  try {
    const db = await getDb();
    await db
      .delete(schema.importMappingTemplates)
      .where(eq(schema.importMappingTemplates.id, id));
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete mapping template." },
      { status: 500 }
    );
  }
}
