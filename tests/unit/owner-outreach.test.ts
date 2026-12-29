import { describe, expect, it } from "vitest";
import {
  buildOwnerOutreachMessage,
  buildWhatsAppUrl,
  buildWhatsAppWebUrl,
  maskPhone,
  normalizeIndianPhone,
  toWhatsAppE164,
} from "@/lib/phone";
import { generateToken, hashToken } from "@/lib/crypto";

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
  });

  it("hashes claim tokens deterministically without storing raw tokens", () => {
    const raw = generateToken(24);
    expect(raw.length).toBe(48);
    const h1 = hashToken(raw);
    const h2 = hashToken(raw);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);
  });
});
