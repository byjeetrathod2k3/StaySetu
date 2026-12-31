import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { getSupabaseAdmin } from "@/lib/supabase";
import { newId } from "@/lib/crypto";
import { maskEmail, maskPhone } from "@/lib/utils";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reveal_pii"),
    inquiryId: z.string().min(1),
    reason: z.string().trim().min(3).max(200).optional(),
  }),
  z.object({
    action: z.literal("update_status"),
    inquiryId: z.string().min(1),
    status: z.enum(["new", "replied", "visit_scheduled", "closed"]),
  }),
]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:overview")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    const [inqRes, propRes] = await Promise.all([
      sb
        .from("inquiries")
        .select(
          "id, property_id, sender_name, sender_email, sender_phone, move_in_date, message, status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      sb.from("properties").select("id, title, slug"),
    ]);

    const propMap = new Map(
      (propRes.data || []).map((p) => [
        String(p.id),
        { title: String(p.title), slug: String(p.slug) },
      ])
    );

    const items = (inqRes.data || []).map((r) => {
      const row = r as Record<string, unknown>;
      const prop = propMap.get(String(row.property_id));
      return {
        id: String(row.id),
        propertyId: String(row.property_id),
        propertyTitle: prop?.title || "Listing",
        propertySlug: prop?.slug || "",
        senderName: String(row.sender_name),
        senderEmailMasked: maskEmail(String(row.sender_email ?? "")),
        senderPhoneMasked: maskPhone(row.sender_phone as string | null),
        moveInDate: (row.move_in_date as string | null) ?? null,
        message: String(row.message),
        status: String(row.status),
        createdAt: String(row.created_at),
      };
    });

    return NextResponse.json({ inquiries: items });
  }

  const db = await getDb();
  const [rows, props] = await Promise.all([
    db.select().from(schema.inquiries).orderBy(desc(schema.inquiries.createdAt)).limit(200),
    db
      .select({ id: schema.properties.id, title: schema.properties.title, slug: schema.properties.slug })
      .from(schema.properties),
  ]);

  const propMap = new Map(props.map((p) => [p.id, { title: p.title, slug: p.slug }]));

  const items = rows.map((r) => {
    const prop = r.propertyId ? propMap.get(r.propertyId) : undefined;
    return {
      id: r.id,
      propertyId: r.propertyId ?? "",
      propertyTitle: prop?.title || "Listing",
      propertySlug: prop?.slug || "",
      senderName: r.senderName,
      senderEmailMasked: maskEmail(r.senderEmail),
      senderPhoneMasked: maskPhone(r.senderPhone),
      moveInDate: r.moveInDate,
      message: r.message,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    };
  });

  return NextResponse.json({ inquiries: items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:reports")) {
    return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const sb = getSupabaseAdmin();

    if (data.action === "reveal_pii") {
      if (sb) {
        const { data: row, error } = await sb
          .from("inquiries")
          .select("id, sender_email, sender_phone")
          .eq("id", data.inquiryId)
          .single();

        if (error || !row) {
          return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
        }

        await sb.from("audit_logs").insert({
          id: newId("aud"),
          actor_id: user.id,
          actor_role: user.role,
          action: "admin_revealed_inquiry_pii",
          entity_type: "inquiry",
          entity_id: data.inquiryId,
          reason: data.reason || "DPDP-audited moderation/lead review",
          result: "success",
        });

        return NextResponse.json({
          ok: true,
          senderEmail: String(row.sender_email ?? ""),
          senderPhone: (row.sender_phone as string | null) ?? null,
        });
      }

      const db = await getDb();
      const rows = await db
        .select({
          id: schema.inquiries.id,
          senderEmail: schema.inquiries.senderEmail,
          senderPhone: schema.inquiries.senderPhone,
        })
        .from(schema.inquiries)
        .where(eq(schema.inquiries.id, data.inquiryId))
        .limit(1);

      if (rows.length === 0) {
        return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
      }

      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "admin_revealed_inquiry_pii",
        entityType: "inquiry",
        entityId: data.inquiryId,
        reason: data.reason || "DPDP-audited moderation/lead review",
        result: "success",
      });

      return NextResponse.json({
        ok: true,
        senderEmail: rows[0].senderEmail,
        senderPhone: rows[0].senderPhone,
      });
    }

    // update_status
    if (sb) {
      const { error } = await sb
        .from("inquiries")
        .update({ status: data.status })
        .eq("id", data.inquiryId);
      if (error) {
        return NextResponse.json({ error: "Could not update inquiry status" }, { status: 500 });
      }

      await sb.from("audit_logs").insert({
        id: newId("aud"),
        actor_id: user.id,
        actor_role: user.role,
        action: "admin_updated_inquiry_status",
        entity_type: "inquiry",
        entity_id: data.inquiryId,
        reason: `status=${data.status}`,
        result: "success",
      });

      return NextResponse.json({ ok: true, status: data.status });
    }

    const db = await getDb();
    await db
      .update(schema.inquiries)
      .set({ status: data.status })
      .where(eq(schema.inquiries.id, data.inquiryId));

    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      actorRole: user.role,
      action: "admin_updated_inquiry_status",
      entityType: "inquiry",
      entityId: data.inquiryId,
      reason: `status=${data.status}`,
      result: "success",
    });

    return NextResponse.json({ ok: true, status: data.status });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
