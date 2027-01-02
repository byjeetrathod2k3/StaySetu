export type ImportMode = "insert_only" | "update_existing" | "insert_or_update";

export type DbLeadFieldKey =
  | "title"
  | "contactPhone"
  | "whatsappNumber"
  | "contactEmail"
  | "addressLine"
  | "locality"
  | "city"
  | "stateName"
  | "pinCode"
  | "propertyType"
  | "genderPolicy"
  | "minRent"
  | "maxRent"
  | "securityDeposit"
  | "totalBeds"
  | "availableBeds"
  | "leadSource"
  | "externalId"
  | "description"
  | "availableFrom"
  | "amenities"
  | "roomType"
  | "lat"
  | "lng"
  | "images";

export interface DbLeadFieldSpec {
  key: DbLeadFieldKey;
  label: string;
  required: boolean;
  dataType: "text" | "phone" | "email" | "number" | "date";
  aliases: string[];
}

export const DB_LEAD_FIELDS: DbLeadFieldSpec[] = [
  {
    key: "title",
    label: "Property / Lead Name",
    required: true,
    dataType: "text",
    aliases: [
      "title",
      "name",
      "property name",
      "pg name",
      "hostel name",
      "listing name",
      "business name",
      "lead name",
    ],
  },
  {
    key: "contactPhone",
    label: "Contact Phone",
    required: false,
    dataType: "phone",
    aliases: [
      "phone",
      "mobile",
      "contact",
      "contact phone",
      "phone number",
      "mobile number",
      "tel",
      "telephone",
      "owner phone",
    ],
  },
  {
    key: "whatsappNumber",
    label: "WhatsApp Number",
    required: false,
    dataType: "phone",
    aliases: ["whatsapp", "whatsapp number", "wa number", "whatsapp phone"],
  },
  {
    key: "contactEmail",
    label: "Contact Email",
    required: false,
    dataType: "email",
    aliases: ["email", "e-mail", "contact email", "mail", "owner email", "email address"],
  },
  {
    key: "addressLine",
    label: "Full Address",
    required: false,
    dataType: "text",
    aliases: ["address", "full address", "street", "address line", "location", "complete address"],
  },
  {
    key: "locality",
    label: "Locality / Area",
    required: false,
    dataType: "text",
    aliases: ["locality", "area", "neighborhood", "neighbourhood", "sector", "sublocality", "zone"],
  },
  {
    key: "city",
    label: "City",
    required: false,
    dataType: "text",
    aliases: ["city", "town", "district"],
  },
  {
    key: "stateName",
    label: "State",
    required: false,
    dataType: "text",
    aliases: ["state", "province", "region"],
  },
  {
    key: "pinCode",
    label: "PIN Code",
    required: false,
    dataType: "text",
    aliases: ["pincode", "pin code", "pin", "postal code", "zip", "zipcode"],
  },
  {
    key: "propertyType",
    label: "Accommodation Type",
    required: false,
    dataType: "text",
    aliases: ["property type", "type", "accommodation", "category", "sub category", "listing type"],
  },
  {
    key: "genderPolicy",
    label: "Gender Policy",
    required: false,
    dataType: "text",
    aliases: ["gender", "gender policy", "for", "tenant type", "boys/girls", "suitable for"],
  },
  {
    key: "minRent",
    label: "Min Monthly Rent",
    required: false,
    dataType: "number",
    aliases: ["min rent", "rent", "monthly rent", "price", "starting rent", "tariff", "charges"],
  },
  {
    key: "maxRent",
    label: "Max Monthly Rent",
    required: false,
    dataType: "number",
    aliases: ["max rent", "maximum rent", "upper rent"],
  },
  {
    key: "securityDeposit",
    label: "Security Deposit",
    required: false,
    dataType: "number",
    aliases: ["deposit", "security deposit", "caution deposit"],
  },
  {
    key: "totalBeds",
    label: "Total Beds",
    required: false,
    dataType: "number",
    aliases: ["total beds", "beds", "capacity"],
  },
  {
    key: "availableBeds",
    label: "Available Beds",
    required: false,
    dataType: "number",
    aliases: ["available beds", "vacant beds", "vacancy"],
  },
  {
    key: "leadSource",
    label: "Lead Source / Category",
    required: false,
    dataType: "text",
    aliases: ["source", "lead source", "channel", "origin", "keyword", "search query"],
  },
  {
    key: "externalId",
    label: "External ID (Place ID / CID)",
    required: false,
    dataType: "text",
    aliases: ["place id", "place_id", "placeid", "cid", "external id", "lead id", "google id", "id"],
  },
  {
    key: "description",
    label: "Description / Notes",
    required: false,
    dataType: "text",
    aliases: ["description", "notes", "remarks", "about", "details"],
  },
  {
    key: "availableFrom",
    label: "Available / Lead Date",
    required: false,
    dataType: "date",
    aliases: ["available from", "date", "created date", "lead date", "timestamp", "updated date"],
  },
  {
    key: "amenities",
    label: "Facilities / Amenities",
    required: false,
    dataType: "text",
    aliases: ["amenities", "facilities", "features", "services", "inclusions"],
  },
  {
    key: "roomType",
    label: "Room Type / Sharing",
    required: false,
    dataType: "text",
    aliases: ["room type", "sharing", "occupancy", "room configuration", "sharing type"],
  },
  {
    key: "lat",
    label: "Latitude",
    required: false,
    dataType: "number",
    aliases: ["lat", "latitude", "geo lat"],
  },
  {
    key: "lng",
    label: "Longitude",
    required: false,
    dataType: "number",
    aliases: ["lng", "lon", "long", "longitude", "geo lng"],
  },
  {
    key: "images",
    label: "Authorized Image URLs",
    required: false,
    dataType: "text",
    aliases: ["images", "image", "photo", "photos", "image url", "photo url", "pictures"],
  },
];

