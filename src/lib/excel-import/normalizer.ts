import type { ColumnMapping, NormalizedLeadRecord } from "./types";

const DANGEROUS_CSV_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const safe = DANGEROUS_CSV_PREFIX.test(str) ? `'${str}` : str;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n") || safe.includes("\r")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function cleanCellString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  let str = String(value).replace(/\u00a0/g, " ").trim();
  // Never execute or preserve raw Excel formula prefixes
  if (str.startsWith("=")) {
    str = str.slice(1).trim();
  }
  return str.replace(/\s+/g, " ").trim();
}

export function normalizeTitleCase(input: string): string {
  const cleaned = cleanCellString(input);
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((word) => {
      if (word.length <= 2 && word === word.toUpperCase()) return word;
      if (/^(pg|ac|b\.?tech|mba|gls|ld|nirma|hl|ce|it)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function normalizeIndianPhone(raw: unknown): string | null {
  const str = cleanCellString(raw);
  if (!str) return null;
  // Handle Excel scientific notation like 9.87654E+09
  let digitsOnly = str;
  if (/^\d+(\.\d+)?[eE]\+?\d+$/.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num)) {
      digitsOnly = Math.round(num).toString();
    }
  }
  const digits = digitsOnly.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91-${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  if (digits.length === 11 && digits.startsWith("0") && /^[6-9]/.test(digits.slice(1))) {
    const core = digits.slice(1);
    return `+91-${core.slice(0, 5)}-${core.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) {
    const core = digits.slice(2);
    return `+91-${core.slice(0, 5)}-${core.slice(5)}`;
  }
  if (digits.length >= 10 && digits.length <= 13) {
    return `+${digits}`;
  }
  return null;
}

export function normalizeEmail(raw: unknown): { value: string | null; invalid: boolean } {
  const str = cleanCellString(raw).toLowerCase();
  if (!str) return { value: null, invalid: false };
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(str)) {
    return { value: null, invalid: true };
  }
  return { value: str, invalid: false };
}

export function normalizePinCode(raw: unknown, addressFallback = ""): string {
  const fromField = cleanCellString(raw).replace(/\D/g, "");
  if (/^\d{6}$/.test(fromField)) return fromField;
  const match = addressFallback.match(/\b([1-9]\d{5})\b/);
  if (match) return match[1];
  return "";
}

export function parsePositiveInt(raw: unknown, fallback = 0): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  const str = cleanCellString(raw).replace(/[₹$,\s]/g, "");
  const match = str.match(/\d+/);
  if (!match) return fallback;
  const n = Number.parseInt(match[0], 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function normalizeExcelDate(raw: unknown): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  if (typeof raw === "number" && raw > 20000 && raw < 90000) {
    // Excel serial date (days since 1899-12-30)
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const str = cleanCellString(raw);
  if (!str) return null;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(Date.UTC(year, month - 1, day));
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function inferPropertyType(
  rawType: string,
  title: string
): "pg" | "hostel" | "flat" | "room" {
  const combined = `${rawType} ${title}`.toLowerCase();
  if (/\b(flat|apartment|bhk|2bhk|3bhk|1bhk)\b/.test(combined)) return "flat";
  if (/\b(room|dormitory|single room|studio)\b/.test(combined)) return "room";
  if (/\b(hostel|youth hostel)\b/.test(combined)) return "hostel";
  return "pg";
}

export function inferGenderPolicy(
  rawGender: string,
  rawType: string,
  title: string
): "boys" | "girls" | "unisex" {
  const combined = `${rawGender} ${rawType} ${title}`.toLowerCase();
  const hasGirls = /\b(girl|girls|women|woman|female|ladies|kanya)\b/.test(combined);
  const hasBoys = /\b(boy|boys|men|man|male|gents)\b/.test(combined);
  if (hasGirls && !hasBoys) return "girls";
  if (hasBoys && !hasGirls) return "boys";
  return "unisex";
}

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function normalizeMappedRow(
  rowNumber: number,
  raw: Record<string, unknown>,
  mapping: ColumnMapping
): { record?: NormalizedLeadRecord; error?: { code: string; message: string } } {
  const getMapped = (target: string): unknown => {
    for (const [excelHeader, dbField] of Object.entries(mapping)) {
      if (dbField === target && excelHeader in raw) {
        return raw[excelHeader];
      }
    }
    return undefined;
  };

  const titleRaw = cleanCellString(getMapped("title"));
  if (!titleRaw || titleRaw.length < 2) {
    return {
      error: {
        code: "MISSING_TITLE",
        message: "Missing mandatory property/lead title.",
      },
    };
  }

  const phoneRaw = getMapped("contactPhone");
  const contactPhone = normalizeIndianPhone(phoneRaw);
  if (cleanCellString(phoneRaw) && !contactPhone) {
    return {
      error: {
        code: "INVALID_PHONE",
        message: `Invalid phone number format: "${cleanCellString(phoneRaw)}"`,
      },
    };
  }

  const whatsappRaw = getMapped("whatsappNumber");
  const whatsappNumber = normalizeIndianPhone(whatsappRaw) ?? contactPhone;

  const emailCheck = normalizeEmail(getMapped("contactEmail"));
  if (emailCheck.invalid) {
    return {
      error: {
        code: "INVALID_EMAIL",
        message: `Invalid email address: "${cleanCellString(getMapped("contactEmail"))}"`,
      },
    };
  }

  const addressLine = cleanCellString(getMapped("addressLine"));
  const localityRaw = cleanCellString(getMapped("locality"));
  const cityRaw = cleanCellString(getMapped("city"));
  const stateRaw = cleanCellString(getMapped("stateName"));
  const pinCode = normalizePinCode(getMapped("pinCode"), addressLine);

  if (!contactPhone && !emailCheck.value && !addressLine && !localityRaw) {
    return {
      error: {
        code: "INSUFFICIENT_CONTACT_OR_LOCATION",
        message: "Row must include at least a phone, email, address, or locality.",
      },
    };
  }

  const typeRaw = cleanCellString(getMapped("propertyType"));
  const genderRaw = cleanCellString(getMapped("genderPolicy"));
  const propertyType = inferPropertyType(typeRaw, titleRaw);
  const genderPolicy = inferGenderPolicy(genderRaw, typeRaw, titleRaw);

  const minRentParsed = parsePositiveInt(getMapped("minRent"), 0);
  const maxRentParsed = parsePositiveInt(getMapped("maxRent"), 0);
  const minRent = minRentParsed > 0 ? minRentParsed : 7500;
  const maxRent =
    maxRentParsed >= minRent ? maxRentParsed : Math.max(minRent, minRent + 4000);
  const securityDeposit = parsePositiveInt(getMapped("securityDeposit"), minRent);
  const totalBeds = parsePositiveInt(getMapped("totalBeds"), 0);
  const availableBeds = Math.min(
    totalBeds || parsePositiveInt(getMapped("availableBeds"), 0),
    parsePositiveInt(getMapped("availableBeds"), totalBeds)
  );

  const leadSource = cleanCellString(getMapped("leadSource")) || typeRaw || null;
  const externalId = cleanCellString(getMapped("externalId")) || null;
  const description = cleanCellString(getMapped("description")) || null;
  const availableFrom = normalizeExcelDate(getMapped("availableFrom"));

  const rawLat = getMapped("lat");
  const rawLng = getMapped("lng");
  const parsedLat = rawLat !== undefined && rawLat !== null && String(rawLat).trim() !== "" ? Number(rawLat) : NaN;
  const parsedLng = rawLng !== undefined && rawLng !== null && String(rawLng).trim() !== "" ? Number(rawLng) : NaN;
  const validCoords =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat !== 0 &&
    parsedLng !== 0 &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const amenitiesRaw = cleanCellString(getMapped("amenities"));
  const amenities = amenitiesRaw
    ? amenitiesRaw
        .split(/[,;|]+/)
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const roomType = cleanCellString(getMapped("roomType")) || null;

  const imagesRaw = cleanCellString(getMapped("images"));
  const images = imagesRaw
    ? imagesRaw
        .split(/[\s,;|\n]+/)
        .map((u) => u.trim())
        .filter((u) => u.startsWith("https://") || u.startsWith("/uploads/"))
        .slice(0, 10)
    : [];

  // Preserve any unmapped / unknown columns in customMetadata so nothing is silently discarded
  const mappedHeaders = new Set(
    Object.entries(mapping)
      .filter(([, field]) => Boolean(field))
      .map(([header]) => header)
  );
  const customMetadata: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!mappedHeaders.has(key) && val !== null && val !== undefined && String(val).trim() !== "") {
      customMetadata[key] = typeof val === "string" ? cleanCellString(val) : val;
    }
  }

  const title = normalizeTitleCase(titleRaw);
  const slugBase = toSlug(title) || `lead-${rowNumber}`;

  return {
    record: {
      rowNumber,
      raw,
      title,
      slug: slugBase,
      contactPhone,
      whatsappNumber,
      contactEmail: emailCheck.value,
      addressLine: addressLine || localityRaw || title,
      localityName: localityRaw ? normalizeTitleCase(localityRaw) : null,
      cityName: cityRaw ? normalizeTitleCase(cityRaw) : null,
      stateName: stateRaw ? normalizeTitleCase(stateRaw) : null,
      pinCode: pinCode || "380009",
      propertyType,
      genderPolicy,
      minRent,
      maxRent,
      securityDeposit,
      totalBeds,
      availableBeds,
      leadSource,
      externalId,
      description,
      availableFrom,
      lat: validCoords ? parsedLat : null,
      lng: validCoords ? parsedLng : null,
      amenities,
      roomType,
      images,
      customMetadata,
    },
  };
}
