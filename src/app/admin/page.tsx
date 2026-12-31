import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/auth";
import { isAdminRole } from "@/lib/rbac";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";
import { maskEmail, maskPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdminRole(user.roles)) redirect("/dashboard");

  const sb = getSupabaseAdmin();
  if (sb) {
    const [
      propRes,
      propAmRes,
      userRes,
      repRes,
      placeRes,
      setRes,
      audRes,
      redRes,
      inqRes,
      anaRes,
      locRes,
      amRes,
      waAuditRes,
    ] = await Promise.all([
      sb
        .from("properties")
        .select(
          "id, owner_id, title, slug, description, locality_id, address_line, property_type, gender_policy, listing_by, pin_code, min_rent, max_rent, security_deposit, available_beds, total_beds, electricity_charges, food_included, food_type, meal_details, furnished_status, curfew_time, visitor_policy, contact_consent, contact_phone, whatsapp_number, contact_email, images, status, verification_status, is_demo"
        )
        .order("updated_at", { ascending: false })
        .limit(600),
      sb.from("property_amenities").select("property_id, amenity_id"),
      sb
        .from("users")
        .select("id, email, name, phone, role, is_active, verification_status, suspended_reason")
        .order("created_at", { ascending: false })
        .limit(500),
      sb
        .from("moderation_reports")
        .select("id, target_type, target_id, reason, details, status")
        .order("created_at", { ascending: false })
        .limit(200),
      sb
        .from("ad_placements")
        .select("id, slot_key, label, location_description, ad_unit_id, is_enabled"),
      sb.from("platform_settings").select("key, value"),
      sb
        .from("audit_logs")
        .select("id, actor_id, actor_role, action, entity_type, entity_id, reason, result, created_at")
        .order("created_at", { ascending: false })
        .limit(60),
      sb
        .from("seo_redirects")
        .select("id, source_path, target_path, status_code, is_active")
        .order("created_at", { ascending: false })
        .limit(200),
      sb
        .from("inquiries")
        .select(
          "id, property_id, sender_name, sender_email, sender_phone, move_in_date, message, status, created_at",
          { count: "exact" }
        )
        .order("created_at", { ascending: false })
        .limit(200),
      sb.from("analytics_events").select("id", { count: "exact", head: true }),
      sb.from("localities").select("id, name").order("name", { ascending: true }),
      sb
        .from("amenities")
        .select("id, name")
        .order("name", { ascending: true }),
      sb
        .from("audit_logs")
        .select("entity_id, created_at")
        .eq("action", "admin_sent_owner_inquiry_whatsapp")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    const waSentMap = new Map<string, { count: number; lastSentAt: string | null }>();
    for (const row of waAuditRes.data || []) {
      const r = row as Record<string, unknown>;
      const eid = r.entity_id ? String(r.entity_id) : "";
      if (!eid) continue;
      const cur = waSentMap.get(eid);
      const ts = r.created_at ? String(r.created_at) : null;
      if (!cur) {
        waSentMap.set(eid, { count: 1, lastSentAt: ts });
      } else {
        waSentMap.set(eid, { count: cur.count + 1, lastSentAt: cur.lastSentAt || ts });
      }
    }
    const propAmenityMap = new Map<string, string[]>();
    for (const pa of propAmRes.data || []) {
      const pid = String((pa as Record<string, unknown>).property_id);
      const aid = String((pa as Record<string, unknown>).amenity_id);
      const list = propAmenityMap.get(pid) || [];
      list.push(aid);
      propAmenityMap.set(pid, list);
    }
    const propMap = new Map(
      (propRes.data || []).map((p) => [
        String((p as Record<string, unknown>).id),
        {
          title: String((p as Record<string, unknown>).title),
          slug: String((p as Record<string, unknown>).slug),
        },
      ])
    );
    const locMap = new Map(
      (locRes.data || []).map((l) => [String(l.id), String(l.name)])
    );
    const settingMap = new Map(
      (setRes.data || []).map((s) => [String(s.key), String(s.value ?? "")])
    );

    return (
      <AdminPortalClient
        initialProperties={(propRes.data || []).map((p) => {
          const r = p as Record<string, unknown>;
          const id = String(r.id);
          return {
            id,
            ownerId: String(r.owner_id ?? ""),
            title: String(r.title),
            slug: String(r.slug),
            description: String(r.description ?? ""),
            localityId: String(r.locality_id ?? ""),
            localityName: locMap.get(String(r.locality_id)) || "Ahmedabad",
            addressLine: String(r.address_line ?? ""),
            propertyType: String(r.property_type),
            genderPolicy: String(r.gender_policy),
            listingBy: String(r.listing_by ?? "owner"),
            pinCode: String(r.pin_code ?? ""),
            minRent: Number(r.min_rent ?? 0),
            maxRent: Number(r.max_rent ?? 0),
            securityDeposit: Number(r.security_deposit ?? 0),
            availableBeds: Number(r.available_beds ?? 0),
            totalBeds: Number(r.total_beds ?? 0),
            electricityCharges: String(r.electricity_charges ?? "Extra as per meter"),
            foodIncluded: Boolean(r.food_included),
            foodType: String(r.food_type ?? "veg_only"),
            mealDetails: (r.meal_details as string | null) ?? "",
            furnishedStatus: String(r.furnished_status ?? "fully_furnished"),
            curfewTime: String(r.curfew_time ?? "No curfew"),
            visitorPolicy: String(r.visitor_policy ?? "Daytime visitors allowed in common area"),
            contactConsent: Boolean(r.contact_consent),
            contactPhone: (r.contact_phone as string | null) ?? null,
            whatsappNumber: (r.whatsapp_number as string | null) ?? null,
            contactEmail: (r.contact_email as string | null) ?? null,
            amenityIds: propAmenityMap.get(id) || [],
            images: parseImages(r.images as string | null),
            status: String(r.status),
            verificationStatus: String(r.verification_status),
            isDemo: Boolean(r.is_demo),
          };
        })}
        initialUsers={(userRes.data || []).map((u) => {
          const r = u as Record<string, unknown>;
          return {
            id: String(r.id),
            email: String(r.email),
            name: String(r.name),
            phone: (r.phone as string | null) ?? null,
            role: String(r.role),
            isActive: Boolean(r.is_active),
            verificationStatus: String(r.verification_status ?? "unverified"),
            suspendedReason: (r.suspended_reason as string | null) ?? null,
          };
        })}
        initialReports={(repRes.data || []).map((rep) => {
          const r = rep as Record<string, unknown>;
          return {
            id: String(r.id),
            targetType: String(r.target_type),
            targetId: String(r.target_id),
            reason: String(r.reason),
            details: String(r.details ?? ""),
            status: String(r.status),
          };
        })}
        initialPlacements={(placeRes.data || []).map((pl) => {
          const r = pl as Record<string, unknown>;
          return {
            id: String(r.id),
            slotKey: String(r.slot_key),
            label: String(r.label),
            locationDescription: String(r.location_description ?? ""),
            adUnitId: (r.ad_unit_id as string | null) ?? null,
            isEnabled: Boolean(r.is_enabled),
          };
        })}
        initialAuditLogs={(audRes.data || []).map((a) => {
          const r = a as Record<string, unknown>;
          return {
            id: String(r.id),
            actorId: (r.actor_id as string | null) ?? null,
            actorRole: (r.actor_role as string | null) ?? null,
            action: String(r.action),
            entityType: String(r.entity_type),
            entityId: (r.entity_id as string | null) ?? null,
            reason: (r.reason as string | null) ?? null,
            result: String(r.result ?? "success"),
            createdAt: r.created_at ? String(r.created_at) : new Date().toISOString(),
          };
        })}
        initialRedirects={(redRes.data || []).map((red) => {
          const r = red as Record<string, unknown>;
          return {
            id: String(r.id),
            sourcePath: String(r.source_path),
            targetPath: String(r.target_path),
            statusCode: Number(r.status_code ?? 301),
            isActive: Boolean(r.is_active),
          };
        })}
        initialGlobalAds={settingMap.get("ads_global_enabled") === "true"}
        initialPublisherId={settingMap.get("adsense_publisher_id") || ""}
        inquiriesCount={inqRes.count ?? 0}
        initialInquiries={(inqRes.data || []).map((iq) => {
          const r = iq as Record<string, unknown>;
          const id = String(r.id);
          const prop = propMap.get(String(r.property_id));
          const waInfo = waSentMap.get(id);
          return {
            id,
            propertyId: String(r.property_id),
            propertyTitle: prop?.title || "Listing",
            propertySlug: prop?.slug || "",
            senderName: String(r.sender_name),
            senderEmailMasked: maskEmail(String(r.sender_email ?? "")),
            senderPhoneMasked: maskPhone(r.sender_phone as string | null),
            moveInDate: (r.move_in_date as string | null) ?? null,
            message: String(r.message),
            status: String(r.status),
            createdAt: String(r.created_at),
            waSentCount: waInfo?.count ?? 0,
            waLastSentAt: waInfo?.lastSentAt ?? null,
          };
        })}
        analyticsCount={anaRes.count ?? 0}
        localities={(locRes.data || []).map((l) => ({
          id: String(l.id),
          name: String(l.name),
        }))}
        amenities={(amRes.data || []).map((a) => ({
          id: String(a.id),
          name: String(a.name),
        }))}
      />
    );
  }

  const db = await getDb();
  const [
    properties,
    propAmenitiesRows,
    usersList,
    reports,
    placements,
    settings,
    auditRows,
    redirects,
    inquiriesRows,
    analyticsRows,
    localityRows,
    amenityRows,
    waAuditRows,
  ] = await Promise.all([
    db.select().from(schema.properties).orderBy(desc(schema.properties.updatedAt)),
    db.select().from(schema.propertyAmenities),
    db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        phone: schema.users.phone,
        role: schema.users.role,
        isActive: schema.users.isActive,
        verificationStatus: schema.users.verificationStatus,
        suspendedReason: schema.users.suspendedReason,
      })
      .from(schema.users)
      .orderBy(desc(schema.users.createdAt)),
    db.select().from(schema.moderationReports).orderBy(desc(schema.moderationReports.createdAt)),
    db.select().from(schema.adPlacements),
    db.select().from(schema.platformSettings),
    db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(60),
    db.select().from(schema.seoRedirects).orderBy(desc(schema.seoRedirects.createdAt)),
    db.select().from(schema.inquiries).orderBy(desc(schema.inquiries.createdAt)).limit(200),
    db.select({ id: schema.analyticsEvents.id }).from(schema.analyticsEvents),
    db.select({ id: schema.localities.id, name: schema.localities.name }).from(schema.localities),
    db.select({ id: schema.amenities.id, name: schema.amenities.name }).from(schema.amenities),
    db
      .select({ entityId: schema.auditLogs.entityId, createdAt: schema.auditLogs.createdAt })
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.action, "admin_sent_owner_inquiry_whatsapp"))
      .orderBy(desc(schema.auditLogs.createdAt))
      .limit(500),
  ]);

  const waSentMap = new Map<string, { count: number; lastSentAt: string | null }>();
  for (const row of waAuditRows) {
    if (!row.entityId) continue;
    const cur = waSentMap.get(row.entityId);
    const ts = row.createdAt.toISOString();
    if (!cur) {
      waSentMap.set(row.entityId, { count: 1, lastSentAt: ts });
    } else {
      waSentMap.set(row.entityId, { count: cur.count + 1, lastSentAt: cur.lastSentAt || ts });
    }
  }

  const propAmenityMap = new Map<string, string[]>();
  for (const pa of propAmenitiesRows) {
    const list = propAmenityMap.get(pa.propertyId) || [];
    list.push(pa.amenityId);
    propAmenityMap.set(pa.propertyId, list);
  }
  const propMap = new Map(properties.map((p) => [p.id, { title: p.title, slug: p.slug }]));
  const locMap = new Map(localityRows.map((l) => [l.id, l.name]));
  const settingMap = new Map(settings.map((s) => [s.key, s.value]));

  return (
    <AdminPortalClient
      initialProperties={properties.map((p) => ({
        id: p.id,
        ownerId: p.ownerId,
        title: p.title,
        slug: p.slug,
        description: p.description,
        localityId: p.localityId,
        localityName: locMap.get(p.localityId) || "Ahmedabad",
        addressLine: p.addressLine,
        propertyType: p.propertyType,
        genderPolicy: p.genderPolicy,
        listingBy: p.listingBy,
        pinCode: p.pinCode,
        minRent: p.minRent,
        maxRent: p.maxRent,
        securityDeposit: p.securityDeposit,
        availableBeds: p.availableBeds,
        totalBeds: p.totalBeds,
        electricityCharges: p.electricityCharges || "Extra as per meter",
        foodIncluded: p.foodIncluded,
        foodType: p.foodType || "veg_only",
        mealDetails: p.mealDetails || "",
        furnishedStatus: p.furnishedStatus,
        curfewTime: p.curfewTime || "No curfew",
        visitorPolicy: p.visitorPolicy || "Daytime visitors allowed in common area",
        contactConsent: p.contactConsent,
        contactPhone: p.contactPhone,
        whatsappNumber: p.whatsappNumber,
        contactEmail: p.contactEmail,
        amenityIds: propAmenityMap.get(p.id) || [],
        images: parseImages(p.images),
        status: p.status,
        verificationStatus: p.verificationStatus,
        isDemo: p.isDemo,
      }))}
      initialUsers={usersList}
      initialReports={reports.map((r) => ({
        id: r.id,
        targetType: r.targetType,
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status,
      }))}
      initialPlacements={placements.map((pl) => ({
        id: pl.id,
        slotKey: pl.slotKey,
        label: pl.label,
        locationDescription: pl.locationDescription,
        adUnitId: pl.adUnitId,
        isEnabled: pl.isEnabled,
      }))}
      initialAuditLogs={auditRows.map((a) => ({
        id: a.id,
        actorId: a.actorId,
        actorRole: a.actorRole,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        reason: a.reason,
        result: a.result,
        createdAt: a.createdAt.toISOString(),
      }))}
      initialRedirects={redirects.map((r) => ({
        id: r.id,
        sourcePath: r.sourcePath,
        targetPath: r.targetPath,
        statusCode: r.statusCode,
        isActive: r.isActive,
      }))}
      initialGlobalAds={settingMap.get("ads_global_enabled") === "true"}
      initialPublisherId={settingMap.get("adsense_publisher_id") || ""}
      inquiriesCount={inquiriesRows.length}
      initialInquiries={inquiriesRows.map((iq) => {
        const prop = iq.propertyId ? propMap.get(iq.propertyId) : undefined;
        const waInfo = waSentMap.get(iq.id);
        return {
          id: iq.id,
          propertyId: iq.propertyId ?? "",
          propertyTitle: prop?.title || "Listing",
          propertySlug: prop?.slug || "",
          senderName: iq.senderName,
          senderEmailMasked: maskEmail(iq.senderEmail),
          senderPhoneMasked: maskPhone(iq.senderPhone),
          moveInDate: iq.moveInDate,
          message: iq.message,
          status: iq.status,
          createdAt: iq.createdAt.toISOString(),
          waSentCount: waInfo?.count ?? 0,
          waLastSentAt: waInfo?.lastSentAt ?? null,
        };
      })}
      analyticsCount={analyticsRows.length}
      localities={localityRows}
      amenities={amenityRows}
    />
  );
}
