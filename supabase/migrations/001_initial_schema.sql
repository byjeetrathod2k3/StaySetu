-- PGMitra Initial PostgreSQL Schema
-- Compatible with PostgreSQL 15+, Supabase, Neon, and PGlite

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'seeker' CHECK (role IN ('seeker', 'owner', 'admin')),
  avatar_url TEXT,
  occupation TEXT,
  bio TEXT,
  dpdp_consent_at TIMESTAMPTZ,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS owner_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name TEXT,
  owner_type TEXT NOT NULL DEFAULT 'individual' CHECK (owner_type IN ('individual', 'operator', 'agent')),
  city_slug TEXT NOT NULL DEFAULT 'ahmedabad',
  contact_phone TEXT,
  whatsapp_number TEXT,
  contact_consent BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS localities (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pin_codes TEXT NOT NULL DEFAULT '[]',
  aliases TEXT NOT NULL DEFAULT '[]',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  description TEXT,
  avg_rent_min INTEGER,
  avg_rent_max INTEGER,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS idx_localities_city ON localities(city_id);

CREATE TABLE IF NOT EXISTS landmarks (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  locality_id TEXT REFERENCES localities(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('college', 'university', 'it_park', 'corporate', 'metro', 'landmark')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  description TEXT
);
CREATE INDEX IF NOT EXISTS idx_landmarks_category ON landmarks(category);

CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('owner_submission', 'admin_entry', 'csv_import', 'open_data', 'demo_seed')),
  license TEXT NOT NULL,
  attribution TEXT,
  is_authorized BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city_id TEXT NOT NULL REFERENCES cities(id),
  locality_id TEXT NOT NULL REFERENCES localities(id),
  source_id TEXT REFERENCES data_sources(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  property_type TEXT NOT NULL CHECK (property_type IN ('pg', 'hostel', 'coliving', 'private_room', 'shared_apartment')),
  gender_policy TEXT NOT NULL CHECK (gender_policy IN ('boys', 'girls', 'unisex')),
  listing_by TEXT NOT NULL DEFAULT 'owner' CHECK (listing_by IN ('owner', 'operator', 'agent')),
  address_line TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  min_rent INTEGER NOT NULL,
  max_rent INTEGER NOT NULL,
  security_deposit INTEGER NOT NULL DEFAULT 0,
  electricity_charges TEXT DEFAULT 'Extra as per meter',
  food_included BOOLEAN NOT NULL DEFAULT FALSE,
  food_type TEXT DEFAULT 'veg_only' CHECK (food_type IN ('veg_only', 'veg_nonveg', 'none')),
  meal_details TEXT,
  furnished_status TEXT NOT NULL DEFAULT 'fully_furnished' CHECK (furnished_status IN ('fully_furnished', 'semi_furnished', 'unfurnished')),
  curfew_time TEXT DEFAULT 'No curfew',
  visitor_policy TEXT DEFAULT 'Daytime visitors allowed in common area',
  house_rules TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  contact_consent BOOLEAN NOT NULL DEFAULT FALSE,
  contact_phone TEXT,
  whatsapp_number TEXT,
  available_from TIMESTAMPTZ DEFAULT NOW(),
  total_beds INTEGER NOT NULL DEFAULT 0,
  available_beds INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'expired', 'suspended', 'archived')),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  views_count INTEGER NOT NULL DEFAULT 0,
  last_confirmed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_properties_status_city ON properties(status, city_id);
CREATE INDEX IF NOT EXISTS idx_properties_locality ON properties(locality_id);
CREATE INDEX IF NOT EXISTS idx_properties_type_gender ON properties(property_type, gender_policy);
CREATE INDEX IF NOT EXISTS idx_properties_rent ON properties(min_rent, max_rent);

CREATE TABLE IF NOT EXISTS room_types (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sharing_capacity INTEGER NOT NULL DEFAULT 1,
  is_ac BOOLEAN NOT NULL DEFAULT FALSE,
  attached_bathroom BOOLEAN NOT NULL DEFAULT FALSE,
  monthly_rent INTEGER NOT NULL,
  security_deposit INTEGER NOT NULL DEFAULT 0,
  total_beds INTEGER NOT NULL DEFAULT 1,
  available_beds INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_room_types_property ON room_types(property_id);

CREATE TABLE IF NOT EXISTS amenities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general'
);

CREATE TABLE IF NOT EXISTS property_amenities (
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  amenity_id TEXT NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (property_id, amenity_id)
);

CREATE TABLE IF NOT EXISTS roommate_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city_id TEXT NOT NULL REFERENCES cities(id),
  listing_mode TEXT NOT NULL CHECK (listing_mode IN ('room_wanted', 'room_available')),
  headline TEXT NOT NULL,
  bio TEXT NOT NULL,
  occupation_type TEXT NOT NULL CHECK (occupation_type IN ('student', 'working_professional', 'freelancer')),
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  preferred_localities TEXT NOT NULL DEFAULT '[]',
  budget_min INTEGER NOT NULL,
  budget_max INTEGER NOT NULL,
  move_in_date TIMESTAMPTZ DEFAULT NOW(),
  preferred_accommodation TEXT NOT NULL DEFAULT 'shared_apartment',
  food_preference TEXT NOT NULL DEFAULT 'veg' CHECK (food_preference IN ('veg', 'non_veg', 'eggetarian', 'vegan', 'no_preference')),
  smoking_preference TEXT NOT NULL DEFAULT 'non_smoker' CHECK (smoking_preference IN ('non_smoker', 'outside_only', 'okay')),
  sleep_schedule TEXT NOT NULL DEFAULT 'flexible' CHECK (sleep_schedule IN ('early_bird', 'night_owl', 'flexible')),
  cleanliness_level INTEGER NOT NULL DEFAULT 4 CHECK (cleanliness_level BETWEEN 1 AND 5),
  wfh_frequency TEXT NOT NULL DEFAULT 'sometimes' CHECK (wfh_frequency IN ('never', 'sometimes', 'always')),
  expense_sharing TEXT NOT NULL DEFAULT 'split_equally',
  open_to_team_up BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'paused', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_roommates_city_status ON roommate_profiles(city_id, status, is_visible);

CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, property_id)
);

CREATE TABLE IF NOT EXISTS saved_searches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query_params TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  roommate_profile_id TEXT REFERENCES roommate_profiles(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  sender_phone TEXT,
  move_in_date TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'visit_scheduled', 'closed')),
  owner_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inquiries_recipient ON inquiries(recipient_id);

CREATE TABLE IF NOT EXISTS verification_requests (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS moderation_reports (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('property', 'roommate', 'user', 'general')),
  target_id TEXT NOT NULL,
  reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reporter_email TEXT,
  reason TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'guide',
  city_slug TEXT NOT NULL DEFAULT 'ahmedabad',
  reading_time_mins INTEGER NOT NULL DEFAULT 5,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_placements (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  location_description TEXT NOT NULL,
  ad_unit_id TEXT,
  min_height_px INTEGER NOT NULL DEFAULT 90,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  path TEXT,
  property_id TEXT,
  locality_slug TEXT,
  device_type TEXT,
  metadata TEXT DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type, created_at);

CREATE TABLE IF NOT EXISTS data_imports (
  id TEXT PRIMARY KEY,
  source_id TEXT REFERENCES data_sources(id),
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  filename TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details TEXT DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