export type ColumnMapping = Record<string, DbLeadFieldKey | "">;

export interface ColumnProfile {
  header: string;
  inferredType: "text" | "number" | "phone" | "email" | "date" | "empty";
  nonEmptyCount: number;
  sampleValues: string[];
  suggestedField: DbLeadFieldKey | "";
}

export interface ParsedWorkbookInfo {
  filename: string;
  sheetNames: string[];
  activeSheet: string;
  totalRows: number;
  headers: string[];
  columns: ColumnProfile[];
  suggestedMapping: ColumnMapping;
  missingRecommendedFields: DbLeadFieldKey[];
  unmappedColumns: string[];
  rows: Record<string, unknown>[];
}

export interface NormalizedLeadRecord {
  rowNumber: number;
  raw: Record<string, unknown>;
  title: string;
  slug: string;
  contactPhone: string | null;
  whatsappNumber: string | null;
  contactEmail: string | null;
  addressLine: string;
  localityName: string | null;
  cityName: string | null;
  stateName: string | null;
  pinCode: string;
  propertyType: "pg" | "hostel" | "flat" | "room";
  genderPolicy: "boys" | "girls" | "unisex";
  minRent: number;
  maxRent: number;
  securityDeposit: number;
  totalBeds: number;
  availableBeds: number;
  leadSource: string | null;
  externalId: string | null;
  description: string | null;
  availableFrom: Date | null;
  lat: number | null;
  lng: number | null;
  amenities: string[];
  roomType: string | null;
  images: string[];
  customMetadata: Record<string, unknown>;
}

export interface RowValidationError {
  rowNumber: number;
  errorCode: string;
  errorMessage: string;
  raw: Record<string, unknown>;
}

export interface DuplicatePreviewItem {
  rowNumber: number;
  incomingTitle: string;
  matchedPropertyId: string;
  matchedTitle: string;
  matchReason: string;
  changes: { field: string; from: string | number | null; to: string | number | null }[];
}

export interface ImportPreviewSummary {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  newRows: number;
  updateCandidates: number;
  errors: RowValidationError[];
  duplicatePreviews: DuplicatePreviewItem[];
  sampleNormalized: NormalizedLeadRecord[];
}
