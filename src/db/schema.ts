import {
  pgTable,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  role: text("role").notNull().default("seeker"),
  avatarUrl: text("avatar_url"),
  occupation: text("occupation"),
  bio: text("bio"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  currentCity: text("current_city").default("Ahmedabad"),
  preferredLocalities: text("preferred_localities").notNull().default("[]"),
  monthlyBudget: integer("monthly_budget"),
  moveInDate: text("move_in_date"),
  propertyPreferences: text("property_preferences").default("{}"),
  profileVisibility: text("profile_visibility").notNull().default("registered"),
  contactDisclosure: boolean("contact_disclosure").notNull().default(false),
  notificationPrefs: text("notification_prefs")
    .notNull()
    .default('{"inquiries":true,"availability":true,"security":true,"moderation":true}'),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  suspendedReason: text("suspended_reason"),
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
  dpdpConsentAt: timestamp("dpdp_consent_at", { withTimezone: true }),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ownerProfiles = pgTable("owner_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name"),
  ownerType: text("owner_type").notNull().default("individual"),
  citySlug: text("city_slug").notNull().default("ahmedabad"),
  contactPhone: text("contact_phone"),
  whatsappNumber: text("whatsapp_number"),
  contactConsent: boolean("contact_consent").notNull().default(false),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cities = pgTable("cities", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  state: text("state").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
});

export const localities = pgTable("localities", {
  id: text("id").primaryKey(),
  cityId: text("city_id")
    .notNull()
    .references(() => cities.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  pinCodes: text("pin_codes").notNull().default("[]"),
  aliases: text("aliases").notNull().default("[]"),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  description: text("description"),
  avgRentMin: integer("avg_rent_min"),
  avgRentMax: integer("avg_rent_max"),
  isPopular: boolean("is_popular").notNull().default(false),
});

export const landmarks = pgTable("landmarks", {
  id: text("id").primaryKey(),
  cityId: text("city_id")
    .notNull()
    .references(() => cities.id, { onDelete: "cascade" }),
  localityId: text("locality_id").references(() => localities.id, {
    onDelete: "set null",
  }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  description: text("description"),
});

export const dataSources = pgTable("data_sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  sourceType: text("source_type").notNull(),
  license: text("license").notNull(),
  attribution: text("attribution"),
  isAuthorized: boolean("is_authorized").notNull().default(true),
  websiteUrl: text("website_url"),
  acquisitionMethod: text("acquisition_method").notNull().default("excel_csv"),
  sourceOwner: text("source_owner"),
  authorizationStatus: text("authorization_status").notNull().default("pending_review"),
  commercialUseAllowed: boolean("commercial_use_allowed").notNull().default(false),
  redistributionAllowed: boolean("redistribution_allowed").notNull().default(false),
  imageReuseAllowed: boolean("image_reuse_allowed").notNull().default(false),
  permissionDocUrl: text("permission_doc_url"),
  permissionExpiresAt: timestamp("permission_expires_at", { withTimezone: true }),
  verifiedBy: text("verified_by").references(() => users.id, { onDelete: "set null" }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const properties = pgTable("properties", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  cityId: text("city_id")
    .notNull()
    .references(() => cities.id),
  localityId: text("locality_id")
    .notNull()
    .references(() => localities.id),
  sourceId: text("source_id").references(() => dataSources.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  propertyType: text("property_type").notNull(),
  genderPolicy: text("gender_policy").notNull(),
  listingBy: text("listing_by").notNull().default("owner"),
  addressLine: text("address_line").notNull(),
  pinCode: text("pin_code").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  minRent: integer("min_rent").notNull(),
  maxRent: integer("max_rent").notNull(),
  securityDeposit: integer("security_deposit").notNull().default(0),
  electricityCharges: text("electricity_charges").default("Extra as per meter"),
  foodIncluded: boolean("food_included").notNull().default(false),
  foodType: text("food_type").default("veg_only"),
  mealDetails: text("meal_details"),
  furnishedStatus: text("furnished_status").notNull().default("fully_furnished"),
  curfewTime: text("curfew_time").default("No curfew"),
  visitorPolicy: text("visitor_policy").default(
    "Daytime visitors allowed in common area"
  ),
  houseRules: text("house_rules").notNull().default("[]"),
  images: text("images").notNull().default("[]"),
  contactConsent: boolean("contact_consent").notNull().default(false),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  whatsappNumber: text("whatsapp_number"),
  externalId: text("external_id"),
  leadSource: text("lead_source"),
  stateName: text("state_name"),
  importBatchId: text("import_batch_id"),
  customMetadataJson: text("custom_metadata_json").default("{}"),
  quarantineReason: text("quarantine_reason"),
  availableFrom: timestamp("available_from", { withTimezone: true }).defaultNow(),
  totalBeds: integer("total_beds").notNull().default(0),
  availableBeds: integer("available_beds").notNull().default(0),
  status: text("status").notNull().default("draft"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  isDemo: boolean("is_demo").notNull().default(false),
  viewsCount: integer("views_count").notNull().default(0),
  lastConfirmedAt: timestamp("last_confirmed_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roomTypes = pgTable("room_types", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sharingCapacity: integer("sharing_capacity").notNull().default(1),
  isAc: boolean("is_ac").notNull().default(false),
  attachedBathroom: boolean("attached_bathroom").notNull().default(false),
  monthlyRent: integer("monthly_rent").notNull(),
  securityDeposit: integer("security_deposit").notNull().default(0),
  totalBeds: integer("total_beds").notNull().default(1),
  availableBeds: integer("available_beds").notNull().default(1),
});

export const amenities = pgTable("amenities", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  category: text("category").notNull().default("general"),
});

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: text("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.amenityId] })]
);

export const roommateProfiles = pgTable("roommate_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  cityId: text("city_id")
    .notNull()
    .references(() => cities.id),
  listingMode: text("listing_mode").notNull(),
  headline: text("headline").notNull(),
  bio: text("bio").notNull(),
  occupationType: text("occupation_type").notNull(),
  gender: text("gender").notNull(),
  preferredLocalities: text("preferred_localities").notNull().default("[]"),
  budgetMin: integer("budget_min").notNull(),
  budgetMax: integer("budget_max").notNull(),
  moveInDate: timestamp("move_in_date", { withTimezone: true }).defaultNow(),
  preferredAccommodation: text("preferred_accommodation")
    .notNull()
    .default("shared_apartment"),
  foodPreference: text("food_preference").notNull().default("veg"),
  smokingPreference: text("smoking_preference").notNull().default("non_smoker"),
  sleepSchedule: text("sleep_schedule").notNull().default("flexible"),
  cleanlinessLevel: integer("cleanliness_level").notNull().default(4),
  wfhFrequency: text("wfh_frequency").notNull().default("sometimes"),
  expenseSharing: text("expense_sharing").notNull().default("split_equally"),
  openToTeamUp: boolean("open_to_team_up").notNull().default(true),
  isVisible: boolean("is_visible").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(false),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const favorites = pgTable("favorites", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const savedSearches = pgTable("saved_searches", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  queryParams: text("query_params").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inquiries = pgTable("inquiries", {
  id: text("id").primaryKey(),
  propertyId: text("property_id").references(() => properties.id, {
    onDelete: "cascade",
  }),
  roommateProfileId: text("roommate_profile_id").references(
    () => roommateProfiles.id,
    { onDelete: "cascade" }
  ),
  senderId: text("sender_id").references(() => users.id, {
    onDelete: "set null",
  }),
  recipientId: text("recipient_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  senderName: text("sender_name").notNull(),
  senderEmail: text("sender_email").notNull(),
  senderPhone: text("sender_phone"),
  moveInDate: text("move_in_date"),
  message: text("message").notNull(),
  status: text("status").notNull().default("new"),
  ownerReply: text("owner_reply"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verificationRequests = pgTable("verification_requests", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  notes: text("notes").notNull(),
  status: text("status").notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => users.id, {
    onDelete: "set null",
  }),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
});

export const moderationReports = pgTable("moderation_reports", {
  id: text("id").primaryKey(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  reporterId: text("reporter_id").references(() => users.id, {
    onDelete: "set null",
  }),
  reporterEmail: text("reporter_email"),
  reason: text("reason").notNull(),
  details: text("details").notNull(),
  status: text("status").notNull().default("open"),
  resolutionNotes: text("resolution_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const seoAuthors = pgTable("seo_authors", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  roleTitle: text("role_title").notNull().default("Editorial Researcher"),
  bio: text("bio").notNull().default(""),
  avatarUrl: text("avatar_url"),
  credentials: text("credentials"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoCategories = pgTable("seo_categories", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  parentId: text("parent_id"),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoClusters = pgTable("seo_clusters", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  pillarTitle: text("pillar_title").notNull(),
  pillarUrl: text("pillar_url").notNull(),
  description: text("description").notNull().default(""),
  targetAudience: text("target_audience")
    .notNull()
    .default("Students & Working Professionals in Ahmedabad"),
  primaryIntent: text("primary_intent").notNull().default("commercial"),
  status: text("status").notNull().default("active"),
  authorityScore: integer("authority_score").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articles = pgTable("articles", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("guide"),
  citySlug: text("city_slug").notNull().default("ahmedabad"),
  readingTimeMins: integer("reading_time_mins").notNull().default(5),
  isPublished: boolean("is_published").notNull().default(true),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").notNull().default("published"),
  seoTitle: text("seo_title"),
  metaDescription: text("meta_description"),
  canonicalUrl: text("canonical_url"),
  focusKeyword: text("focus_keyword"),
  secondaryKeywords: text("secondary_keywords").notNull().default("[]"),
  tags: text("tags").notNull().default("[]"),
  clusterId: text("cluster_id").references(() => seoClusters.id, {
    onDelete: "set null",
  }),
  authorId: text("author_id").references(() => seoAuthors.id, {
    onDelete: "set null",
  }),
  categoryId: text("category_id").references(() => seoCategories.id, {
    onDelete: "set null",
  }),
  featuredImageUrl: text("featured_image_url"),
  featuredImageAlt: text("featured_image_alt"),
  schemaType: text("schema_type").notNull().default("Article"),
  faqJson: text("faq_json").notNull().default("[]"),
  internalLinksJson: text("internal_links_json").notNull().default("[]"),
  seoScore: integer("seo_score").notNull().default(0),
  readabilityScore: integer("readability_score").notNull().default(0),
  originalityScore: integer("originality_score").notNull().default(100),
  wordCount: integer("word_count").notNull().default(0),
  generationSource: text("generation_source").notNull().default("manual"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adPlacements = pgTable("ad_placements", {
  id: text("id").primaryKey(),
  slotKey: text("slot_key").notNull().unique(),
  label: text("label").notNull(),
  locationDescription: text("location_description").notNull(),
  adUnitId: text("ad_unit_id"),
  minHeightPx: integer("min_height_px").notNull().default(90),
  isEnabled: boolean("is_enabled").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: text("id").primaryKey(),
  eventType: text("event_type").notNull(),
  path: text("path"),
  propertyId: text("property_id"),
  localitySlug: text("locality_slug"),
  deviceType: text("device_type"),
  metadata: text("metadata").default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dataImports = pgTable("data_imports", {
  id: text("id").primaryKey(),
  sourceId: text("source_id").references(() => dataSources.id),
  uploadedBy: text("uploaded_by").references(() => users.id, {
    onDelete: "set null",
  }),
  filename: text("filename").notNull(),
  sheetName: text("sheet_name"),
  importMode: text("import_mode").notNull().default("insert_only"),
  totalRows: integer("total_rows").notNull().default(0),
  importedRows: integer("imported_rows").notNull().default(0),
  updatedRows: integer("updated_rows").notNull().default(0),
  skippedRows: integer("skipped_rows").notNull().default(0),
  failedRows: integer("failed_rows").notNull().default(0),
  mappingConfig: text("mapping_config"),
  migrationStatus: text("migration_status").notNull().default("verified"),
  errorSummary: text("error_summary"),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const importMappingTemplates = pgTable("import_mapping_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sheetPattern: text("sheet_pattern"),
  mappingJson: text("mapping_json").notNull(),
  defaultMode: text("default_mode").notNull().default("insert_only"),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const importRowErrors = pgTable("import_row_errors", {
  id: text("id").primaryKey(),
  importId: text("import_id")
    .notNull()
    .references(() => dataImports.id, { onDelete: "cascade" }),
  rowNumber: integer("row_number").notNull(),
  rawDataJson: text("raw_data_json").notNull(),
  errorCode: text("error_code").notNull(),
  errorMessage: text("error_message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const propertySourceRecords = pgTable("property_source_records", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  sourceId: text("source_id").references(() => dataSources.id, {
    onDelete: "set null",
  }),
  importBatchId: text("import_batch_id").references(() => dataImports.id, {
    onDelete: "set null",
  }),
  externalId: text("external_id"),
  rawMetadataJson: text("raw_metadata_json").notNull().default("{}"),
  imageRightsStatus: text("image_rights_status").notNull().default("pending_review"),
  duplicateStatus: text("duplicate_status").notNull().default("unique"),
  quarantineReason: text("quarantine_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const schemaMigrationRuns = pgTable("schema_migration_runs", {
  id: text("id").primaryKey(),
  migrationName: text("migration_name").notNull(),
  checksum: text("checksum").notNull(),
  status: text("status").notNull().default("completed"),
  appliedSql: text("applied_sql"),
  reportJson: text("report_json"),
  executedBy: text("executed_by").references(() => users.id, {
    onDelete: "set null",
  }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  actorRole: text("actor_role"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  beforeValue: text("before_value"),
  afterValue: text("after_value"),
  reason: text("reason"),
  correlationId: text("correlation_id"),
  result: text("result").notNull().default("success"),
  details: text("details").default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userRoles = pgTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    assignedBy: text("assigned_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.role] })]
);

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  actionUrl: text("action_url"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blockedUsers = pgTable("blocked_users", {
  id: text("id").primaryKey(),
  blockerId: text("blocker_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  blockedId: text("blocked_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const recentlyViewed = pgTable("recently_viewed", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoRedirects = pgTable("seo_redirects", {
  id: text("id").primaryKey(),
  sourcePath: text("source_path").notNull().unique(),
  targetPath: text("target_path").notNull(),
  statusCode: integer("status_code").notNull().default(301),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const consentRecords = pgTable("consent_records", {
  id: text("id").primaryKey(),
  consentToken: text("consent_token").notNull(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  policyVersion: text("policy_version").notNull(),
  strictlyNecessary: boolean("strictly_necessary").notNull().default(true),
  functional: boolean("functional").notNull().default(false),
  analytics: boolean("analytics").notNull().default(false),
  advertising: boolean("advertising").notNull().default(false),
  action: text("action").notNull(),
  userAgentSummary: text("user_agent_summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const policyVersions = pgTable("policy_versions", {
  id: text("id").primaryKey(),
  policyKey: text("policy_key").notNull(),
  version: text("version").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("published"),
  summary: text("summary").notNull(),
  effectiveDate: timestamp("effective_date", { withTimezone: true }).notNull().defaultNow(),
  approvedBy: text("approved_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const policyAcceptances = pgTable("policy_acceptances", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  policyKey: text("policy_key").notNull(),
  policyVersion: text("policy_version").notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dataRightsRequests = pgTable("data_rights_requests", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  requesterEmail: text("requester_email").notNull(),
  requestType: text("request_type").notNull(),
  subject: text("subject").notNull(),
  details: text("details").notNull(),
  status: text("status").notNull().default("pending"),
  resolutionNotes: text("resolution_notes"),
  handledBy: text("handled_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articleRevisions = pgTable("article_revisions", {
  id: text("id").primaryKey(),
  articleId: text("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  versionNumber: integer("version_number").notNull().default(1),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  seoTitle: text("seo_title"),
  metaDescription: text("meta_description"),
  changeSummary: text("change_summary"),
  editedBy: text("edited_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoKeywords = pgTable("seo_keywords", {
  id: text("id").primaryKey(),
  primaryKeyword: text("primary_keyword").notNull().unique(),
  secondaryKeywords: text("secondary_keywords").notNull().default("[]"),
  searchIntent: text("search_intent").notNull().default("informational"),
  relatedQuestions: text("related_questions").notNull().default("[]"),
  targetAudience: text("target_audience")
    .notNull()
    .default("Students & Professionals"),
  geoRelevance: text("geo_relevance").notNull().default("Ahmedabad, Gujarat"),
  clusterId: text("cluster_id").references(() => seoClusters.id, {
    onDelete: "set null",
  }),
  suggestedContentType: text("suggested_content_type").notNull().default("guide"),
  targetUrl: text("target_url"),
  status: text("status").notNull().default("discovered"),
  opportunityScore: integer("opportunity_score").notNull().default(50),
  searchVolume: integer("search_volume"),
  difficulty: integer("difficulty"),
  dataSource: text("data_source").notNull().default("internal_gap_analysis"),
  verifiedMetrics: boolean("verified_metrics").notNull().default(false),
  notes: text("notes"),
  discoveredAt: timestamp("discovered_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoPages = pgTable("seo_pages", {
  id: text("id").primaryKey(),
  path: text("path").notNull().unique(),
  pageType: text("page_type").notNull().default("landing"),
  title: text("title").notNull(),
  seoTitle: text("seo_title"),
  metaDescription: text("meta_description"),
  h1Heading: text("h1_heading"),
  canonicalUrl: text("canonical_url"),
  introContent: text("intro_content"),
  faqJson: text("faq_json").notNull().default("[]"),
  schemaType: text("schema_type").notNull().default("CollectionPage"),
  indexable: boolean("indexable").notNull().default(true),
  clusterId: text("cluster_id").references(() => seoClusters.id, {
    onDelete: "set null",
  }),
  lastAuditedAt: timestamp("last_audited_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoCompetitors = pgTable("seo_competitors", {
  id: text("id").primaryKey(),
  domain: text("domain").notNull().unique(),
  name: text("name").notNull(),
  focusAreas: text("focus_areas").notNull().default("[]"),
  strengths: text("strengths").notNull().default("[]"),
  contentGaps: text("content_gaps").notNull().default("[]"),
  notes: text("notes"),
  lastAnalyzedAt: timestamp("last_analyzed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoInternalLinks = pgTable("seo_internal_links", {
  id: text("id").primaryKey(),
  sourcePath: text("source_path").notNull(),
  targetPath: text("target_path").notNull(),
  anchorText: text("anchor_text").notNull(),
  contextSnippet: text("context_snippet"),
  linkType: text("link_type").notNull().default("contextual"),
  status: text("status").notNull().default("recommended"),
  priority: integer("priority").notNull().default(50),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoAuditSnapshots = pgTable("seo_audit_snapshots", {
  id: text("id").primaryKey(),
  overallScore: integer("overall_score").notNull().default(0),
  totalUrls: integer("total_urls").notNull().default(0),
  indexableUrls: integer("indexable_urls").notNull().default(0),
  issuesCount: integer("issues_count").notNull().default(0),
  criticalCount: integer("critical_count").notNull().default(0),
  warningCount: integer("warning_count").notNull().default(0),
  findingsJson: text("findings_json").notNull().default("[]"),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoSearchMetrics = pgTable("seo_search_metrics", {
  id: text("id").primaryKey(),
  source: text("source").notNull().default("gsc"),
  metricDate: text("metric_date").notNull(),
  pagePath: text("page_path").notNull(),
  query: text("query"),
  clicks: integer("clicks").notNull().default(0),
  impressions: integer("impressions").notNull().default(0),
  ctr: doublePrecision("ctr").notNull().default(0),
  avgPosition: doublePrecision("avg_position").notNull().default(0),
  device: text("device").notNull().default("all"),
  country: text("country").notNull().default("IND"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoAutomationSettings = pgTable("seo_automation_settings", {
  id: text("id").primaryKey(),
  approvalMode: text("approval_mode").notNull().default("manual_approval"),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  publishingFrequency: text("publishing_frequency").notNull().default("daily"),
  preferredPublishTime: text("preferred_publish_time").notNull().default("09:00"),
  dailyKeywordDiscovery: boolean("daily_keyword_discovery").notNull().default(true),
  dailyContentGeneration: boolean("daily_content_generation").notNull().default(true),
  weeklyTechnicalAudit: boolean("weekly_technical_audit").notNull().default(true),
  weeklyInternalLinkAudit: boolean("weekly_internal_link_audit").notNull().default(true),
  monthlyContentRefresh: boolean("monthly_content_refresh").notNull().default(true),
  minSeoScore: integer("min_seo_score").notNull().default(75),
  minReadabilityScore: integer("min_readability_score").notNull().default(60),
  minOriginalityScore: integer("min_originality_score").notNull().default(80),
  maxAutoPublishPerDay: integer("max_auto_publish_per_day").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoJobRuns = pgTable("seo_job_runs", {
  id: text("id").primaryKey(),
  jobType: text("job_type").notNull(),
  status: text("status").notNull().default("completed"),
  triggerSource: text("trigger_source").notNull().default("manual"),
  summary: text("summary").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  itemsProcessed: integer("items_processed").notNull().default(0),
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const ownerClaimTokens = pgTable("owner_claim_tokens", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  phoneNormalized: text("phone_normalized").notNull(),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  status: text("status").notNull().default("pending"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  claimedByUserId: text("claimed_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
