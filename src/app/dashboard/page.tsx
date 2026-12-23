import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getAllLocalities, searchProperties } from "@/lib/queries";
import { computeProfileCompletion } from "@/app/api/user/profile/route";
import { UserDashboardClient } from "@/components/dashboard/UserDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login");
  }

  const db = await getDb();
  const [userRows, savedSearches, inquiries, localities, recProps] =
    await Promise.all([
      db.select().from(schema.users).where(eq(schema.users.id, session.id)).limit(1),
      db
        .select()
        .from(schema.savedSearches)
        .where(eq(schema.savedSearches.userId, session.id)),
      db
        .select()
        .from(schema.inquiries)
        .where(eq(schema.inquiries.senderId, session.id))
        .orderBy(desc(schema.inquiries.createdAt)),
      getAllLocalities(),
      searchProperties({ limit: 3 }),
    ]);

  const u = userRows[0];
  if (!u) redirect("/login");

  return (
    <UserDashboardClient
      user={{
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        roles: session.roles,
        occupation: u.occupation,
        bio: u.bio,
        preferredLanguage: u.preferredLanguage,
        currentCity: u.currentCity,
        preferredLocalities: JSON.parse(u.preferredLocalities || "[]"),
        monthlyBudget: u.monthlyBudget,
        moveInDate: u.moveInDate,
        profileVisibility: u.profileVisibility,
        contactDisclosure: u.contactDisclosure,
        verificationStatus: u.verificationStatus,
        avatarUrl: u.avatarUrl,
        completion: computeProfileCompletion(u),
      }}
      savedSearches={savedSearches.map((s) => ({
        id: s.id,
        name: s.name,
        queryParams: s.queryParams,
      }))}
      inquiries={inquiries.map((i) => ({
        id: i.id,
        message: i.message,
        status: i.status,
        createdAt: i.createdAt.toISOString(),
      }))}
      recommendedProps={recProps.items}
      localities={localities.map((l) => ({ slug: l.slug, name: l.name }))}
    />
  );
}
