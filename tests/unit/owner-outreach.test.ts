import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import {
  buildOwnerOutreachMessage,
  buildWhatsAppUrl,
  buildWhatsAppWebUrl,
  buildWhatsAppAppUrl,
  maskPhone,
  normalizeIndianPhone,
  toWhatsAppE164,
} from "@/lib/phone";
import { generateToken, hashPassword, hashToken, newId } from "@/lib/crypto";
import { getDb, schema } from "@/db";
import { ensureOwnerClaimTokensTable } from "@/lib/owner-claim-db";

describe("Owner Outreach Phone & WhatsApp Helpers", () => {
  it("normalizes Indian phone formats to 10 digits", () => {
    expect(normalizeIndianPhone("+91 98765 43210")).toBe("9876543210");
    expect(normalizeIndianPhone("09876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("98765-43210")).toBe("9876543210");
    expect(normalizeIndianPhone("9876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("12345")).toBeNull();
    expect(normalizeIndianPhone(null)).toBeNull();
  });

  it("formats WhatsApp E.164 and masks phone safely", () => {
    expect(toWhatsAppE164("9876543210")).toBe("919876543210");
    expect(maskPhone("+91 98765 43210")).toBe("+91 ******3210");
    expect(maskPhone("invalid")).toBe("******");
  });

  it("builds WhatsApp outreach message and wa.me URL with claim link", () => {
    const claimUrl = "https://staysetu.in/claim/abc123def456";
    const msg = buildOwnerOutreachMessage({
      pgTitle: "Shreeji Boys PG",
      localityName: "Navrangpura",
      claimUrl,
    });
    expect(msg).toContain("Shreeji Boys PG");
    expect(msg).toContain("Navrangpura");
    expect(msg).toContain(claimUrl);
    expect(msg).toContain("Exterior, Room, Bathroom & Common Area");

    const waUrl = buildWhatsAppUrl({ phone: "+91 98765 43210", message: msg });
    expect(waUrl).not.toBeNull();
    expect(waUrl).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(waUrl).toContain(encodeURIComponent(claimUrl));

    const waWebUrl = buildWhatsAppWebUrl({ phone: "+91 98765 43210", message: msg });
    expect(waWebUrl).not.toBeNull();
    expect(waWebUrl).toMatch(/^https:\/\/web\.whatsapp\.com\/send\?phone=919876543210&text=/);
    expect(waWebUrl).toContain(encodeURIComponent(claimUrl));

    const waAppUrl = buildWhatsAppAppUrl({ phone: "+91 98765 43210", message: msg });
    expect(waAppUrl).not.toBeNull();
    expect(waAppUrl).toMatch(/^whatsapp:\/\/send\?phone=919876543210&text=/);
    expect(waAppUrl).toContain(encodeURIComponent(claimUrl));
  });

  it("hashes claim tokens deterministically without storing raw tokens", () => {
    const raw = generateToken(24);
    expect(raw.length).toBe(48);
    const h1 = hashToken(raw);
    const h2 = hashToken(raw);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);
  });

  it("persists full PG details, contact info, and owner claim token end-to-end in Postgres", async () => {
    const db = await getDb();
    await ensureOwnerClaimTokensTable(db);

    const [loc] = await db.select().from(schema.localities).limit(1);
    const [adminUser] = await db.select().from(schema.users).limit(1);
    expect(loc).toBeDefined();
    expect(adminUser).toBeDefined();

    const propId = newId("prop");
    const phone = "9876501234";
    await db.insert(schema.properties).values({
      id: propId,
      slug: `test-pg-${propId}`,
      ownerId: adminUser.id,
      cityId: loc.cityId,
      localityId: loc.id,
      title: "Test Residency PG",
      description: "Clean furnished PG near metro station with WiFi and meals.",
      propertyType: "pg",
      genderPolicy: "boys",
      addressLine: "12 Commerce Six Road, Navrangpura",
      pinCode: "380009",
      lat: loc.lat,
      lng: loc.lng,
      minRent: 7500,
      maxRent: 12000,
      securityDeposit: 7500,
      electricityCharges: "Extra as per meter",
      furnishedStatus: "fully_furnished",
      curfewTime: "11:00 PM",
      contactConsent: false,
      contactPhone: phone,
      whatsappNumber: phone,
      contactEmail: "owner.test@staysetu.in",
      totalBeds: 12,
      availableBeds: 4,
      status: "pending_review",
    });

    const rtId = newId("rt");
    await db.insert(schema.roomTypes).values({
      id: rtId,
      propertyId: propId,
      name: "Double Sharing AC",
      sharingCapacity: 2,
      isAc: true,
      attachedBathroom: true,
      monthlyRent: 7500,
      securityDeposit: 7500,
      totalBeds: 12,
      availableBeds: 4,
    });

    const rawToken = generateToken(24);
    const tokenHash = hashToken(rawToken);
    const tokId = newId("clm");
    await db.insert(schema.ownerClaimTokens).values({
      id: tokId,
      propertyId: propId,
      tokenHash,
      phoneNormalized: phone,
      createdBy: adminUser.id,
      status: "sent",
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    const [savedProp] = await db
      .select()
      .from(schema.properties)
      .where(eq(schema.properties.id, propId))
      .limit(1);
    expect(savedProp.cityId).toBe(loc.cityId);
    expect(savedProp.maxRent).toBe(12000);
    expect(savedProp.contactPhone).toBe(phone);
    expect(savedProp.whatsappNumber).toBe(phone);
    expect(savedProp.contactEmail).toBe("owner.test@staysetu.in");
    expect(savedProp.contactConsent).toBe(false);

    const [savedToken] = await db
      .select()
      .from(schema.ownerClaimTokens)
      .where(eq(schema.ownerClaimTokens.tokenHash, tokenHash))
      .limit(1);
    expect(savedToken.id).toBe(tokId);
    expect(savedToken.phoneNormalized).toBe(phone);

    // Clean up test rows
    await db.delete(schema.ownerClaimTokens).where(eq(schema.ownerClaimTokens.id, tokId));
    await db.delete(schema.properties).where(eq(schema.properties.id, propId));
    expect(hashPassword("TestPass@123")).toContain(":");
  });
});
