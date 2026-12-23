import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { newId } from "@/lib/crypto";
import { slugify } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:overview")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await getDb();
  const [
    allProps,
    reports,
    verifications,
    adPlacements,
    settings,
    auditLogs,
    imports,
    usersList,
    inquiriesList,
    redirects,
    articles,
    analytics,
  ] = await Promise.all([
    db.select().from(schema.properties).orderBy(desc(schema.properties.updatedAt)),
    db.select().from(schema.moderationReports).orderBy(desc(schema.moderationReports.createdAt)),
    db.select().from(schema.verificationRequests).orderBy(desc(schema.verificationRequests.createdAt)),
    db.select().from(schema.adPlacements),
    db.select().from(schema.platformSettings),
    db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(60),
    db.select().from(schema.dataImports).orderBy(desc(schema.dataImports.createdAt)).limit(25),
    db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        role: schema.users.role,
        isActive: schema.users.isActive,
        verificationStatus: schema.users.verificationStatus,
        suspendedReason: schema.users.suspendedReason,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .orderBy(desc(schema.users.createdAt)),
    db.select().from(schema.inquiries).orderBy(desc(schema.inquiries.createdAt)).limit(50),
    db.select().from(schema.seoRedirects).orderBy(desc(schema.seoRedirects.createdAt)),
    db.select().from(schema.articles).orderBy(desc(schema.articles.publishedAt)),
    db.select().from(schema.analyticsEvents).orderBy(desc(schema.analyticsEvents.createdAt)).limit(100),
  ]);

  return NextResponse.json({
    properties: allProps,
    reports,
    verifications,
    adPlacements,
    settings,
    auditLogs,
    imports,
    users: usersList,
    inquiries: inquiriesList,
    redirects,
    articles,
    analyticsCount: analytics.length,
    userCount: usersList.length,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:overview")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const db = await getDb();
    const correlationId = newId("cor");

    if (body.action === "moderate_property") {
      if (!hasPermission(user.roles, "admin:moderation") && !hasPermission(user.roles, "admin:verify")) {
        return NextResponse.json({ error: "Missing moderation permission" }, { status: 403 });
      }
      const { propertyId, status, verificationStatus, reason } = body;
      const existing = await db
        .select()
        .from(schema.properties)
        .where(eq(schema.properties.id, propertyId))
        .limit(1);
      if (existing.length === 0) {
        return NextResponse.json({ error: "Property not found" }, { status: 404 });
      }

      const updates: Partial<typeof schema.properties.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (
        status &&
        ["draft", "pending_review", "published", "rejected", "expired", "suspended", "archived"].includes(
          status
        )
      ) {
        updates.status = status;
      }
      if (
        verificationStatus &&
        ["unverified", "pending", "verified", "rejected"].includes(verificationStatus)
      ) {
        updates.verificationStatus = verificationStatus;
      }

      await db
        .update(schema.properties)
        .set(updates)
        .where(eq(schema.properties.id, propertyId));

      await db.insert(schema.notifications).values({
        id: newId("notif"),
        userId: existing[0].ownerId,
        category: "moderation",
        title: `Listing "${existing[0].title}" updated`,
        body: `Status: ${updates.status || existing[0].status}, Verification: ${
          updates.verificationStatus || existing[0].verificationStatus
        }${reason ? ` — Note: ${reason}` : ""}`,
        actionUrl: "/owner",
      });

      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "admin_moderated_property",
        entityType: "property",
        entityId: propertyId,
        beforeValue: JSON.stringify({
          status: existing[0].status,
          verificationStatus: existing[0].verificationStatus,
        }),
        afterValue: JSON.stringify(updates),
        reason: reason || "Moderation review",
        correlationId,
        result: "success",
      });

      revalidatePath("/");
      revalidatePath("/search");
      revalidatePath("/ahmedabad");
      revalidatePath(`/property/${existing[0].slug}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_property") {
      if (!hasPermission(user.roles, "admin:moderation")) {
        return NextResponse.json({ error: "Missing moderation permission" }, { status: 403 });
      }
      const {
        propertyId,
        title,
        minRent,
        maxRent,
        securityDeposit,
        availableBeds,
        totalBeds,
        propertyType,
        genderPolicy,
        status,
        verificationStatus,
        contactConsent,
        contactPhone,
        images,
      } = body;
      if (!propertyId) {
        return NextResponse.json({ error: "Missing propertyId" }, { status: 400 });
      }
      const existing = await db
        .select()
        .from(schema.properties)
        .where(eq(schema.properties.id, propertyId))
        .limit(1);
      if (existing.length === 0) {
        return NextResponse.json({ error: "Property not found" }, { status: 404 });
      }

      const updates: Partial<typeof schema.properties.$inferInsert> = {
        updatedAt: new Date(),
        lastConfirmedAt: new Date(),
      };
      if (typeof title === "string" && title.trim().length >= 3) {
        updates.title = title.trim();
      }
      if (typeof minRent === "number" && minRent >= 0) {
        updates.minRent = minRent;
      }
      if (typeof maxRent === "number" && maxRent >= 0) {
        updates.maxRent = Math.max(maxRent, updates.minRent ?? existing[0].minRent);
      }
      if (typeof securityDeposit === "number" && securityDeposit >= 0) {
        updates.securityDeposit = securityDeposit;
      }
      if (typeof availableBeds === "number" && availableBeds >= 0) {
        updates.availableBeds = availableBeds;
      }
      if (typeof totalBeds === "number" && totalBeds >= 0) {
        updates.totalBeds = totalBeds;
      }
      if (
        typeof propertyType === "string" &&
        ["pg", "hostel", "coliving", "private_room", "shared_apartment"].includes(propertyType)
      ) {
        updates.propertyType = propertyType;
      }
      if (
        typeof genderPolicy === "string" &&
        ["boys", "girls", "unisex"].includes(genderPolicy)
      ) {
        updates.genderPolicy = genderPolicy;
      }
      if (
        typeof status === "string" &&
        ["draft", "pending_review", "published", "rejected", "expired", "suspended", "archived"].includes(status)
      ) {
        updates.status = status;
      }
      if (
        typeof verificationStatus === "string" &&
        ["unverified", "pending", "verified", "rejected"].includes(verificationStatus)
      ) {
        updates.verificationStatus = verificationStatus;
      }
      if (typeof contactConsent === "boolean") {
        updates.contactConsent = contactConsent;
      }
      if (typeof contactPhone === "string") {
        updates.contactPhone = contactPhone.trim() || null;
      }
      if (Array.isArray(images)) {
        const cleanImgs = images
          .filter(
            (u: unknown): u is string =>
              typeof u === "string" &&
              (u.startsWith("/uploads/") || u.startsWith("https://"))
          )
          .slice(0, 10);
        updates.images = JSON.stringify(cleanImgs);
      }

      await db
        .update(schema.properties)
        .set(updates)
        .where(eq(schema.properties.id, propertyId));

      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "admin_updated_property",
        entityType: "property",
        entityId: propertyId,
        afterValue: JSON.stringify({ status: updates.status, verificationStatus: updates.verificationStatus }),
        correlationId,
        result: "success",
      });

      revalidatePath("/");
      revalidatePath("/search");
      revalidatePath("/ahmedabad");
      revalidatePath(`/property/${existing[0].slug}`);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "delete_property") {
      if (!hasPermission(user.roles, "admin:moderation")) {
        return NextResponse.json({ error: "Missing moderation permission" }, { status: 403 });
      }
      const { propertyId } = body;
      if (!propertyId) {
        return NextResponse.json({ error: "Missing propertyId" }, { status: 400 });
      }
      const existing = await db
        .select({ id: schema.properties.id, slug: schema.properties.slug, title: schema.properties.title })
        .from(schema.properties)
        .where(eq(schema.properties.id, propertyId))
        .limit(1);
      if (existing.length === 0) {
        return NextResponse.json({ error: "Property not found" }, { status: 404 });
      }

      await db.delete(schema.properties).where(eq(schema.properties.id, propertyId));
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "admin_deleted_property",
        entityType: "property",
        entityId: propertyId,
        reason: `Deleted "${existing[0].title}"`,
        correlationId,
        result: "success",
      });

      revalidatePath("/");
      revalidatePath("/search");
      revalidatePath("/ahmedabad");
      return NextResponse.json({ ok: true });
    }

    if (body.action === "suspend_user" || body.action === "restore_user") {
      if (!hasPermission(user.roles, "admin:users")) {
        return NextResponse.json({ error: "Missing user admin permission" }, { status: 403 });
      }
      const { userId, reason } = body;
      if (!userId || userId === user.id) {
        return NextResponse.json({ error: "Cannot suspend your own account" }, { status: 400 });
      }
      const isSuspending = body.action === "suspend_user";
      if (isSuspending && (!reason || String(reason).trim().length < 5)) {
        return NextResponse.json(
          { error: "Mandatory reason (min 5 chars) required for suspension." },
          { status: 400 }
        );
      }

      await db
        .update(schema.users)
        .set({
          isActive: !isSuspending,
          suspendedReason: isSuspending ? String(reason).trim() : null,
          suspendedAt: isSuspending ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, userId));

      if (isSuspending) {
        await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
      }

      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: body.action,
        entityType: "user",
        entityId: userId,
        reason: reason || "Account restored",
        correlationId,
        result: "success",
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "assign_role") {
      if (!hasPermission(user.roles, "admin:roles")) {
        return NextResponse.json({ error: "Super admin required" }, { status: 403 });
      }
      const { userId, role } = body;
      const allowed = [
        "seeker",
        "roommate_seeker",
        "owner",
        "property_manager",
        "support_admin",
        "moderator",
        "verification_admin",
        "super_admin",
      ];
      if (!userId || !allowed.includes(role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      await db
        .insert(schema.userRoles)
        .values({ userId, role, assignedBy: user.id })
        .onConflictDoNothing();
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "role_assigned",
        entityType: "user",
        entityId: userId,
        afterValue: JSON.stringify({ role }),
        correlationId,
        result: "success",
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "resolve_report") {
      const { reportId, status, resolutionNotes } = body;
      await db
        .update(schema.moderationReports)
        .set({
          status: ["open", "investigating", "resolved", "dismissed"].includes(status)
            ? status
            : "resolved",
          resolutionNotes: resolutionNotes || "",
          resolvedAt: new Date(),
        })
        .where(eq(schema.moderationReports.id, reportId));
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "report_resolved",
        entityType: "moderation_report",
        entityId: reportId,
        afterValue: JSON.stringify({ status }),
        reason: resolutionNotes || "Reviewed",
        correlationId,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "create_redirect") {
      if (!hasPermission(user.roles, "admin:seo")) {
        return NextResponse.json({ error: "Missing SEO permission" }, { status: 403 });
      }
      const { sourcePath, targetPath } = body;
      if (
        typeof sourcePath !== "string" ||
        typeof targetPath !== "string" ||
        !sourcePath.startsWith("/") ||
        !targetPath.startsWith("/") ||
        sourcePath === targetPath
      ) {
        return NextResponse.json(
          { error: "Source and target must be distinct relative paths starting with /" },
          { status: 400 }
        );
      }
      await db.insert(schema.seoRedirects).values({
        id: newId("red"),
        sourcePath: sourcePath.trim(),
        targetPath: targetPath.trim(),
        statusCode: 301,
        isActive: true,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "create_article") {
      if (!hasPermission(user.roles, "admin:seo")) {
        return NextResponse.json({ error: "Missing content permission" }, { status: 403 });
      }
      const { title, excerpt, content, category, isPublished } = body;
      if (!title || !excerpt || !content) {
        return NextResponse.json({ error: "Title, excerpt and content required" }, { status: 400 });
      }
      const id = newId("art");
      await db.insert(schema.articles).values({
        id,
        slug: `${slugify(title)}-${id.slice(-4)}`,
        title: String(title).trim(),
        excerpt: String(excerpt).trim(),
        content: String(content).trim(),
        category: category || "guide",
        citySlug: "ahmedabad",
        readingTimeMins: Math.max(2, Math.ceil(String(content).split(/\s+/).length / 180)),
        isPublished: Boolean(isPublished),
      });
      return NextResponse.json({ ok: true, id });
    }

    if (body.action === "toggle_ads_global") {
      if (!hasPermission(user.roles, "admin:ads")) {
        return NextResponse.json({ error: "Missing ads permission" }, { status: 403 });
      }
      const enabled = Boolean(body.enabled);
      await db
        .insert(schema.platformSettings)
        .values({ key: "ads_global_enabled", value: String(enabled), updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.platformSettings.key,
          set: { value: String(enabled), updatedAt: new Date() },
        });
      if (typeof body.publisherId === "string") {
        const cleanPub = body.publisherId.trim();
        if (cleanPub && !/^ca-pub-\d{16}$/.test(cleanPub)) {
          return NextResponse.json(
            { error: "Publisher ID must match ca-pub-XXXXXXXXXXXXXXXX format" },
            { status: 400 }
          );
        }
        await db
          .insert(schema.platformSettings)
          .values({
            key: "adsense_publisher_id",
            value: cleanPub,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: schema.platformSettings.key,
            set: { value: cleanPub, updatedAt: new Date() },
          });
      }
      await db.insert(schema.auditLogs).values({
        id: newId("aud"),
        actorId: user.id,
        actorRole: user.role,
        action: "admin_updated_ads_config",
        entityType: "platform_settings",
        entityId: "ads_global_enabled",
        afterValue: JSON.stringify({ enabled }),
        correlationId,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "toggle_ad_slot") {
      if (!hasPermission(user.roles, "admin:ads")) {
        return NextResponse.json({ error: "Missing ads permission" }, { status: 403 });
      }
      await db
        .update(schema.adPlacements)
        .set({
          isEnabled: Boolean(body.isEnabled),
          adUnitId: typeof body.adUnitId === "string" ? body.adUnitId.trim() : undefined,
          updatedAt: new Date(),
        })
        .where(eq(schema.adPlacements.id, body.slotId));
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Admin moderation error:", error);
    return NextResponse.json({ error: "Admin action failed" }, { status: 500 });
  }
}
