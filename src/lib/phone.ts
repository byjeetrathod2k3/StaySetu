/**
 * Phone normalization and WhatsApp outreach message helpers.
 */

export function normalizeIndianPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) {
    return digits;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return null;
}

export function toWhatsAppE164(input: string | null | undefined): string | null {
  const ten = normalizeIndianPhone(input);
  if (!ten) return null;
  return `91${ten}`;
}

export function maskPhone(input: string | null | undefined): string {
  const ten = normalizeIndianPhone(input);
  if (!ten) return "******";
  return `+91 ******${ten.slice(-4)}`;
}

export function buildOwnerOutreachMessage(params: {
  pgTitle: string;
  localityName?: string | null;
  claimUrl: string;
}): string {
  const locationPart = params.localityName ? ` (${params.localityName})` : "";
  return [
    `Namaste! Your PG *${params.pgTitle}*${locationPart} is listed on *StaySetu*.`,
    ``,
    `Students & working professionals are searching for PGs in your area, and listings with clear photos get 3x more direct inquiries.`,
    ``,
    `Tap your personal link below, confirm your registered mobile number to log in directly, and upload your PG photos (Exterior, Room, Bathroom & Common Area):`,
    params.claimUrl,
    ``,
    `Need help? Just reply to this message.`,
  ].join("\n");
}

export function buildWhatsAppUrl(params: {
  phone: string;
  message: string;
}): string | null {
  const e164 = toWhatsAppE164(params.phone);
  if (!e164) return null;
  return `https://wa.me/${e164}?text=${encodeURIComponent(params.message)}`;
}

export function buildWhatsAppWebUrl(params: {
  phone: string;
  message: string;
}): string | null {
  const e164 = toWhatsAppE164(params.phone);
  if (!e164) return null;
  return `https://web.whatsapp.com/send?phone=${e164}&text=${encodeURIComponent(params.message)}`;
}

export function buildWhatsAppAppUrl(params: {
  phone: string;
  message: string;
}): string | null {
  const e164 = toWhatsAppE164(params.phone);
  if (!e164) return null;
  return `whatsapp://send?phone=${e164}&text=${encodeURIComponent(params.message)}`;
}
