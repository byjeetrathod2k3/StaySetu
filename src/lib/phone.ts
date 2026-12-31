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

export type InquiryWhatsAppLang = "en" | "hinglish" | "gu" | "hi";

export function buildInquiryOwnerWhatsAppMessage(params: {
  lang?: InquiryWhatsAppLang;
  isReminder?: boolean;
  ownerName?: string | null;
  pgTitle: string;
  leadName: string;
  leadPhone?: string | null;
  leadEmail?: string | null;
  moveInDate?: string | null;
  leadMessage: string;
  portalUrl: string;
}): string {
  const lang = params.lang || "en";
  const owner = params.ownerName?.trim() || "Owner";
  const isRem = Boolean(params.isReminder);

  if (lang === "hinglish") {
    const lines = [
      isRem
        ? `Namaste ${owner} ji! 🙏 Ek gentle reminder — aapki property *${params.pgTitle}* par aaya hua direct lead/inquiry abhi aapke response ka wait kar raha hai!`
        : `Namaste ${owner} ji! 🙏`,
      isRem
        ? null
        : `Aapki property *${params.pgTitle}* ke liye *StaySetu* par ek naya direct lead / inquiry aaya hai!`,
      ``,
      `*Lead Details:*`,
      `• Naam: ${params.leadName}`,
      params.leadPhone ? `• Phone: ${params.leadPhone}` : null,
      params.leadEmail ? `• Email: ${params.leadEmail}` : null,
      params.moveInDate ? `• Move-in Date: ${params.moveInDate}` : null,
      `• Message: "${params.leadMessage}"`,
      ``,
      isRem
        ? `Kripya jaldi inhe call ya message karke bed availability confirm karein (100% Zero Brokerage), ya portal par status update karein:`
        : `Kripya inhe jaldi direct contact karein (Zero Brokerage) aur apne StaySetu Owner Portal mein status update karein:`,
      params.portalUrl,
      ``,
      `Dhanyavaad, Team StaySetu`,
    ];
    return lines.filter((l): l is string => l !== null).join("\n");
  }

  if (lang === "gu") {
    const lines = [
      isRem
        ? `નમસ્તે ${owner} જી! 🙏 એક નમ્ર રિમાઇન્ડર — તમારી પ્રોપર્ટી *${params.pgTitle}* પર આવેલી ડાયરેક્ટ ઇન્ક્વાયરી હજી તમારા જવાબની રાહ જોઈ રહી છે!`
        : `નમસ્તે ${owner} જી! 🙏`,
      isRem
        ? null
        : `તમારી પ્રોપર્ટી *${params.pgTitle}* માટે *StaySetu* પર એક નવી ડાયરેક્ટ ઇન્ક્વાયરી આવી છે!`,
      ``,
      `*લીડ વિગતો:*`,
      `• નામ: ${params.leadName}`,
      params.leadPhone ? `• ફોન: ${params.leadPhone}` : null,
      params.leadEmail ? `• ઈમેલ: ${params.leadEmail}` : null,
      params.moveInDate ? `• મૂવ-ઇન તારીખ: ${params.moveInDate}` : null,
      `• સંદેશ: "${params.leadMessage}"`,
      ``,
      isRem
        ? `કૃપા કરીને જલ્દી તેમનો સીધો સંપર્ક કરીને બેડ ઉપલબ્ધતા જણાવો (Zero Brokerage) અથવા StaySetu Owner Portal માં અપડેટ કરો:`
        : `કૃપા કરીને તેમનો સીધો સંપર્ક કરો (Zero Brokerage) અથવા તમારા StaySetu Owner Portal માં અપડેટ જુઓ:`,
      params.portalUrl,
      ``,
      `આભાર, ટીમ StaySetu`,
    ];
    return lines.filter((l): l is string => l !== null).join("\n");
  }

  if (lang === "hi") {
    const lines = [
      isRem
        ? `नमस्ते ${owner} जी! 🙏 एक विनम्र रिमाइंडर — आपकी प्रॉपर्टी *${params.pgTitle}* पर आई हुई डायरेक्ट इंक्वायरी अभी आपके जवाब का इंतज़ार कर रही है!`
        : `नमस्ते ${owner} जी! 🙏`,
      isRem
        ? null
        : `आपकी प्रॉपर्टी *${params.pgTitle}* के लिए *StaySetu* पर एक नई डायरेक्ट इंक्वायरी आई है!`,
      ``,
      `*लीड विवरण:*`,
      `• नाम: ${params.leadName}`,
      params.leadPhone ? `• फ़ोन: ${params.leadPhone}` : null,
      params.leadEmail ? `• ईमेल: ${params.leadEmail}` : null,
      params.moveInDate ? `• मूव-इन तिथि: ${params.moveInDate}` : null,
      `• संदेश: "${params.leadMessage}"`,
      ``,
      isRem
        ? `कृपया जल्द ही उनसे सीधे संपर्क करके बेड की उपलब्धता बताएं (100% Zero Brokerage), या अपने StaySetu Owner Portal में अपडेट करें:`
        : `कृपया उनसे सीधे संपर्क करें (Zero Brokerage) या अपने StaySetu Owner Portal में विवरण देखें:`,
      params.portalUrl,
      ``,
      `धन्यवाद, टीम StaySetu`,
    ];
    return lines.filter((l): l is string => l !== null).join("\n");
  }

  // Default: English
  const lines = [
    `Hello ${owner},`,
    isRem
      ? `*Gentle Reminder:* A seeker is still awaiting your response on their *StaySetu* inquiry for *${params.pgTitle}*!`
      : `You have received a new verified stay inquiry on *StaySetu* for *${params.pgTitle}*!`,
    ``,
    `*Lead Details:*`,
    `• Name: ${params.leadName}`,
    params.leadPhone ? `• Phone: ${params.leadPhone}` : null,
    params.leadEmail ? `• Email: ${params.leadEmail}` : null,
    params.moveInDate ? `• Move-in Date: ${params.moveInDate}` : null,
    `• Message: "${params.leadMessage}"`,
    ``,
    isRem
      ? `Please reach out to them at your earliest convenience to confirm bed availability (Zero Brokerage), or update the status in your Owner Portal:`
      : `Please contact them directly (Zero Brokerage) or manage this inquiry in your StaySetu Owner Portal:`,
    params.portalUrl,
    ``,
    `Team StaySetu`,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}
