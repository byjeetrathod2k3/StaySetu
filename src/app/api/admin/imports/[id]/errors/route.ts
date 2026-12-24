import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { escapeCsvCell } from "@/lib/excel-import/normalizer";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(user.roles, "admin:imports")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{4,80}$/.test(id)) {
    return NextResponse.json({ error: "Invalid import ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const errors = await db
      .select()
      .from(schema.importRowErrors)
      .where(eq(schema.importRowErrors.importId, id))
      .orderBy(asc(schema.importRowErrors.rowNumber));

    const header = ["Row Number", "Error Code", "Failure Reason", "Raw Row JSON"].map(escapeCsvCell).join(",");
    const lines = errors.map((err) =>
      [err.rowNumber, err.errorCode, err.errorMessage, err.rawDataJson]
        .map(escapeCsvCell)
        .join(",")
    );
    const csvContent = [header, ...lines].join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="import-${id}-failed-rows.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to export failed rows." },
      { status: 500 }
    );
  }
}
