import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { generateToken, hashPassword, newId } from "@/lib/crypto";
import { normalizeIndianPhone } from "@/lib/phone";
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
        ownerId,
        newOwner,
        title,
        description,
        localityId,
        addressLine,
        pinCode,
        minRent,
        maxRent,
        securityDeposit,
        availableBeds,
        totalBeds,
        propertyType,
        genderPolicy,
        listingBy,
        furnishedStatus,
        electricityCharges,
        foodIncluded,
        foodType,
        mealDetails,
        curfewTime,
        visitorPolicy,
        status,
        verificationStatus,
        contactConsent,
        contactPhone,
        whatsappNumber,
        contactEmail,
        amenityIds,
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
      if (typeof description === "string" && description.trim().length >= 10) {
        updates.description = description.trim();
      }
      if (typeof localityId === "string" && localityId.trim().length > 0) {
        const locCheck = await db
          .select({ id: schema.localities.id })
          .from(schema.localities)
          .where(eq(schema.localities.id, localityId.trim()))
          .limit(1);
        if (locCheck.length === 0) {
          return NextResponse.json({ error: "Invalid locality selected" }, { status: 400 });
        }
        updates.localityId = localityId.trim();
      }
      if (typeof addressLine === "string" && addressLine.trim().length >= 3) {
        updates.addressLine = addressLine.trim();
      }
      if (typeof pinCode === "string" && pinCode.trim().length > 0) {
        if (!/^\d{6}$/.test(pinCode.trim())) {
          return NextResponse.json({ error: "PIN code must be 6 digits" }, { status: 400 });
        }
        updates.pinCode = pinCode.trim();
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
      if (typeof totalBeds === "number" && totalBeds >= 0) {
        updates.totalBeds = totalBeds;
      }
      if (typeof availableBeds === "number" && availableBeds >= 0) {
        const cap = updates.totalBeds ?? existing[0].totalBeds;
        if (cap > 0 && availableBeds > cap) {
          return NextResponse.json(
            { error: "Available beds cannot exceed total beds" },
            { status: 400 }
          );
        }
        updates.availableBeds = availableBeds;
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
      if (typeof listingBy === "string" && ["owner", "operator"].includes(listingBy)) {
        updates.listingBy = listingBy;
      }
      if (
        typeof furnishedStatus === "string" &&
        ["fully_furnished", "semi_furnished", "unfurnished"].includes(furnishedStatus)
      ) {
        updates.furnishedStatus = furnishedStatus;
      }
      if (typeof electricityCharges === "string") {
        updates.electricityCharges = electricityCharges.trim() || "Extra as per meter";
      }
      if (typeof foodIncluded === "boolean") {
        updates.foodIncluded = foodIncluded;
      }
      if (typeof foodType === "string" && ["veg_only", "veg_nonveg", "none"].includes(foodType)) {
        updates.foodType = foodType;
      }
      if (typeof mealDetails === "string") {
        updates.mealDetails = mealDetails.trim() || null;
      }
      if (typeof curfewTime === "string") {
        updates.curfewTime = curfewTime.trim() || "No curfew";
      }
      if (typeof visitorPolicy === "string") {
        updates.visitorPolicy = visitorPolicy.trim() || "Confirm with owner";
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
      if (typeof whatsappNumber === "string") {
        updates.whatsappNumber = whatsappNumber.trim() || null;
      }
      if (typeof contactEmail === "string") {
        const trimmedEmail = contactEmail.trim();
        if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
          return NextResponse.json({ error: "Invalid contact email format" }, { status: 400 });
        }
        updates.contactEmail = trimmedEmail || null;
      }
      let resolvedOwner: { id: string; name: string; email: string; phone: string | null; role: string } | null = null;
      if (newOwner && typeof newOwner === "object") {
        const ownerName = typeof newOwner.name === "string" ? newOwner.name.trim() : "";
        const ownerPhone = normalizeIndianPhone(
          typeof newOwner.phone === "string" ? newOwner.phone : ""
        );
        const ownerEmailRaw =
          typeof newOwner.email === "string" ? newOwner.email.trim().toLowerCase() : "";
        const businessName =
          typeof newOwner.businessName === "string" ? newOwner.businessName.trim() : "";

        if (ownerName.length < 2) {
          return NextResponse.json(
            { error: "New owner name must be at least 2 characters." },
            { status: 400 }
          );
        }
        if (!ownerPhone) {
          return NextResponse.json(
            { error: "New owner mobile number must be a valid 10-digit Indian number." },
            { status: 400 }
          );
        }
        if (ownerEmailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmailRaw)) {
          return NextResponse.json(
            { error: "Invalid new owner email format." },
            { status: 400 }
          );
        }

        const fallbackEmail = `owner.${ownerPhone}@phone.staysetu.local`;
        const targetEmail = ownerEmailRaw || fallbackEmail;
        const existingOwners = await db
          .select({
            id: schema.users.id,
            email: schema.users.email,
            name: schema.users.name,
            phone: schema.users.phone,
            role: schema.users.role,
          })
          .from(schema.users)
          .where(
            or(
              eq(schema.users.phone, ownerPhone),
              eq(schema.users.email, targetEmail),
              eq(schema.users.email, fallbackEmail)
            )
          )
          .limit(1);

        const now = new Date();
        if (existingOwners.length > 0) {
          const eo = existingOwners[0];
          const nextRole = eo.role === "seeker" ? "owner" : eo.role;
          await db
            .update(schema.users)
            .set({
              name: ownerName,
              phone: eo.phone || ownerPhone,
              role: nextRole,
              updatedAt: now,
            })
            .where(eq(schema.users.id, eo.id));
          await db
            .insert(schema.userRoles)
            .values({ userId: eo.id, role: "owner" })
            .onConflictDoNothing();
          resolvedOwner = {
            id: eo.id,
            name: ownerName,
            email: eo.email,
            phone: eo.phone || ownerPhone,
            role: nextRole,
          };
        } else {
          const newUserId = newId("usr");
          await db.insert(schema.users).values({
            id: newUserId,
            email: targetEmail,
            passwordHash: hashPassword(generateToken(24)),
            name: ownerName,
            phone: ownerPhone,
            role: "owner",
            isActive: true,
            dpdpConsentAt: now,
          });
          await db
            .insert(schema.userRoles)
            .values({ userId: newUserId, role: "owner" })
            .onConflictDoNothing();
          resolvedOwner = {
            id: newUserId,
            name: ownerName,
            email: targetEmail,
            phone: ownerPhone,
            role: "owner",
          };
        }

        const existingProf = await db
          .select({ id: schema.ownerProfiles.id })
          .from(schema.ownerProfiles)
          .where(eq(schema.ownerProfiles.userId, resolvedOwner.id))
          .limit(1);
        if (existingProf.length === 0) {
          await db.insert(schema.ownerProfiles).values({
            id: newId("own"),
            userId: resolvedOwner.id,
            ownerType: "individual",
            businessName: businessName || null,
            contactPhone: ownerPhone,
            whatsappNumber: ownerPhone,
            contactConsent: true,
          });
        } else if (businessName) {
          await db
            .update(schema.ownerProfiles)
            .set({ businessName })
            .where(eq(schema.ownerProfiles.userId, resolvedOwner.id));
        }

        updates.ownerId = resolvedOwner.id;
        if (!updates.contactPhone) updates.contactPhone = ownerPhone;
        if (!updates.whatsappNumber) updates.whatsappNumber = ownerPhone;
        if (!updates.contactEmail && ownerEmailRaw) updates.contactEmail = ownerEmailRaw;
      } else if (typeof ownerId === "string" && ownerId.trim().length > 0 && ownerId !== existing[0].ownerId) {
        const ownerCheck = await db
          .select({ id: schema.users.id })
          .from(schema.users)
          .where(eq(schema.users.id, ownerId.trim()))
          .limit(1);
        if (ownerCheck.length === 0) {
          return NextResponse.json({ error: "Selected owner user not found" }, { status: 404 });
        }
        updates.ownerId = ownerId.trim();
      }
      if (Array.isArray(images)) {
        const cleanImgs = images
          .filter(
            (u: unknown): u is string =>
              typeof u === "string" &&
              (u.startsWith("/uploads/") ||
                u.startsWith("/images/") ||
                u.startsWith("https://"))
          )
          .slice(0, 10);
        updates.images = JSON.stringify(cleanImgs);
      }

      await db
        .update(schema.properties)
        .set(updates)
        .where(eq(schema.properties.id, propertyId));

      if (updates.ownerId) {
        await db
          .update(schema.inquiries)
          .set({ recipientId: updates.ownerId })
          .where(eq(schema.inquiries.propertyId, propertyId));
      }

      if (Array.isArray(amenityIds)) {
        const validIds = amenityIds.filter(
          (id: unknown): id is string => typeof id === "string" && id.trim().length > 0
        );
        await db
          .delete(schema.propertyAmenities)
          .where(eq(schema.propertyAmenities.propertyId, propertyId));
        if (validIds.length > 0) {
          await db
            .insert(schema.propertyAmenities)
            .values(validIds.map((amenityId) => ({ propertyId, amenityId })))
            .onConflictDoNothing();
        }
      }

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
      return NextResponse.json({ ok: true, resolvedOwner });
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

const adminCreatePropertySchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(2000),
  propertyType: z.enum(["pg", "hostel", "coliving", "private_room", "shared_apartment"]),
  genderPolicy: z.enum(["boys", "girls", "unisex"]),
  localityId: z.string().min(1),
  addressLine: z.string().trim().min(5).max(240),
  pinCode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit PIN code required"),
  minRent: z.number().int().min(1000).max(100000),
  maxRent: z.number().int().min(1000).max(150000),
  securityDeposit: z.number().int().min(0).max(200000).default(0),
  electricityCharges: z.string().trim().max(120).optional(),
  foodIncluded: z.boolean().default(false),
  foodType: z.enum(["veg_only", "veg_nonveg", "none"]).default("veg_only"),
  mealDetails: z.string().trim().max(240).optional(),
  furnishedStatus: z
    .enum(["fully_furnished", "semi_furnished", "unfurnished"])
    .default("fully_furnished"),
  curfewTime: z.string().trim().max(60).default("No curfew"),
  visitorPolicy: z
    .string()
    .trim()
    .max(200)
    .default("Daytime visitors allowed in common area"),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (u) =>
            u.startsWith("/uploads/") ||
            u.startsWith("/images/") ||
            u.startsWith("https://"),
          "Invalid image URL"
        )
    )
    .max(10)
    .default([]),
  amenityIds: z.array(z.string()).default([]),
  availableBeds: z.number().int().min(0).max(500).default(1),
  totalBeds: z.number().int().min(1).max(500).default(1),
  contactConsent: z.boolean().default(true),
  contactPhone: z.string().trim().max(20).optional(),
  whatsappNumber: z.string().trim().max(20).optional(),
  status: z
    .enum(["draft", "pending_review", "published", "rejected", "suspended", "archived"])
    .default("published"),
  verificationStatus: z
    .enum(["unverified", "pending", "verified", "rejected"])
    .default("verified"),
  roomName: z.string().trim().min(2).max(80).default("Standard Sharing"),
  sharingCapacity: z.number().int().min(1).max(6).default(2),
  isAc: z.boolean().default(false),
  attachedBathroom: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.roles, "admin:moderation")) {
    return NextResponse.json({ error: "Admin moderation access required" }, { status: 403 });
  }

  try {
    const parsed = adminCreatePropertySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid property fields", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = await getDb();
    const locRows = await db
      .select()
      .from(schema.localities)
      .where(eq(schema.localities.id, d.localityId))
      .limit(1);

    if (locRows.length === 0) {
      return NextResponse.json({ error: "Invalid locality selected" }, { status: 400 });
    }
    const loc = locRows[0];

    await db
      .insert(schema.dataSources)
      .values({
        id: "src_owner_direct",
        name: "Direct Owner Submissions",
        sourceType: "owner_submission",
        license: "Owner Authorized",
        attribution: "Submitted directly by verified property owners.",
        isAuthorized: true,
      })
      .onConflictDoNothing();

    const id = newId("prop");
    const slug = `${slugify(d.title)}-${loc.slug}-${id.slice(-4)}`;
    const maxRent = Math.max(d.minRent, d.maxRent);
    const totalBeds = Math.max(d.totalBeds, d.availableBeds, 1);

    await db.insert(schema.properties).values({
      id,
      slug,
      ownerId: user.id,
      cityId: loc.cityId,
      localityId: loc.id,
      sourceId: "src_owner_direct",
      title: d.title,
      description: d.description,
      propertyType: d.propertyType,
      genderPolicy: d.genderPolicy,
      listingBy: "operator",
      addressLine: d.addressLine,
      pinCode: d.pinCode,
      lat: loc.lat + (Math.random() - 0.5) * 0.004,
      lng: loc.lng + (Math.random() - 0.5) * 0.004,
      minRent: d.minRent,
      maxRent,
      securityDeposit: d.securityDeposit,
      electricityCharges: d.electricityCharges || "Extra as per meter",
      foodIncluded: d.foodIncluded,
      foodType: d.foodIncluded ? d.foodType : "none",
      mealDetails: d.mealDetails || null,
      furnishedStatus: d.furnishedStatus,
      curfewTime: d.curfewTime,
      visitorPolicy: d.visitorPolicy,
      houseRules: JSON.stringify([]),
      images: JSON.stringify(d.images),
      contactConsent: d.contactConsent,
      contactPhone: d.contactConsent ? d.contactPhone || null : null,
      whatsappNumber: d.contactConsent ? d.whatsappNumber || d.contactPhone || null : null,
      totalBeds,
      availableBeds: d.availableBeds,
      status: d.status,
      verificationStatus: d.verificationStatus,
      isDemo: false,
    });

    await db.insert(schema.roomTypes).values({
      id: newId("rt"),
      propertyId: id,
      name: d.roomName,
      sharingCapacity: d.sharingCapacity,
      isAc: d.isAc,
      attachedBathroom: d.attachedBathroom,
      monthlyRent: d.minRent,
      securityDeposit: d.securityDeposit,
      totalBeds,
      availableBeds: d.availableBeds,
    });

    for (const amId of d.amenityIds) {
      await db
        .insert(schema.propertyAmenities)
        .values({ propertyId: id, amenityId: amId })
        .onConflictDoNothing();
    }

    const correlationId = newId("cor");
    await db.insert(schema.auditLogs).values({
      id: newId("aud"),
      actorId: user.id,
      actorRole: user.role,
      action: "admin_created_property",
      entityType: "property",
      entityId: id,
      afterValue: JSON.stringify({
        title: d.title,
        status: d.status,
        verificationStatus: d.verificationStatus,
      }),
      correlationId,
      result: "success",
    });

    revalidatePath("/");
    revalidatePath("/search");
    revalidatePath("/ahmedabad");
    revalidatePath(`/property/${slug}`);

    return NextResponse.json(
      {
        ok: true,
        property: {
          id,
          title: d.title,
          slug,
          localityName: loc.name,
          propertyType: d.propertyType,
          genderPolicy: d.genderPolicy,
          pinCode: d.pinCode,
          minRent: d.minRent,
          maxRent,
          securityDeposit: d.securityDeposit,
          availableBeds: d.availableBeds,
          totalBeds,
          contactConsent: d.contactConsent,
          contactPhone: d.contactConsent ? d.contactPhone || null : null,
          images: d.images,
          status: d.status,
          verificationStatus: d.verificationStatus,
          isDemo: false,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin create property error:", error);
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to create property: ${detail}` },
      { status: 500 }
    );
  }
}
