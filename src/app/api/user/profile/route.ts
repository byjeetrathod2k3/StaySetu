import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export function computeProfileCompletion(u: {
  name: string;
  email: string;
  phone: string | null;
  occupation: string | null;
  bio: string | null;
  currentCity: string | null;
  preferredLocalities: string;
  monthlyBudget: number | null;
  moveInDate: string | null;
  avatarUrl: string | null;
}): number {
  let score = 20; // name + email
  if (u.phone) score += 10;
  if (u.occupation) score += 10;
  if (u.bio && u.bio.length >= 15) score += 15;
  if (u.currentCity) score += 5;
  const locs: string[] = JSON.parse(u.preferredLocalities || "[]");
  if (locs.length > 0) score += 15;
  if (u.monthlyBudget) score += 10;
  if (u.moveInDate) score += 10;
  if (u.avatarUrl) score += 5;
  return Math.min(100, score);
}

export async function GET() {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, session.id))
    .limit(1);

  if (rows.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const u = rows[0];
  return NextResponse.json({
    profile: {
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
      occupation: u.occupation,
      bio: u.bio,
      preferredLanguage: u.preferredLanguage,
      currentCity: u.currentCity,
      preferredLocalities: JSON.parse(u.preferredLocalities || "[]"),
      monthlyBudget: u.monthlyBudget,
      moveInDate: u.moveInDate,
      profileVisibility: u.profileVisibility,
      contactDisclosure: u.contactDisclosure,
      notificationPrefs: JSON.parse(u.notificationPrefs || "{}"),
      verificationStatus: u.verificationStatus,
      roles: session.roles,
      completion: computeProfileCompletion(u),
    },
  });
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  occupation: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(600).nullable().optional(),
  preferredLanguage: z.enum(["en", "gu", "hi"]).optional(),
  currentCity: z.string().trim().max(60).nullable().optional(),
  preferredLocalities: z.array(z.string()).max(10).optional(),
  monthlyBudget: z.number().int().min(1000).max(200000).nullable().optional(),
  moveInDate: z.string().trim().max(30).nullable().optional(),
  profileVisibility: z.enum(["public", "registered", "private"]).optional(),
  contactDisclosure: z.boolean().optional(),
  notificationPrefs: z
    .object({
      inquiries: z.boolean(),
      availability: z.boolean(),
      security: z.boolean(),
      moderation: z.boolean(),
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = updateProfileSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile fields", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updates: Partial<typeof schema.users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (d.name !== undefined) updates.name = d.name;
    if (d.phone !== undefined) updates.phone = d.phone;
    if (d.avatarUrl !== undefined) updates.avatarUrl = d.avatarUrl;
    if (d.occupation !== undefined) updates.occupation = d.occupation;
    if (d.bio !== undefined) updates.bio = d.bio;
    if (d.preferredLanguage !== undefined) updates.preferredLanguage = d.preferredLanguage;
    if (d.currentCity !== undefined) updates.currentCity = d.currentCity;
    if (d.preferredLocalities !== undefined)
      updates.preferredLocalities = JSON.stringify(d.preferredLocalities);
    if (d.monthlyBudget !== undefined) updates.monthlyBudget = d.monthlyBudget;
    if (d.moveInDate !== undefined) updates.moveInDate = d.moveInDate;
    if (d.profileVisibility !== undefined) updates.profileVisibility = d.profileVisibility;
    if (d.contactDisclosure !== undefined) updates.contactDisclosure = d.contactDisclosure;
    if (d.notificationPrefs !== undefined)
      updates.notificationPrefs = JSON.stringify(d.notificationPrefs);

    const db = await getDb();
    await db.update(schema.users).set(updates).where(eq(schema.users.id, session.id));

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
