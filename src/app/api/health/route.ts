import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";

export async function GET() {
  try {
    const db = await getDb();
    const cities = await db.select().from(schema.cities).limit(1);
    return NextResponse.json({
      ok: true,
      service: "staysetu",
      database: cities.length > 0 ? "connected" : "empty",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json({ ok: false, error: "Database unavailable" }, { status: 500 });
  }
}
