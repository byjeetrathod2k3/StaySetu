import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data, error } = await sb.from("cities").select("id").limit(1);
      if (error) throw error;
      return NextResponse.json({
        ok: true,
        service: "staysetu",
        transport: "supabase-rest",
        database: (data?.length ?? 0) > 0 ? "connected" : "empty",
        timestamp: new Date().toISOString(),
      });
    }

    const db = await getDb();
    const cities = await db.select().from(schema.cities).limit(1);
    return NextResponse.json({
      ok: true,
      service: "staysetu",
      transport: "drizzle-pg",
      database: cities.length > 0 ? "connected" : "empty",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json({ ok: false, error: "Database unavailable" }, { status: 500 });
  }
}
