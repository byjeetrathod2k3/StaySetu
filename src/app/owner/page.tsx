import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { isOwnerRole } from "@/lib/rbac";
import { getAllAmenities, getAllLocalities } from "@/lib/queries";
import { OwnerPortalClient } from "@/components/owner/OwnerPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Portal",
  robots: { index: false, follow: false },
};

export default async function OwnerPortalPage({
  searchParams,
}: {
  searchParams?: Promise<{ claimed?: string; tab?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const user = await getCurrentUser();
  if (!user) {
    const nextTarget =
      sp.tab && ["properties", "create", "inquiries"].includes(sp.tab)
        ? `/owner?tab=${sp.tab}`
        : "/owner";
    redirect(`/login?next=${encodeURIComponent(nextTarget)}`);
  }
  if (!isOwnerRole(user.roles)) {
    redirect("/dashboard");
  }

  const initialClaimedPropertyId = sp.claimed || null;
  const initialTab =
    sp.tab === "inquiries" || sp.tab === "create" || sp.tab === "properties"
      ? sp.tab
      : undefined;

  const db = await getDb();
  const [myProps, myInquiries, cities, localities, amenities] = await Promise.all([
    db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.ownerId, user.id))
      .orderBy(desc(schema.properties.updatedAt)),
    db
      .select()
      .from(schema.inquiries)
      .where(eq(schema.inquiries.recipientId, user.id))
      .orderBy(desc(schema.inquiries.createdAt)),
    db.select().from(schema.cities),
    getAllLocalities(),
    getAllAmenities(),
  ]);

  return (
    <OwnerPortalClient
      userName={user.name}
      initialClaimedPropertyId={initialClaimedPropertyId}
      initialTab={initialTab}
      initialProperties={myProps.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        description: p.description,
        propertyType: p.propertyType,
        genderPolicy: p.genderPolicy,
        cityId: p.cityId,
        localityId: p.localityId,
        addressLine: p.addressLine,
        pinCode: p.pinCode,
        minRent: p.minRent,
        maxRent: p.maxRent,
        securityDeposit: p.securityDeposit,
        electricityCharges: p.electricityCharges || "Extra as per meter",
        foodIncluded: p.foodIncluded,
        foodType: p.foodType || "veg_only",
        furnishedStatus: p.furnishedStatus,
        curfewTime: p.curfewTime || "No curfew",
        availableBeds: p.availableBeds,
        totalBeds: p.totalBeds,
        contactConsent: p.contactConsent,
        contactPhone: p.contactPhone || "",
        whatsappNumber: p.whatsappNumber || "",
        contactEmail: p.contactEmail || "",
        status: p.status,
        verificationStatus: p.verificationStatus,
        viewsCount: p.viewsCount,
        images: (() => {
          try {
            const parsed = JSON.parse(p.images);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })(),
      }))}
      initialInquiries={myInquiries.map((i) => ({
        id: i.id,
        senderName: i.senderName,
        senderEmail: i.senderEmail,
        senderPhone: i.senderPhone,
        message: i.message,
        status: i.status,
        ownerReply: i.ownerReply,
      }))}
      cities={cities.map((c) => ({ id: c.id, name: c.name, state: c.state }))}
      localities={localities.map((l) => ({
        id: l.id,
        name: l.name,
        cityId: l.cityId,
        pinCodes: (() => {
          try {
            const parsed = JSON.parse(l.pinCodes);
            return Array.isArray(parsed) ? parsed.map(String) : [];
          } catch {
            return [];
          }
        })(),
      }))}
      amenities={amenities.map((a) => ({ id: a.id, name: a.name }))}
    />
  );
}
