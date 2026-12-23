import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdminRole } from "@/lib/rbac";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdminRole(user.roles)) redirect("/dashboard");

  const db = await getDb();
  const [
    properties,
    usersList,
    reports,
    placements,
    settings,
    auditRows,
    redirects,
    inquiriesRows,
    analyticsRows,
    localityRows,
  ] = await Promise.all([
    db.select().from(schema.properties).orderBy(desc(schema.properties.updatedAt)),
    db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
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
    db.select({ id: schema.inquiries.id }).from(schema.inquiries),
    db.select({ id: schema.analyticsEvents.id }).from(schema.analyticsEvents),
    db.select({ id: schema.localities.id, name: schema.localities.name }).from(schema.localities),
  ]);

  const locMap = new Map(localityRows.map((l) => [l.id, l.name]));
  const settingMap = new Map(settings.map((s) => [s.key, s.value]));

  return (
    <AdminPortalClient
      initialProperties={properties.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        localityName: locMap.get(p.localityId) || "Ahmedabad",
        propertyType: p.propertyType,
        genderPolicy: p.genderPolicy,
        pinCode: p.pinCode,
        minRent: p.minRent,
        maxRent: p.maxRent,
        securityDeposit: p.securityDeposit,
        availableBeds: p.availableBeds,
        totalBeds: p.totalBeds,
        contactConsent: p.contactConsent,
        contactPhone: p.contactPhone,
        images: (() => {
          try {
            const parsed = JSON.parse(p.images);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })(),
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
      analyticsCount={analyticsRows.length}
    />
  );
}
