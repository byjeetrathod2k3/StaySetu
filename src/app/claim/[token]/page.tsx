import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureOwnerClaimTokensTable } from "@/lib/owner-claim-db";
import { hashToken } from "@/lib/crypto";
import { maskPhone } from "@/lib/phone";
import { ClaimPropertyClient } from "@/components/auth/ClaimPropertyClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Claim Your PG Listing",
  robots: { index: false, follow: false },
};

function parseImageCount(raw: string | null | undefined): number {
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function isTokenExpired(expiresAt: Date | string): boolean {
  return new Date(expiresAt).getTime() < Date.now();
}

export default async function ClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams?: Promise<{ next?: string }>;
}) {
  const { token } = await params;
  const sp = searchParams ? await searchParams : {};
  const rawNext = sp.next?.trim() || "";
  const safeNext =
    rawNext.startsWith("/owner") && !rawNext.startsWith("//") ? rawNext : undefined;

  if (!token || token.length < 16 || token.length > 128) {
    return (
      <ClaimPropertyClient
        token={token || ""}
        valid={false}
        reason="This invite link is invalid or incomplete."
      />
    );
  }

  const db = await getDb();
  await ensureOwnerClaimTokensTable(db);
  const tokenHash = hashToken(token);
  const rows = await db
    .select()
    .from(schema.ownerClaimTokens)
    .where(eq(schema.ownerClaimTokens.tokenHash, tokenHash))
    .limit(1);

  if (rows.length === 0) {
    return (
      <ClaimPropertyClient
        token={token}
        valid={false}
        reason="This invite link was not found. Please request a fresh link from StaySetu."
      />
    );
  }

  const tok = rows[0];
  if (tok.status === "claimed") {
    const currentUser = await getCurrentUser();
    if (currentUser && currentUser.id === tok.claimedByUserId) {
      redirect(
        safeNext || `/owner?claimed=${encodeURIComponent(tok.propertyId)}&tab=photos`
      );
    }
  }
  if (tok.status === "revoked" || tok.attempts >= 5) {
    return (
      <ClaimPropertyClient
        token={token}
        valid={false}
        reason="This invite link is no longer active. Please request a new link from StaySetu."
      />
    );
  }
  if (isTokenExpired(tok.expiresAt)) {
    return (
      <ClaimPropertyClient
        token={token}
        valid={false}
        reason="This invite link has expired. Please request a fresh link from StaySetu."
      />
    );
  }

  const propRows = await db
    .select({
      id: schema.properties.id,
      title: schema.properties.title,
      slug: schema.properties.slug,
      addressLine: schema.properties.addressLine,
      images: schema.properties.images,
    })
    .from(schema.properties)
    .where(eq(schema.properties.id, tok.propertyId))
    .limit(1);

  if (propRows.length === 0) {
    return (
      <ClaimPropertyClient
        token={token}
        valid={false}
        reason="The PG listing for this link could not be found."
      />
    );
  }

  const prop = propRows[0];
  return (
    <ClaimPropertyClient
      token={token}
      valid={true}
      nextUrl={safeNext}
      maskedPhone={maskPhone(tok.phoneNormalized)}
      property={{
        id: prop.id,
        title: prop.title,
        slug: prop.slug,
        addressLine: prop.addressLine,
        imagesCount: parseImageCount(prop.images),
      }}
    />
  );
}
