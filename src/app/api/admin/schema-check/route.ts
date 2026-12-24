import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import {
  introspectImportSchema,
  runSafeImportMigrations,
} from "@/lib/db-introspect";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const db = await getDb();
    const report = await introspectImportSchema(db);
    let history: (typeof schema.schemaMigrationRuns.$inferSelect)[] = [];
    const runsTable = report.tables.find((t) => t.table === "schema_migration_runs");
    if (runsTable?.exists) {
      history = await db
        .select()
        .from(schema.schemaMigrationRuns)
        .orderBy(desc(schema.schemaMigrationRuns.startedAt))
        .limit(15);
    }

    return NextResponse.json({ report, history });
  } catch {
    return NextResponse.json(
      { error: "Failed to inspect database schema." },
      { status: 500 }
    );
  }
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const db = await getDb();
    const result = await runSafeImportMigrations(db, user.id);
    if (result.status === "failed") {
      return NextResponse.json(
        { error: result.error || "Safe migration failed.", result },
        { status: 500 }
      );
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Safe migration execution failed." },
      { status: 500 }
    );
  }
}
