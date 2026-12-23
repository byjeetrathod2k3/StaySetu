import { NextRequest, NextResponse } from "next/server";
import { searchProperties } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const data = await searchProperties({
    q: sp.get("q") || undefined,
    locality: sp.get("locality") || undefined,
    landmark: sp.get("landmark") || undefined,
    type: sp.get("type") || undefined,
    gender: sp.get("gender") || undefined,
    minRent: sp.get("minRent") ? Number(sp.get("minRent")) : undefined,
    maxRent: sp.get("maxRent") ? Number(sp.get("maxRent")) : undefined,
    maxDeposit: sp.get("maxDeposit") ? Number(sp.get("maxDeposit")) : undefined,
    food: sp.get("food") || undefined,
    furnished: sp.get("furnished") || undefined,
    amenities: sp.get("amenities") || undefined,
    sharing: sp.get("sharing") ? Number(sp.get("sharing")) : undefined,
    verifiedOnly: sp.get("verifiedOnly") === "true",
    ownerOnly: sp.get("ownerOnly") === "true",
    availableOnly: sp.get("availableOnly") === "true",
    sort: sp.get("sort") || undefined,
    page: sp.get("page") ? Number(sp.get("page")) : 1,
    limit: sp.get("limit") ? Number(sp.get("limit")) : 12,
  });

  return NextResponse.json(data);
}
