import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getRoommateProfiles } from "@/lib/queries";
import { newId } from "@/lib/crypto";

export async function GET() {
  const profiles = await getRoommateProfiles();
  return NextResponse.json({ items: profiles });
}

const roommateSchema = z.object({
  listingMode: z.enum(["room_wanted", "room_available"]),
  headline: z.string().trim().min(10).max(160),
  bio: z.string().trim().min(15).max(800),
  occupationType: z.enum(["student", "working_professional", "freelancer"]),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
  preferredLocalities: z.array(z.string()).min(1).max(6),
  budgetMin: z.number().int().min(1500).max(100000),
  budgetMax: z.number().int().min(1500).max(150000),
  preferredAccommodation: z.string().default("shared_apartment"),
  foodPreference: z.enum(["veg", "non_veg", "eggetarian", "vegan", "no_preference"]),
  smokingPreference: z.enum(["non_smoker", "outside_only", "okay"]),
  sleepSchedule: z.enum(["early_bird", "night_owl", "flexible"]),
  cleanlinessLevel: z.number().int().min(1).max(5),
  wfhFrequency: z.enum(["never", "sometimes", "always"]),
  openToTeamUp: z.boolean().default(true),
  isVisible: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = roommateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile details", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db
      .select({ id: schema.roommateProfiles.id })
      .from(schema.roommateProfiles)
      .where(eq(schema.roommateProfiles.userId, user.id))
      .limit(1);

    const payload = {
      listingMode: parsed.data.listingMode,
      headline: parsed.data.headline,
      bio: parsed.data.bio,
      occupationType: parsed.data.occupationType,
      gender: parsed.data.gender,
      preferredLocalities: JSON.stringify(parsed.data.preferredLocalities),
      budgetMin: parsed.data.budgetMin,
      budgetMax: parsed.data.budgetMax,
      preferredAccommodation: parsed.data.preferredAccommodation,
      foodPreference: parsed.data.foodPreference,
      smokingPreference: parsed.data.smokingPreference,
      sleepSchedule: parsed.data.sleepSchedule,
      cleanlinessLevel: parsed.data.cleanlinessLevel,
      wfhFrequency: parsed.data.wfhFrequency,
      openToTeamUp: parsed.data.openToTeamUp,
      isVisible: parsed.data.isVisible,
      isDemo: false,
      status: "published",
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db
        .update(schema.roommateProfiles)
        .set(payload)
        .where(eq(schema.roommateProfiles.id, existing[0].id));
      return NextResponse.json({ ok: true, id: existing[0].id });
    }

    const [firstCity] = await db.select({ id: schema.cities.id }).from(schema.cities).limit(1);
    const cityId = firstCity?.id || "city_ahmedabad";
    if (!firstCity) {
      await db
        .insert(schema.cities)
        .values({
          id: "city_ahmedabad",
          slug: "ahmedabad",
          name: "Ahmedabad",
          state: "Gujarat",
          lat: 23.0225,
          lng: 72.5714,
          isActive: true,
        })
        .onConflictDoNothing();
    }

    const id = newId("rm");
    await db.insert(schema.roommateProfiles).values({
      id,
      userId: user.id,
      cityId,
      ...payload,
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    console.error("Roommate save error:", error);
    return NextResponse.json({ error: "Failed to save roommate profile" }, { status: 500 });
  }
}
