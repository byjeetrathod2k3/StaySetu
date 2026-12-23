import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { Heart } from "lucide-react";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { searchProperties } from "@/lib/queries";
import { PropertyCard } from "@/components/property/PropertyCard";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Properties",
  robots: { index: false, follow: false },
};

export default async function SavedPropertiesPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Sign in to view saved properties"
          description="Create a free account or sign in to bookmark PGs, hostels, and shared flats across devices."
          action={
            <Link href="/login?next=/saved">
              <Button>Sign in</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const db = await getDb();
  const favRows = await db
    .select({ propertyId: schema.favorites.propertyId })
    .from(schema.favorites)
    .where(eq(schema.favorites.userId, user.id));

  const favIds = new Set(favRows.map((f) => f.propertyId));
  const allProps = await searchProperties({ limit: 48 });
  const savedProps = allProps.items.filter((p) => favIds.has(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-[#1c1917]">
        Saved Properties ({savedProps.length})
      </h1>
      <p className="mt-1 text-sm text-[#57534e]">
        Your bookmarked stays in Ahmedabad.
      </p>

      {savedProps.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="No saved properties yet"
            description="Tap the heart icon on any PG, hostel, or room to save it here."
            action={
              <Link href="/search">
                <Button>Explore Stays</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedProps.map((prop) => (
            <PropertyCard key={prop.id} property={prop} />
          ))}
        </div>
      )}
    </div>
  );
}
