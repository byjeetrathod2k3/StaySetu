import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { getSupabaseAdmin } from "@/lib/supabase";
import { generateToken, hashToken, newId } from "@/lib/crypto";
import { BRAND_CONFIG } from "@/config/brand";
import { ensureOwnerClaimTokensTable } from "@/lib/owner-claim-db";
import {
  buildInquiryOwnerWhatsAppMessage,
  buildWhatsAppAppUrl,
  buildWhatsAppUrl,
  buildWhatsAppWebUrl,
  maskPhone as maskIndianPhone,
  normalizeIndianPhone,
  toWhatsAppE164,
} from "@/lib/phone";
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
  z.object({
    action: z.literal("prepare_owner_whatsapp"),
    inquiryId: z.string().min(1),
    lang: z.enum(["en", "hinglish", "gu", "hi"]).default("en"),
    isReminder: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("mark_whatsapp_sent"),
    inquiryId: z.string().min(1),
    lang: z.enum(["en", "hinglish", "gu", "hi"]).default("en"),
    isReminder: z.boolean().optional(),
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

    if (data.action === "prepare_owner_whatsapp") {
      let inqRow: {
        id: string;
        propertyId: string | null;
        senderName: string;
        senderEmail: string;
        senderPhone: string | null;
        moveInDate: string | null;
        message: string;
      } | null = null;
      let propRow: {
        id: string;
        title: string;
        ownerId: string | null;
        contactPhone: string | null;
        whatsappNumber: string | null;
      } | null = null;
      let ownerRow: { name: string; phone: string | null; role: string } | null = null;

      if (sb) {
        const { data: iq, error: iqErr } = await sb
          .from("inquiries")
          .select("id, property_id, sender_name, sender_email, sender_phone, move_in_date, message")
          .eq("id", data.inquiryId)
          .single();
        if (iqErr || !iq) {
          return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
        }
        inqRow = {
          id: String(iq.id),
          propertyId: iq.property_id ? String(iq.property_id) : null,
          senderName: String(iq.sender_name),
          senderEmail: String(iq.sender_email ?? ""),
          senderPhone: (iq.sender_phone as string | null) ?? null,
          moveInDate: (iq.move_in_date as string | null) ?? null,
          message: String(iq.message),
        };
        if (inqRow.propertyId) {
          const { data: pr } = await sb
            .from("properties")
            .select("id, title, owner_id, contact_phone, whatsapp_number")
            .eq("id", inqRow.propertyId)
            .single();
          if (pr) {
            propRow = {
              id: String(pr.id),
              title: String(pr.title),
              ownerId: pr.owner_id ? String(pr.owner_id) : null,
              contactPhone: (pr.contact_phone as string | null) ?? null,
              whatsappNumber: (pr.whatsapp_number as string | null) ?? null,
            };
          }
        }
        if (propRow?.ownerId) {
          const { data: ow } = await sb
            .from("users")
            .select("name, phone, role")
            .eq("id", propRow.ownerId)
            .single();
          if (ow) {
            ownerRow = {
              name: String(ow.name),
              phone: (ow.phone as string | null) ?? null,
              role: String(ow.role ?? "owner"),
            };
          }
        }
      } else {
        const db = await getDb();
        const iqRows = await db
          .select()
          .from(schema.inquiries)
          .where(eq(schema.inquiries.id, data.inquiryId))
          .limit(1);
        if (iqRows.length === 0) {
          return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
        }
        const iq = iqRows[0];
        inqRow = {
          id: iq.id,
          propertyId: iq.propertyId,
          senderName: iq.senderName,
          senderEmail: iq.senderEmail,
          senderPhone: iq.senderPhone,
          moveInDate: iq.moveInDate,
          message: iq.message,
        };
        if (inqRow.propertyId) {
          const prRows = await db
            .select({
              id: schema.properties.id,
              title: schema.properties.title,
              ownerId: schema.properties.ownerId,
              contactPhone: schema.properties.contactPhone,
              whatsappNumber: schema.properties.whatsappNumber,
            })
            .from(schema.properties)
            .where(eq(schema.properties.id, inqRow.propertyId))
            .limit(1);
          if (prRows.length > 0) propRow = prRows[0];
        }
        if (propRow?.ownerId) {
          const owRows = await db
            .select({
              name: schema.users.name,
              phone: schema.users.phone,
              role: schema.users.role,
            })
            .from(schema.users)
            .where(eq(schema.users.id, propRow.ownerId))
            .limit(1);
          if (owRows.length > 0) ownerRow = owRows[0];
        }
      }

      const rawOwnerPhone =
        propRow?.whatsappNumber || propRow?.contactPhone || ownerRow?.phone || null;
      const phoneNormalized = normalizeIndianPhone(rawOwnerPhone);
      if (!rawOwnerPhone || !phoneNormalized || !toWhatsAppE164(rawOwnerPhone)) {
        return NextResponse.json(
          { error: "Owner phone / WhatsApp number is not available for this property." },
          { status: 400 }
        );
      }

      const isUnclaimed =
        !ownerRow || ownerRow.role === "admin" || ownerRow.role === "super_admin";
      let isMagicLink = false;
      let portalUrl = `${BRAND_CONFIG.siteUrl}/login?next=${encodeURIComponent(
        "/owner?tab=inquiries"
      )}`;

      if (isUnclaimed && propRow?.id) {
        const rawToken = generateToken(24);
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const tokId = newId("otok");

        if (sb) {
          const { error: tokErr } = await sb.from("owner_claim_tokens").insert({
            id: tokId,
            property_id: propRow.id,
            phone_normalized: phoneNormalized,
            token_hash: tokenHash,
            status: "sent",
            sent_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
          });
          if (!tokErr) {
            portalUrl = `${BRAND_CONFIG.siteUrl}/claim/${rawToken}?next=${encodeURIComponent(
              "/owner?tab=inquiries"
            )}`;
            isMagicLink = true;
          }
        } else {
          const db = await getDb();
          await ensureOwnerClaimTokensTable(db);
          await db.insert(schema.ownerClaimTokens).values({
            id: tokId,
            propertyId: propRow.id,
            phoneNormalized,
            tokenHash,
            status: "sent",
            sentAt: new Date(),
            expiresAt,
          });
          portalUrl = `${BRAND_CONFIG.siteUrl}/claim/${rawToken}?next=${encodeURIComponent(
            "/owner?tab=inquiries"
          )}`;
          isMagicLink = true;
        }
      }

      const pgTitle = propRow?.title || "StaySetu Property";
      const ownerName = isUnclaimed ? "Owner" : ownerRow?.name || "Owner";

      const message = buildInquiryOwnerWhatsAppMessage({
        lang: data.lang,
        isReminder: data.isReminder,
        ownerName,
        pgTitle,
        leadName: inqRow.senderName,
        leadPhone: inqRow.senderPhone,
        leadEmail: inqRow.senderEmail,
        moveInDate: inqRow.moveInDate,
        leadMessage: inqRow.message,
        portalUrl,
      });

      const whatsappUrl = buildWhatsAppUrl({ phone: rawOwnerPhone, message });
      const whatsappWebUrl = buildWhatsAppWebUrl({ phone: rawOwnerPhone, message });
      const whatsappAppUrl = buildWhatsAppAppUrl({ phone: rawOwnerPhone, message });

      if (sb) {
        await sb.from("audit_logs").insert({
          id: newId("aud"),
          actor_id: user.id,
          actor_role: user.role,
          action: "admin_prepared_owner_inquiry_whatsapp",
          entity_type: "inquiry",
          entity_id: data.inquiryId,
          reason: `lang=${data.lang}`,
          result: "success",
        });
      } else {
        const db = await getDb();
        await db.insert(schema.auditLogs).values({
          id: newId("aud"),
          actorId: user.id,
          actorRole: user.role,
          action: "admin_prepared_owner_inquiry_whatsapp",
          entityType: "inquiry",
          entityId: data.inquiryId,
          reason: `lang=${data.lang}`,
          result: "success",
        });
      }

      return NextResponse.json({
        ok: true,
        inquiryId: inqRow.id,
        pgTitle,
        ownerName,
        ownerPhoneMasked: maskIndianPhone(rawOwnerPhone),
        isMagicLink,
        isReminder: Boolean(data.isReminder),
        lang: data.lang,
        portalUrl,
        message,
        whatsappUrl,
        whatsappWebUrl,
        whatsappAppUrl,
      });
    }

    if (data.action === "mark_whatsapp_sent") {
      const sentAt = new Date();
      const reason = `lang=${data.lang}${data.isReminder ? ",reminder=true" : ""}`;
      if (sb) {
        await sb.from("audit_logs").insert({
          id: newId("aud"),
          actor_id: user.id,
          actor_role: user.role,
          action: "admin_sent_owner_inquiry_whatsapp",
          entity_type: "inquiry",
          entity_id: data.inquiryId,
          reason,
          result: "success",
        });
      } else {
        const db = await getDb();
        await db.insert(schema.auditLogs).values({
          id: newId("aud"),
          actorId: user.id,
          actorRole: user.role,
          action: "admin_sent_owner_inquiry_whatsapp",
          entityType: "inquiry",
          entityId: data.inquiryId,
          reason,
          result: "success",
        });
      }
      return NextResponse.json({
        ok: true,
        inquiryId: data.inquiryId,
        waLastSentAt: sentAt.toISOString(),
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
