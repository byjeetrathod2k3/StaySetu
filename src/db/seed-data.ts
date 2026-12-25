import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { generateToken, hashPassword } from "../lib/crypto";
import { importLeads } from "./import-leads";
import { seedSecureAdminCredentials } from "./seed-admin";

export async function seedDatabase(
  db: PostgresJsDatabase<typeof schema>
): Promise<void> {
  // 1. Cities (Ahmedabad active + Gujarat expansion cities ready)
  await db
    .insert(schema.cities)
    .values([
      {
        id: "city_ahmedabad",
        slug: "ahmedabad",
        name: "Ahmedabad",
        state: "Gujarat",
        lat: 23.0225,
        lng: 72.5714,
        isActive: true,
        displayOrder: 1,
      },
      {
        id: "city_gandhinagar",
        slug: "gandhinagar",
        name: "Gandhinagar",
        state: "Gujarat",
        lat: 23.2156,
        lng: 72.6369,
        isActive: false,
        displayOrder: 2,
      },
      {
        id: "city_vadodara",
        slug: "vadodara",
        name: "Vadodara",
        state: "Gujarat",
        lat: 22.3072,
        lng: 73.1812,
        isActive: false,
        displayOrder: 3,
      },
      {
        id: "city_surat",
        slug: "surat",
        name: "Surat",
        state: "Gujarat",
        lat: 21.1702,
        lng: 72.8311,
        isActive: false,
        displayOrder: 4,
      },
      {
        id: "city_rajkot",
        slug: "rajkot",
        name: "Rajkot",
        state: "Gujarat",
        lat: 22.3039,
        lng: 70.8022,
        isActive: false,
        displayOrder: 5,
      },
    ])
    .onConflictDoNothing();

  // 2. 26+ Ahmedabad Localities
  const localityRows = [
    {
      id: "loc_navrangpura",
      cityId: "city_ahmedabad",
      slug: "navrangpura",
      name: "Navrangpura",
      pinCodes: JSON.stringify(["380009", "380006", "380014"]),
      aliases: JSON.stringify(["University Area", "Commerce Six Road", "HL College"]),
      lat: 23.0365,
      lng: 72.5611,
      description:
        "Ahmedabad's premier student and coaching hub near Gujarat University, CEPT, and St. Xavier's with direct Blue Line Metro connectivity.",
      avgRentMin: 6000,
      avgRentMax: 13500,
      isPopular: true,
    },
    {
      id: "loc_naranpura",
      cityId: "city_ahmedabad",
      slug: "naranpura",
      name: "Naranpura",
      pinCodes: JSON.stringify(["380013", "380063"]),
      aliases: JSON.stringify(["AEC", "Ankur", "Sardar Patel Colony"]),
      lat: 23.0558,
      lng: 72.5554,
      description:
        "Quiet, family-friendly residential neighbourhood with quick access to Red Line Metro and Navrangpura colleges.",
      avgRentMin: 5500,
      avgRentMax: 11000,
      isPopular: true,
    },
    {
      id: "loc_cg_road",
      cityId: "city_ahmedabad",
      slug: "cg-road",
      name: "CG Road",
      pinCodes: JSON.stringify(["380009", "380006"]),
      aliases: JSON.stringify(["Chimanlal Girdharlal Road", "Mithakhali", "Law Garden"]),
      lat: 23.0282,
      lng: 72.5597,
      description:
        "Central commercial spine ideal for working professionals, CA/coaching students, and retail/corporate staff.",
      avgRentMin: 7000,
      avgRentMax: 14500,
      isPopular: true,
    },
    {
      id: "loc_satellite",
      cityId: "city_ahmedabad",
      slug: "satellite",
      name: "Satellite",
      pinCodes: JSON.stringify(["380015"]),
      aliases: JSON.stringify(["Jodhpur", "Shivranjani", "Nehrunagar"]),
      lat: 23.0268,
      lng: 72.5245,
      description:
        "Well-connected West Ahmedabad locality popular with IT professionals and students seeking PGs near Shivranjani & SG Highway.",
      avgRentMin: 6500,
      avgRentMax: 14000,
      isPopular: true,
    },
    {
      id: "loc_prahlad_nagar",
      cityId: "city_ahmedabad",
      slug: "prahlad-nagar",
      name: "Prahlad Nagar",
      pinCodes: JSON.stringify(["380015", "380051"]),
      aliases: JSON.stringify(["Corporate Road", "100 Feet Road", "Anand Nagar"]),
      lat: 23.0124,
      lng: 72.5074,
      description:
        "Major IT and corporate office district along SG Highway with modern co-living spaces and shared flats.",
      avgRentMin: 7500,
      avgRentMax: 16000,
      isPopular: true,
    },
    {
      id: "loc_makarba",
      cityId: "city_ahmedabad",
      slug: "makarba",
      name: "Makarba",
      pinCodes: JSON.stringify(["380051"]),
      aliases: JSON.stringify(["Sarkhej", "Makarba Crossing"]),
      lat: 22.9979,
      lng: 72.4955,
      description:
        "Growing corporate and residential belt south of Prahlad Nagar with affordable shared apartments and PGs.",
      avgRentMin: 5500,
      avgRentMax: 11500,
      isPopular: false,
    },
    {
      id: "loc_bodakdev",
      cityId: "city_ahmedabad",
      slug: "bodakdev",
      name: "Bodakdev",
      pinCodes: JSON.stringify(["380054"]),
      aliases: JSON.stringify(["Judges Bungalow", "Sindhu Bhavan", "Pakwan"]),
      lat: 23.0387,
      lng: 72.5117,
      description:
        "Upscale West Ahmedabad neighbourhood near Sindhu Bhavan Road and SG Highway offices.",
      avgRentMin: 8000,
      avgRentMax: 17000,
      isPopular: true,
    },
    {
      id: "loc_thaltej",
      cityId: "city_ahmedabad",
      slug: "thaltej",
      name: "Thaltej",
      pinCodes: JSON.stringify(["380059", "380054"]),
      aliases: JSON.stringify(["Thaltej Cross Road", "Thaltej Gam", "Zydus"]),
      lat: 23.0497,
      lng: 72.5015,
      description:
        "Western terminus of the Ahmedabad Blue Line Metro, offering seamless commute to SG Highway and Navrangpura.",
      avgRentMin: 7000,
      avgRentMax: 15000,
      isPopular: true,
    },
    {
      id: "loc_vastrapur",
      cityId: "city_ahmedabad",
      slug: "vastrapur",
      name: "Vastrapur",
      pinCodes: JSON.stringify(["380015"]),
      aliases: JSON.stringify(["IIM Road", "Vastrapur Lake", "Alpha One"]),
      lat: 23.0359,
      lng: 72.5293,
      description:
        "Vibrant student and young-professional neighbourhood surrounding Vastrapur Lake and IIM Ahmedabad.",
      avgRentMin: 6500,
      avgRentMax: 14500,
      isPopular: true,
    },
    {
      id: "loc_bopal",
      cityId: "city_ahmedabad",
      slug: "bopal",
      name: "Bopal",
      pinCodes: JSON.stringify(["380058"]),
      aliases: JSON.stringify(["Ambli-Bopal", "Bopal Cross Road"]),
      lat: 23.0335,
      lng: 72.4648,
      description:
        "Peaceful suburban residential zone with spacious shared flats and budget-friendly PGs.",
      avgRentMin: 5000,
      avgRentMax: 10500,
      isPopular: false,
    },
    {
      id: "loc_south_bopal",
      cityId: "city_ahmedabad",
      slug: "south-bopal",
      name: "South Bopal",
      pinCodes: JSON.stringify(["380058"]),
      aliases: JSON.stringify(["SoBo", "Gala Gymkhana"]),
      lat: 23.0168,
      lng: 72.4682,
      description:
        "Modern apartment complexes and gated societies popular for flatmates and co-living.",
      avgRentMin: 5500,
      avgRentMax: 11500,
      isPopular: false,
    },
    {
      id: "loc_gota",
      cityId: "city_ahmedabad",
      slug: "gota",
      name: "Gota",
      pinCodes: JSON.stringify(["382481"]),
      aliases: JSON.stringify(["Gota Cross Road", "Vandematram"]),
      lat: 23.1008,
      lng: 72.5407,
      description:
        "Affordable North-West SG Highway hub close to Nirma University and Sola.",
      avgRentMin: 5000,
      avgRentMax: 10000,
      isPopular: false,
    },
    {
      id: "loc_chandkheda",
      cityId: "city_ahmedabad",
      slug: "chandkheda",
      name: "Chandkheda",
      pinCodes: JSON.stringify(["382424"]),
      aliases: JSON.stringify(["VGEC", "GTU", "ONGC"]),
      lat: 23.1086,
      lng: 72.5936,
      description:
        "Major engineering student hub near GTU, VGEC, and ONGC with plenty of boys and girls PGs.",
      avgRentMin: 4500,
      avgRentMax: 9500,
      isPopular: true,
    },
    {
      id: "loc_motera",
      cityId: "city_ahmedabad",
      slug: "motera",
      name: "Motera",
      pinCodes: JSON.stringify(["380005"]),
      aliases: JSON.stringify(["Motera Stadium", "Koteshwar"]),
      lat: 23.0954,
      lng: 72.6001,
      description:
        "Red Line Metro terminal connecting Ahmedabad to Gandhinagar (GIFT City / PDEU / DAIICT).",
      avgRentMin: 5000,
      avgRentMax: 10500,
      isPopular: false,
    },
    {
      id: "loc_sabarmati",
      cityId: "city_ahmedabad",
      slug: "sabarmati",
      name: "Sabarmati",
      pinCodes: JSON.stringify(["380005"]),
      aliases: JSON.stringify(["D-Cabin", "Jawahar Chowk"]),
      lat: 23.0762,
      lng: 72.5877,
      description:
        "Well-connected railway and Red Line Metro corridor with budget hostels and PGs.",
      avgRentMin: 4500,
      avgRentMax: 9000,
      isPopular: false,
    },
    {
      id: "loc_paldi",
      cityId: "city_ahmedabad",
      slug: "paldi",
      name: "Paldi",
      pinCodes: JSON.stringify(["380007"]),
      aliases: JSON.stringify(["NID", "Tagore Hall", "Mahalaxmi"]),
      lat: 23.012,
      lng: 72.5625,
      description:
        "Central-west locality near NID, Red Line Paldi Metro, and coaching institutes.",
      avgRentMin: 5500,
      avgRentMax: 11500,
      isPopular: true,
    },
    {
      id: "loc_ambawadi",
      cityId: "city_ahmedabad",
      slug: "ambawadi",
      name: "Ambawadi",
      pinCodes: JSON.stringify(["380006", "380015"]),
      aliases: JSON.stringify(["Nehrunagar", "Panjrapole", "CN Vidyalaya"]),
      lat: 23.0218,
      lng: 72.5481,
      description:
        "Prime academic and residential area between Paldi, Navrangpura, and Vastrapur.",
      avgRentMin: 6000,
      avgRentMax: 12500,
      isPopular: false,
    },
    {
      id: "loc_maninagar",
      cityId: "city_ahmedabad",
      slug: "maninagar",
      name: "Maninagar",
      pinCodes: JSON.stringify(["380008"]),
      aliases: JSON.stringify(["Kankaria", "LG Hospital", "Rambaug"]),
      lat: 22.9962,
      lng: 72.6034,
      description:
        "East Ahmedabad's primary residential and transit hub near Kankaria Lake and Maninagar Railway Station.",
      avgRentMin: 4800,
      avgRentMax: 9500,
      isPopular: false,
    },
    {
      id: "loc_vejalpur",
      cityId: "city_ahmedabad",
      slug: "vejalpur",
      name: "Vejalpur",
      pinCodes: JSON.stringify(["380051"]),
      aliases: JSON.stringify(["Jivraj Park", "Prahlad Nagar Ext"]),
      lat: 23.0014,
      lng: 72.5214,
      description:
        "Budget-friendly neighbour to Prahlad Nagar and Satellite with Red Line Jivraj Park Metro access.",
      avgRentMin: 5000,
      avgRentMax: 10000,
      isPopular: false,
    },
    {
      id: "loc_sg_highway",
      cityId: "city_ahmedabad",
      slug: "sg-highway",
      name: "SG Highway",
      pinCodes: JSON.stringify(["380054", "380015", "380060"]),
      aliases: JSON.stringify(["Sarkhej Gandhinagar Highway", "Iskcon", "Pakwan"]),
      lat: 23.0285,
      lng: 72.5068,
      description:
        "Ahmedabad's main IT and corporate corridor lined with business parks, co-living, and PGs.",
      avgRentMin: 7500,
      avgRentMax: 16500,
      isPopular: true,
    },
    {
      id: "loc_shilaj",
      cityId: "city_ahmedabad",
      slug: "shilaj",
      name: "Shilaj",
      pinCodes: JSON.stringify(["380059"]),
      aliases: JSON.stringify(["Shilaj Circle", "Sindhu Bhavan Ext"]),
      lat: 23.0531,
      lng: 72.4793,
      description:
        "Calm western residential belt ideal for professionals working near Thaltej and Sindhu Bhavan.",
      avgRentMin: 6000,
      avgRentMax: 12000,
      isPopular: false,
    },
    {
      id: "loc_science_city",
      cityId: "city_ahmedabad",
      slug: "science-city",
      name: "Science City",
      pinCodes: JSON.stringify(["380060"]),
      aliases: JSON.stringify(["Science City Road", "Bhadaj"]),
      lat: 23.0736,
      lng: 72.5056,
      description:
        "Rapidly growing residential area with new apartment societies and quiet shared flats.",
      avgRentMin: 6000,
      avgRentMax: 12500,
      isPopular: false,
    },
    {
      id: "loc_sola",
      cityId: "city_ahmedabad",
      slug: "sola",
      name: "Sola",
      pinCodes: JSON.stringify(["380060"]),
      aliases: JSON.stringify(["Sola Civil", "High Court", "Sola Bhagwat"]),
      lat: 23.0764,
      lng: 72.5239,
      description:
        "Close to Gujarat High Court, Sola Civil Hospital, and SG Highway offices.",
      avgRentMin: 5500,
      avgRentMax: 11500,
      isPopular: false,
    },
    {
      id: "loc_ashram_road",
      cityId: "city_ahmedabad",
      slug: "ashram-road",
      name: "Ashram Road",
      pinCodes: JSON.stringify(["380009", "380014"]),
      aliases: JSON.stringify(["Income Tax", "Usmanpura", "Vadaj"]),
      lat: 23.0389,
      lng: 72.5701,
      description:
        "Historic commercial boulevard along Sabarmati Riverfront with direct Red & Blue Line Metro access.",
      avgRentMin: 6000,
      avgRentMax: 12500,
      isPopular: false,
    },
    {
      id: "loc_nikol",
      cityId: "city_ahmedabad",
      slug: "nikol",
      name: "Nikol",
      pinCodes: JSON.stringify(["382350"]),
      aliases: JSON.stringify(["Nikol Gam", "Raspan"]),
      lat: 23.0471,
      lng: 72.6626,
      description:
        "Fast-developing eastern residential hub with affordable rooms and hostels.",
      avgRentMin: 4000,
      avgRentMax: 8500,
      isPopular: false,
    },
    {
      id: "loc_naroda",
      cityId: "city_ahmedabad",
      slug: "naroda",
      name: "Naroda",
      pinCodes: JSON.stringify(["382330"]),
      aliases: JSON.stringify(["GIDC Naroda", "Galaxy"]),
      lat: 23.0728,
      lng: 72.6512,
      description:
        "Industrial and residential zone in North-East Ahmedabad near Naroda GIDC.",
      avgRentMin: 4000,
      avgRentMax: 8000,
      isPopular: false,
    },
  ];
  await db.insert(schema.localities).values(localityRows).onConflictDoNothing();

  // 3. 16 Landmarks (Colleges, Universities, IT Parks, Metro Stations)
  await db
    .insert(schema.landmarks)
    .values([
      {
        id: "lm_gujarat_university",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "gujarat-university",
        name: "Gujarat University",
        category: "university",
        lat: 23.0372,
        lng: 72.5467,
        description: "Central university campus in Navrangpura surrounded by student PGs and hostels.",
      },
      {
        id: "lm_cept",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "cept-university",
        name: "CEPT University",
        category: "university",
        lat: 23.0384,
        lng: 72.5499,
        description: "Architecture, planning, and design university adjacent to Gujarat University.",
      },
      {
        id: "lm_iima",
        cityId: "city_ahmedabad",
        localityId: "loc_vastrapur",
        slug: "iim-ahmedabad",
        name: "IIM Ahmedabad",
        category: "college",
        lat: 23.0329,
        lng: 72.5326,
        description: "Premier management institute near Vastrapur Lake and Panjrapole.",
      },
      {
        id: "lm_ldce",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "ld-college-of-engineering",
        name: "L.D. College of Engineering",
        category: "college",
        lat: 23.0338,
        lng: 72.5466,
        description: "Historic engineering college opposite Gujarat University.",
      },
      {
        id: "lm_st_xaviers",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "st-xaviers-college",
        name: "St. Xavier's College",
        category: "college",
        lat: 23.0342,
        lng: 72.5535,
        description: "Arts, science, and commerce college in Navrangpura.",
      },
      {
        id: "lm_hl_college",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "hl-college-of-commerce",
        name: "H.L. College of Commerce",
        category: "college",
        lat: 23.0352,
        lng: 72.5567,
        description: "Commerce hub near Commerce Six Road Metro.",
      },
      {
        id: "lm_nirma",
        cityId: "city_ahmedabad",
        localityId: "loc_gota",
        slug: "nirma-university",
        name: "Nirma University",
        category: "university",
        lat: 23.1285,
        lng: 72.5446,
        description: "Major private university on SG Highway (Chharodi / Gota corridor).",
      },
      {
        id: "lm_gtu_vgec",
        cityId: "city_ahmedabad",
        localityId: "loc_chandkheda",
        slug: "gtu-vgec-chandkheda",
        name: "GTU & VGEC Campus",
        category: "university",
        lat: 23.1066,
        lng: 72.5973,
        description: "Gujarat Technological University & Vishwakarma Government Engineering College.",
      },
      {
        id: "lm_nid",
        cityId: "city_ahmedabad",
        localityId: "loc_paldi",
        slug: "nid-paldi",
        name: "National Institute of Design (NID)",
        category: "college",
        lat: 23.0124,
        lng: 72.5689,
        description: "Design institute on Sabarmati Riverfront in Paldi.",
      },
      {
        id: "lm_prahlad_it",
        cityId: "city_ahmedabad",
        localityId: "loc_prahlad_nagar",
        slug: "prahlad-nagar-corporate-hub",
        name: "Prahlad Nagar Corporate Hub",
        category: "it_park",
        lat: 23.0129,
        lng: 72.5078,
        description: "IT, SaaS, and corporate offices along Corporate Road & 100 Feet Road.",
      },
      {
        id: "lm_sg_it",
        cityId: "city_ahmedabad",
        localityId: "loc_sg_highway",
        slug: "sg-highway-it-corridor",
        name: "SG Highway IT Corridor",
        category: "it_park",
        lat: 23.0309,
        lng: 72.5082,
        description: "Mondeal, Westgate, and Signature business towers near Bodakdev & Thaltej.",
      },
      {
        id: "lm_metro_gu",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "gujarat-university-metro",
        name: "Gujarat University Metro Station",
        category: "metro",
        lat: 23.0378,
        lng: 72.5491,
        description: "Blue Line Metro station serving Navrangpura, CEPT, and LDCE.",
      },
      {
        id: "lm_metro_c6",
        cityId: "city_ahmedabad",
        localityId: "loc_navrangpura",
        slug: "commerce-six-road-metro",
        name: "Commerce Six Road Metro Station",
        category: "metro",
        lat: 23.037,
        lng: 72.5568,
        description: "Blue Line Metro station near HL College and St. Xavier's.",
      },
      {
        id: "lm_metro_thaltej",
        cityId: "city_ahmedabad",
        localityId: "loc_thaltej",
        slug: "thaltej-metro-station",
        name: "Thaltej Metro Station",
        category: "metro",
        lat: 23.0501,
        lng: 72.5023,
        description: "Blue Line Metro station connecting SG Highway & Thaltej.",
      },
      {
        id: "lm_metro_old_hc",
        cityId: "city_ahmedabad",
        localityId: "loc_ashram_road",
        slug: "old-high-court-metro",
        name: "Old High Court Metro Interchange",
        category: "metro",
        lat: 23.0365,
        lng: 72.5698,
        description: "Central Blue & Red Line interchange on Ashram Road.",
      },
      {
        id: "lm_metro_paldi",
        cityId: "city_ahmedabad",
        localityId: "loc_paldi",
        slug: "paldi-metro-station",
        name: "Paldi Metro Station",
        category: "metro",
        lat: 23.0114,
        lng: 72.5621,
        description: "Red Line Metro station serving Paldi & NID.",
      },
    ])
    .onConflictDoNothing();

  // 4. 16 Amenities
  const amenityList = [
    { id: "am_wifi", slug: "wifi", name: "High-Speed Wi-Fi", icon: "Wifi", category: "tech" },
    { id: "am_ac", slug: "ac", name: "Air Conditioning (AC)", icon: "Snowflake", category: "comfort" },
    { id: "am_food", slug: "food", name: "Meals / Mess Included", icon: "Utensils", category: "food" },
    { id: "am_veg", slug: "veg-only", name: "Pure Veg Kitchen", icon: "Leaf", category: "food" },
    { id: "am_attached_bath", slug: "attached-bath", name: "Attached Bathroom", icon: "Bath", category: "room" },
    { id: "am_laundry", slug: "laundry", name: "Laundry / Washing Machine", icon: "Shirt", category: "services" },
    { id: "am_housekeeping", slug: "housekeeping", name: "Daily Housekeeping", icon: "Sparkles", category: "services" },
    { id: "am_parking", slug: "parking", name: "Two-Wheeler Parking", icon: "Bike", category: "facility" },
    { id: "am_kitchen", slug: "kitchen", name: "Shared Kitchen", icon: "CookingPot", category: "food" },
    { id: "am_gym", slug: "gym", name: "Fitness / Gym Area", icon: "Dumbbell", category: "facility" },
    { id: "am_cctv", slug: "cctv", name: "CCTV in Common Areas", icon: "ShieldCheck", category: "safety" },
    { id: "am_power_backup", slug: "power-backup", name: "Power Backup", icon: "Zap", category: "facility" },
    { id: "am_study_desk", slug: "study-desk", name: "Study Desk & Chair", icon: "BookOpen", category: "room" },
    { id: "am_ro_water", slug: "ro-water", name: "RO Drinking Water", icon: "Droplets", category: "services" },
    { id: "am_biometric", slug: "biometric", name: "Biometric / Keycard Entry", icon: "KeyRound", category: "safety" },
    { id: "am_lift", slug: "lift", name: "Elevator / Lift", icon: "ArrowUpDown", category: "facility" },
  ];
  await db.insert(schema.amenities).values(amenityList).onConflictDoNothing();

  // 5. Data Sources
  await db
    .insert(schema.dataSources)
    .values([
      {
        id: "src_demo_seed",
        name: "PGMitra Development Demo Dataset",
        sourceType: "demo_seed",
        license: "MIT / Internal Sample",
        attribution: "Illustrative demo listings for local testing — not real properties.",
        isAuthorized: true,
      },
      {
        id: "src_owner_direct",
        name: "Direct Owner Submissions",
        sourceType: "owner_submission",
        license: "Owner Authorized",
        attribution: "Submitted directly by verified property owners.",
        isAuthorized: true,
      },
    ])
    .onConflictDoNothing();

  // 6. Users (use SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in production)
  const isProd =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.DATABASE_URL?.trim());
  const includeDemoData =
    !isProd &&
    (process.env.NODE_ENV === "test" || process.env.SEED_DEMO_DATA === "true");

  await seedSecureAdminCredentials(db);

  if (includeDemoData) {
    const demoPassword =
      process.env.SEED_DEMO_PASSWORD?.trim() || generateToken(24);
    const devPasswordHash = hashPassword(demoPassword);

    await db
      .insert(schema.users)
      .values([
        {
          id: "usr_owner_1",
          email: "owner@pgmitra.local",
          passwordHash: devPasswordHash,
          name: "Meera Shah",
          phone: "+91-98250-00001",
          role: "owner",
          occupation: "Property Owner",
          dpdpConsentAt: new Date(),
        },
        {
          id: "usr_owner_2",
          email: "kiran.hostel@pgmitra.local",
          passwordHash: devPasswordHash,
          name: "Kiran Desai",
          phone: "+91-98250-00002",
          role: "owner",
          occupation: "Hostel Operator",
          dpdpConsentAt: new Date(),
        },
        {
          id: "usr_seeker_1",
          email: "seeker@pgmitra.local",
          passwordHash: devPasswordHash,
          name: "Rohan Mehta",
          role: "seeker",
          occupation: "Software Engineer",
          bio: "Working near Prahlad Nagar, looking for a clean, quiet room.",
          dpdpConsentAt: new Date(),
        },
        {
          id: "usr_seeker_2",
          email: "ananya.student@pgmitra.local",
          passwordHash: devPasswordHash,
          name: "Ananya Joshi",
          role: "seeker",
          occupation: "CEPT Architecture Student",
          dpdpConsentAt: new Date(),
        },
        {
          id: "usr_seeker_3",
          email: "devansh.btech@pgmitra.local",
          passwordHash: devPasswordHash,
          name: "Devansh Parmar",
          role: "seeker",
          occupation: "B.Tech Student (GTU)",
          dpdpConsentAt: new Date(),
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(schema.ownerProfiles)
      .values([
        {
          id: "op_1",
          userId: "usr_owner_1",
          businessName: "Navrang Residency (Demo)",
          ownerType: "individual",
          citySlug: "ahmedabad",
          contactPhone: "+91-98250-00001",
          whatsappNumber: "919825000001",
          contactConsent: true,
          verificationStatus: "verified",
          verifiedAt: new Date(),
        },
        {
          id: "op_2",
          userId: "usr_owner_2",
          businessName: "WestEnd Co-Living (Demo)",
          ownerType: "operator",
          citySlug: "ahmedabad",
          contactPhone: "+91-98250-00002",
          whatsappNumber: "919825000002",
          contactConsent: false,
          verificationStatus: "pending",
        },
      ])
      .onConflictDoNothing();
  }

  // 7. Demo Properties (Test/Sandbox environments only — never in production)
  if (includeDemoData) {
  const demoProperties = [
    {
      id: "prop_1",
      slug: "navrang-scholars-pg-navrangpura",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_navrangpura",
      sourceId: "src_demo_seed",
      title: "Navrang Scholars PG (Demo)",
      description:
        "Bright, study-focused boys PG 400m from Gujarat University Metro Station and LD College of Engineering. Includes home-style Gujarati & North Indian pure-veg meals, high-speed fiber Wi-Fi, and quiet study tables.",
      propertyType: "pg",
      genderPolicy: "boys",
      listingBy: "owner",
      addressLine: "Near Commerce Six Road, Navrangpura, Ahmedabad",
      pinCode: "380009",
      lat: 23.0371,
      lng: 72.5558,
      minRent: 7500,
      maxRent: 11500,
      securityDeposit: 7500,
      electricityCharges: "AC charges extra as per sub-meter",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "Breakfast, Lunch/Tiffin & Dinner (Pure Veg)",
      furnishedStatus: "fully_furnished",
      curfewTime: "11:00 PM",
      visitorPolicy: "Parents & daytime visitors allowed in lounge",
      houseRules: JSON.stringify(["No smoking inside premises", "Quiet hours after 11 PM", "Valid college/office ID required"]),
      images: JSON.stringify(["/images/rooms/pg-double.svg", "/images/rooms/pg-single.svg", "/images/rooms/hostel-study.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 24,
      availableBeds: 4,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_veg", "am_laundry", "am_housekeeping", "am_study_desk", "am_ro_water", "am_cctv"],
      rooms: [
        { id: "rt_1a", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 9500, securityDeposit: 9500, totalBeds: 12, availableBeds: 2 },
        { id: "rt_1b", name: "Triple Sharing Non-AC", sharingCapacity: 3, isAc: false, attachedBathroom: false, monthlyRent: 7500, securityDeposit: 7500, totalBeds: 12, availableBeds: 2 },
      ],
    },
    {
      id: "prop_2",
      slug: "shanti-girls-hostel-satellite",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_satellite",
      sourceId: "src_demo_seed",
      title: "Shanti Girls Hostel & PG (Demo)",
      description:
        "Safe, warden-supervised girls PG near Shivranjani Cross Road. Biometric entry, CCTV in common corridors, nutritious pure-veg meals, and spacious balconies.",
      propertyType: "hostel",
      genderPolicy: "girls",
      listingBy: "owner",
      addressLine: "Shivranjani Cross Road, Satellite, Ahmedabad",
      pinCode: "380015",
      lat: 23.0252,
      lng: 72.5295,
      minRent: 8000,
      maxRent: 13000,
      securityDeposit: 8000,
      electricityCharges: "Included up to 100 units/room",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "3 fresh veg meals + evening tea",
      furnishedStatus: "fully_furnished",
      curfewTime: "10:30 PM",
      visitorPolicy: "Female guests & parents allowed in reception",
      houseRules: JSON.stringify(["Biometric check-in", "No overnight guests", "Pure vegetarian kitchen"]),
      images: JSON.stringify(["/images/rooms/pg-single.svg", "/images/rooms/pg-double.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 30,
      availableBeds: 6,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_veg", "am_attached_bath", "am_laundry", "am_cctv", "am_biometric", "am_ro_water"],
      rooms: [
        { id: "rt_2a", name: "Private Single AC", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 13000, securityDeposit: 13000, totalBeds: 6, availableBeds: 1 },
        { id: "rt_2b", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 9500, securityDeposit: 9500, totalBeds: 16, availableBeds: 3 },
        { id: "rt_2c", name: "Triple Sharing Non-AC", sharingCapacity: 3, isAc: false, attachedBathroom: true, monthlyRent: 8000, securityDeposit: 8000, totalBeds: 8, availableBeds: 2 },
      ],
    },
    {
      id: "prop_3",
      slug: "prahlad-hub-coliving-prahlad-nagar",
      ownerId: "usr_owner_2",
      cityId: "city_ahmedabad",
      localityId: "loc_prahlad_nagar",
      sourceId: "src_demo_seed",
      title: "Prahlad Hub Co-Living (Demo)",
      description:
        "Modern unisex co-living designed for IT & corporate professionals working along Corporate Road and SG Highway. Dedicated WFH lounge, dual-ISP fiber, and flexible notice period.",
      propertyType: "coliving",
      genderPolicy: "unisex",
      listingBy: "operator",
      addressLine: "100 Feet Anand Nagar Road, Prahlad Nagar, Ahmedabad",
      pinCode: "380015",
      lat: 23.0131,
      lng: 72.5092,
      minRent: 10500,
      maxRent: 16500,
      securityDeposit: 12000,
      electricityCharges: "Extra as per meter",
      foodIncluded: false,
      foodType: "none",
      mealDetails: "Fully equipped shared pantry & optional tiffin tie-up",
      furnishedStatus: "fully_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Daytime visitors allowed with ID entry",
      houseRules: JSON.stringify(["No smoking indoors", "1-month notice period", "Respect quiet WFH zones"]),
      images: JSON.stringify(["/images/rooms/coliving-lounge.svg", "/images/rooms/pg-single.svg"]),
      contactConsent: false,
      totalBeds: 40,
      availableBeds: 7,
      status: "published",
      verificationStatus: "unverified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_attached_bath", "am_laundry", "am_housekeeping", "am_kitchen", "am_gym", "am_power_backup", "am_lift", "am_parking"],
      rooms: [
        { id: "rt_3a", name: "Studio Private AC", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 16500, securityDeposit: 16500, totalBeds: 12, availableBeds: 2 },
        { id: "rt_3b", name: "Twin Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 10500, securityDeposit: 10500, totalBeds: 28, availableBeds: 5 },
      ],
    },
    {
      id: "prop_4",
      slug: "vastrapur-lakeview-rooms-vastrapur",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_vastrapur",
      sourceId: "src_demo_seed",
      title: "Vastrapur Lakeview Private Rooms (Demo)",
      description:
        "Independent furnished rooms in a quiet residential society 500m from Vastrapur Lake and IIM Ahmedabad. Ideal for postgrad students and researchers.",
      propertyType: "private_room",
      genderPolicy: "unisex",
      listingBy: "owner",
      addressLine: "Near Vastrapur Lake, IIM Road, Ahmedabad",
      pinCode: "380015",
      lat: 23.0352,
      lng: 72.5309,
      minRent: 11000,
      maxRent: 14500,
      securityDeposit: 11000,
      electricityCharges: "Direct Torrent Power bill split",
      foodIncluded: false,
      foodType: "veg_nonveg",
      mealDetails: "Full kitchen access; cook available on shared basis",
      furnishedStatus: "fully_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Visitors allowed till 9 PM",
      houseRules: JSON.stringify(["Society quiet hours 11 PM - 7 AM", "Keep kitchen clean"]),
      images: JSON.stringify(["/images/rooms/shared-flat.svg", "/images/rooms/pg-single.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 6,
      availableBeds: 2,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_attached_bath", "am_kitchen", "am_parking", "am_study_desk", "am_ro_water"],
      rooms: [
        { id: "rt_4a", name: "Master Private Room", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 14500, securityDeposit: 14500, totalBeds: 2, availableBeds: 1 },
        { id: "rt_4b", name: "Standard Private Room", sharingCapacity: 1, isAc: false, attachedBathroom: false, monthlyRent: 11000, securityDeposit: 11000, totalBeds: 4, availableBeds: 1 },
      ],
    },
    {
      id: "prop_5",
      slug: "chandkheda-tech-hostel-chandkheda",
      ownerId: "usr_owner_2",
      cityId: "city_ahmedabad",
      localityId: "loc_chandkheda",
      sourceId: "src_demo_seed",
      title: "Chandkheda Tech Hostel (Demo)",
      description:
        "Budget-friendly student hostel walking distance from VGEC & GTU Chandkheda. Clean rooms, study hall, RO water, and two-wheeler parking.",
      propertyType: "hostel",
      genderPolicy: "boys",
      listingBy: "operator",
      addressLine: "Visat-Gandhinagar Highway, Chandkheda, Ahmedabad",
      pinCode: "382424",
      lat: 23.1072,
      lng: 72.5952,
      minRent: 5200,
      maxRent: 7500,
      securityDeposit: 5000,
      electricityCharges: "Included for Non-AC; AC extra",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "Breakfast, Lunch & Dinner included",
      furnishedStatus: "semi_furnished",
      curfewTime: "11:00 PM",
      visitorPolicy: "Visitors in common lounge",
      houseRules: JSON.stringify(["College ID mandatory", "No alcohol or smoking"]),
      images: JSON.stringify(["/images/rooms/hostel-study.svg", "/images/rooms/pg-double.svg"]),
      contactConsent: false,
      totalBeds: 48,
      availableBeds: 9,
      status: "published",
      verificationStatus: "unverified",
      isDemo: true,
      amenities: ["am_wifi", "am_food", "am_veg", "am_parking", "am_study_desk", "am_ro_water", "am_cctv", "am_power_backup"],
      rooms: [
        { id: "rt_5a", name: "Double Sharing Non-AC", sharingCapacity: 2, isAc: false, attachedBathroom: false, monthlyRent: 6800, securityDeposit: 5000, totalBeds: 24, availableBeds: 5 },
        { id: "rt_5b", name: "Triple Sharing Non-AC", sharingCapacity: 3, isAc: false, attachedBathroom: false, monthlyRent: 5200, securityDeposit: 5000, totalBeds: 24, availableBeds: 4 },
      ],
    },
    {
      id: "prop_6",
      slug: "thaltej-metro-shared-flat-thaltej",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_thaltej",
      sourceId: "src_demo_seed",
      title: "Thaltej Metro 3BHK Shared Flat (Demo)",
      description:
        "Sunlit 3BHK apartment 350m from Thaltej Metro Station. Looking for working professionals to occupy 2 available private bedrooms. Modular kitchen, washing machine, and covered parking.",
      propertyType: "shared_apartment",
      genderPolicy: "girls",
      listingBy: "owner",
      addressLine: "Near Thaltej Metro Station, SG Highway, Ahmedabad",
      pinCode: "380059",
      lat: 23.0499,
      lng: 72.5038,
      minRent: 9500,
      maxRent: 12000,
      securityDeposit: 15000,
      electricityCharges: "Split equally among flatmates",
      foodIncluded: false,
      foodType: "veg_only",
      mealDetails: "Shared vegetarian kitchen with maid/cook option",
      furnishedStatus: "fully_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Female friends welcome",
      houseRules: JSON.stringify(["Pure veg cooking", "Split utility & maid bills equally"]),
      images: JSON.stringify(["/images/rooms/shared-flat.svg", "/images/rooms/coliving-lounge.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 3,
      availableBeds: 2,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_attached_bath", "am_laundry", "am_kitchen", "am_parking", "am_lift", "am_ro_water"],
      rooms: [
        { id: "rt_6a", name: "Private Room with Balcony", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 12000, securityDeposit: 15000, totalBeds: 1, availableBeds: 1 },
        { id: "rt_6b", name: "Private Room (Dedicated Bath)", sharingCapacity: 1, isAc: true, attachedBathroom: false, monthlyRent: 9500, securityDeposit: 15000, totalBeds: 2, availableBeds: 1 },
      ],
    },
    {
      id: "prop_7",
      slug: "bodakdev-executive-coliving-bodakdev",
      ownerId: "usr_owner_2",
      cityId: "city_ahmedabad",
      localityId: "loc_bodakdev",
      sourceId: "src_demo_seed",
      title: "Bodakdev Executive Co-Living (Demo)",
      description:
        "Quiet, modern co-living near Judges Bungalow & Sindhu Bhavan Road. High-speed backup internet, daily housekeeping, and biometric access.",
      propertyType: "coliving",
      genderPolicy: "unisex",
      listingBy: "operator",
      addressLine: "Judges Bungalow Road, Bodakdev, Ahmedabad",
      pinCode: "380054",
      lat: 23.0381,
      lng: 72.5136,
      minRent: 11000,
      maxRent: 17000,
      securityDeposit: 12000,
      electricityCharges: "Extra as per sub-meter",
      foodIncluded: true,
      foodType: "veg_nonveg",
      mealDetails: "Optional breakfast & dinner plan",
      furnishedStatus: "fully_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Daytime visitors allowed",
      houseRules: JSON.stringify(["No loud music after 10:30 PM", "ID verification at check-in"]),
      images: JSON.stringify(["/images/rooms/coliving-lounge.svg", "/images/rooms/pg-double.svg"]),
      contactConsent: false,
      totalBeds: 32,
      availableBeds: 5,
      status: "published",
      verificationStatus: "unverified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_attached_bath", "am_laundry", "am_housekeeping", "am_gym", "am_biometric", "am_lift", "am_power_backup"],
      rooms: [
        { id: "rt_7a", name: "Executive Single AC", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 17000, securityDeposit: 17000, totalBeds: 10, availableBeds: 2 },
        { id: "rt_7b", name: "Twin Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 11000, securityDeposit: 11000, totalBeds: 22, availableBeds: 3 },
      ],
    },
    {
      id: "prop_8",
      slug: "paldi-riverfront-girls-pg-paldi",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_paldi",
      sourceId: "src_demo_seed",
      title: "Paldi Riverfront Girls PG (Demo)",
      description:
        "Peaceful girls PG 600m from NID and Paldi Metro Station. Ideal for design and commerce students.",
      propertyType: "pg",
      genderPolicy: "girls",
      listingBy: "owner",
      addressLine: "Near Tagore Hall, Paldi, Ahmedabad",
      pinCode: "380007",
      lat: 23.0128,
      lng: 72.5661,
      minRent: 7000,
      maxRent: 10500,
      securityDeposit: 7000,
      electricityCharges: "Included for fans/lights; AC extra",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "Home-cooked breakfast & dinner",
      furnishedStatus: "fully_furnished",
      curfewTime: "10:30 PM",
      visitorPolicy: "Parents & female visitors in common room",
      houseRules: JSON.stringify(["Pure veg food", "Warden on premises"]),
      images: JSON.stringify(["/images/rooms/pg-double.svg", "/images/rooms/pg-single.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 18,
      availableBeds: 3,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_veg", "am_laundry", "am_ro_water", "am_cctv", "am_study_desk"],
      rooms: [
        { id: "rt_8a", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 10500, securityDeposit: 10500, totalBeds: 10, availableBeds: 2 },
        { id: "rt_8b", name: "Triple Sharing Non-AC", sharingCapacity: 3, isAc: false, attachedBathroom: false, monthlyRent: 7000, securityDeposit: 7000, totalBeds: 8, availableBeds: 1 },
      ],
    },
    {
      id: "prop_9",
      slug: "cg-road-corporate-pg-cg-road",
      ownerId: "usr_owner_2",
      cityId: "city_ahmedabad",
      localityId: "loc_cg_road",
      sourceId: "src_demo_seed",
      title: "CG Road Corporate PG (Demo)",
      description:
        "Central location off CG Road near Mithakhali and Navrangpura. Popular with CA articles, bank trainees, and office professionals.",
      propertyType: "pg",
      genderPolicy: "boys",
      listingBy: "owner",
      addressLine: "Off CG Road, Mithakhali, Ahmedabad",
      pinCode: "380009",
      lat: 23.0289,
      lng: 72.5612,
      minRent: 7800,
      maxRent: 12500,
      securityDeposit: 8000,
      electricityCharges: "Extra as per meter",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "Breakfast & Dinner included",
      furnishedStatus: "fully_furnished",
      curfewTime: "11:30 PM",
      visitorPolicy: "No overnight guests",
      houseRules: JSON.stringify(["No smoking", "ID verification required"]),
      images: JSON.stringify(["/images/rooms/pg-single.svg", "/images/rooms/hostel-study.svg"]),
      contactConsent: false,
      totalBeds: 22,
      availableBeds: 4,
      status: "published",
      verificationStatus: "unverified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_veg", "am_housekeeping", "am_parking", "am_power_backup"],
      rooms: [
        { id: "rt_9a", name: "Single AC", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 12500, securityDeposit: 12500, totalBeds: 6, availableBeds: 1 },
        { id: "rt_9b", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: false, monthlyRent: 7800, securityDeposit: 8000, totalBeds: 16, availableBeds: 3 },
      ],
    },
    {
      id: "prop_10",
      slug: "naranpura-metro-boys-pg-naranpura",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_naranpura",
      sourceId: "src_demo_seed",
      title: "Naranpura Metro Boys PG (Demo)",
      description:
        "Clean, homestyle PG in Naranpura near Vijaynagar / AEC Red Line Metro. Great for competitive exam aspirants and college students.",
      propertyType: "pg",
      genderPolicy: "boys",
      listingBy: "owner",
      addressLine: "Near AEC Cross Road, Naranpura, Ahmedabad",
      pinCode: "380013",
      lat: 23.0565,
      lng: 72.5562,
      minRent: 6200,
      maxRent: 9000,
      securityDeposit: 6000,
      electricityCharges: "Included for Non-AC",
      foodIncluded: true,
      foodType: "veg_only",
      mealDetails: "3 meals included",
      furnishedStatus: "fully_furnished",
      curfewTime: "11:00 PM",
      visitorPolicy: "Parents welcome",
      houseRules: JSON.stringify(["Quiet study environment", "Pure veg"]),
      images: JSON.stringify(["/images/rooms/pg-double.svg", "/images/rooms/hostel-study.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 16,
      availableBeds: 3,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_food", "am_veg", "am_laundry", "am_study_desk", "am_ro_water", "am_parking"],
      rooms: [
        { id: "rt_10a", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 9000, securityDeposit: 9000, totalBeds: 8, availableBeds: 1 },
        { id: "rt_10b", name: "Triple Sharing Non-AC", sharingCapacity: 3, isAc: false, attachedBathroom: false, monthlyRent: 6200, securityDeposit: 6000, totalBeds: 8, availableBeds: 2 },
      ],
    },
    {
      id: "prop_11",
      slug: "bopal-serenity-shared-apartment-bopal",
      ownerId: "usr_owner_1",
      cityId: "city_ahmedabad",
      localityId: "loc_bopal",
      sourceId: "src_demo_seed",
      title: "Bopal Serenity 2BHK Flatshare (Demo)",
      description:
        "Spacious 2BHK flat in Bopal with balcony, modular kitchen, and washing machine. One private bedroom available for a working professional.",
      propertyType: "shared_apartment",
      genderPolicy: "boys",
      listingBy: "owner",
      addressLine: "Near Bopal Cross Road, Bopal, Ahmedabad",
      pinCode: "380058",
      lat: 23.0338,
      lng: 72.4671,
      minRent: 7000,
      maxRent: 7500,
      securityDeposit: 10000,
      electricityCharges: "Split equally",
      foodIncluded: false,
      foodType: "veg_nonveg",
      mealDetails: "Shared kitchen",
      furnishedStatus: "semi_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Friends allowed till 10 PM",
      houseRules: JSON.stringify(["No smoking indoors", "Keep common areas tidy"]),
      images: JSON.stringify(["/images/rooms/shared-flat.svg"]),
      contactConsent: true,
      contactPhone: "+91-98250-00001",
      whatsappNumber: "919825000001",
      totalBeds: 2,
      availableBeds: 1,
      status: "published",
      verificationStatus: "verified",
      isDemo: true,
      amenities: ["am_wifi", "am_kitchen", "am_laundry", "am_parking", "am_lift"],
      rooms: [
        { id: "rt_11a", name: "Private Bedroom", sharingCapacity: 1, isAc: false, attachedBathroom: true, monthlyRent: 7500, securityDeposit: 10000, totalBeds: 1, availableBeds: 1 },
      ],
    },
    {
      id: "prop_12",
      slug: "sg-highway-horizon-pg-sg-highway",
      ownerId: "usr_owner_2",
      cityId: "city_ahmedabad",
      localityId: "loc_sg_highway",
      sourceId: "src_demo_seed",
      title: "SG Highway Horizon PG (Demo)",
      description:
        "Well-located PG near Pakwan Cross Road & SG Highway IT Corridor. Easy commute to Bodakdev, Thaltej, and Prahlad Nagar.",
      propertyType: "pg",
      genderPolicy: "unisex",
      listingBy: "operator",
      addressLine: "Near Pakwan Cross Road, SG Highway, Ahmedabad",
      pinCode: "380054",
      lat: 23.0389,
      lng: 72.5079,
      minRent: 8500,
      maxRent: 14000,
      securityDeposit: 10000,
      electricityCharges: "Sub-meter",
      foodIncluded: true,
      foodType: "veg_nonveg",
      mealDetails: "Breakfast & Dinner included",
      furnishedStatus: "fully_furnished",
      curfewTime: "No curfew",
      visitorPolicy: "Common lounge only",
      houseRules: JSON.stringify(["Biometric entry", "1 month notice"]),
      images: JSON.stringify(["/images/rooms/coliving-lounge.svg", "/images/rooms/pg-double.svg"]),
      contactConsent: false,
      totalBeds: 28,
      availableBeds: 5,
      status: "published",
      verificationStatus: "unverified",
      isDemo: true,
      amenities: ["am_wifi", "am_ac", "am_food", "am_attached_bath", "am_housekeeping", "am_power_backup", "am_biometric"],
      rooms: [
        { id: "rt_12a", name: "Single AC", sharingCapacity: 1, isAc: true, attachedBathroom: true, monthlyRent: 14000, securityDeposit: 14000, totalBeds: 8, availableBeds: 2 },
        { id: "rt_12b", name: "Double Sharing AC", sharingCapacity: 2, isAc: true, attachedBathroom: true, monthlyRent: 8500, securityDeposit: 8500, totalBeds: 20, availableBeds: 3 },
      ],
    },
  ];

  for (const prop of demoProperties) {
    const { amenities: amIds, rooms, ...propData } = prop;
    await db.insert(schema.properties).values(propData).onConflictDoNothing();
    for (const r of rooms) {
      await db
        .insert(schema.roomTypes)
        .values({ ...r, propertyId: prop.id })
        .onConflictDoNothing();
    }
    for (const amId of amIds) {
      await db
        .insert(schema.propertyAmenities)
        .values({ propertyId: prop.id, amenityId: amId })
        .onConflictDoNothing();
    }
  }

  // 8. Demo Roommate Profiles
  await db
    .insert(schema.roommateProfiles)
    .values([
      {
        id: "rm_1",
        userId: "usr_seeker_1",
        cityId: "city_ahmedabad",
        listingMode: "room_wanted",
        headline: "Software Engineer looking for 1 room in 2BHK/3BHK near Prahlad Nagar or Satellite",
        bio: "25yo working in SaaS on Corporate Road. Non-smoker, clean, cooks simple veg meals on weekends, hybrid work schedule.",
        occupationType: "working_professional",
        gender: "male",
        preferredLocalities: JSON.stringify(["prahlad-nagar", "satellite", "bodakdev"]),
        budgetMin: 7000,
        budgetMax: 12000,
        preferredAccommodation: "shared_apartment",
        foodPreference: "veg",
        smokingPreference: "non_smoker",
        sleepSchedule: "early_bird",
        cleanlinessLevel: 5,
        wfhFrequency: "sometimes",
        expenseSharing: "split_equally",
        openToTeamUp: true,
        isVisible: true,
        isDemo: true,
        status: "published",
      },
      {
        id: "rm_2",
        userId: "usr_seeker_2",
        cityId: "city_ahmedabad",
        listingMode: "room_available",
        headline: "1 sunlit room available in 2BHK near Navrangpura / CEPT (Girls only)",
        bio: "Master's student at CEPT University. Looking for a tidy, respectful female flatmate who values quiet study evenings.",
        occupationType: "student",
        gender: "female",
        preferredLocalities: JSON.stringify(["navrangpura", "vastrapur", "ambawadi"]),
        budgetMin: 8000,
        budgetMax: 11000,
        preferredAccommodation: "shared_apartment",
        foodPreference: "veg",
        smokingPreference: "non_smoker",
        sleepSchedule: "night_owl",
        cleanlinessLevel: 4,
        wfhFrequency: "always",
        expenseSharing: "split_equally",
        openToTeamUp: false,
        isVisible: true,
        isDemo: true,
        status: "published",
      },
      {
        id: "rm_3",
        userId: "usr_seeker_3",
        cityId: "city_ahmedabad",
        listingMode: "room_wanted",
        headline: "B.Tech final-year student seeking shared flat or PG partner in Chandkheda / Motera",
        bio: "Studying at VGEC Chandkheda. Easy-going, prefers early mornings, non-smoker, open to teaming up for a 2BHK.",
        occupationType: "student",
        gender: "male",
        preferredLocalities: JSON.stringify(["chandkheda", "motera", "gota"]),
        budgetMin: 4500,
        budgetMax: 7500,
        preferredAccommodation: "pg",
        foodPreference: "veg",
        smokingPreference: "non_smoker",
        sleepSchedule: "early_bird",
        cleanlinessLevel: 4,
        wfhFrequency: "never",
        expenseSharing: "split_equally",
        openToTeamUp: true,
        isVisible: true,
        isDemo: true,
        status: "published",
      },
    ])
    .onConflictDoNothing();
  }

  // 9. Local Ahmedabad Accommodation Guides
  await db
    .insert(schema.articles)
    .values([
      {
        id: "art_1",
        slug: "best-areas-for-students-in-ahmedabad",
        title: "Best Areas for Students in Ahmedabad: Navrangpura, Chandkheda & Vastrapur Compared",
        excerpt:
          "Compare rent ranges, metro access, food options, and college proximity across Ahmedabad's top student neighbourhoods.",
        content: `## Choosing the Right Student Neighbourhood in Ahmedabad

Picking a PG or hostel in Ahmedabad comes down to three practical trade-offs: daily commute time to your campus, whether meals are included in the rent, and how much you want to spend per month. Most student accommodations cluster around three distinct corridors.

### 1. Navrangpura & University Area (PIN 380009)
- **Best for:** Students at Gujarat University, CEPT University, L.D. College of Engineering, St. Xavier's College, and H.L. College of Commerce.
- **Typical PG Rent:** ₹6,500 – ₹13,500/month depending on sharing (triple, double, or single) and AC availability.
- **Transit:** Direct Blue Line Metro access at Gujarat University and Commerce Six Road stations, plus frequent AMTS and BRTS buses along CG Road and University Road.
- **What to expect:** High walkability to libraries, coaching centres, and tiffin services. Older buildings may have stricter gate timings and separate AC sub-meters.

### 2. Vastrapur & Satellite (PIN 380015)
- **Best for:** IIM Ahmedabad, management/design students, and coaching institute aspirants near Drive-In Road and Shivranjani.
- **Typical PG Rent:** ₹7,000 – ₹14,500/month.
- **Highlights:** Abundant cafés, Vastrapur Lake, supermarkets, and quick access to SG Highway.
- **Trade-off:** Rents are noticeably higher than Chandkheda or Sabarmati, especially for single or AC twin-sharing rooms.

### 3. Chandkheda & Motera (PIN 382424 / 380005)
- **Best for:** GTU, Vishwakarma Government Engineering College (VGEC), and students commuting north toward Gandhinagar campuses.
- **Typical PG Rent:** ₹4,500 – ₹9,500/month, making it one of the most budget-friendly student zones in the city.
- **Transit:** Red Line Metro connectivity from Motera Stadium and Sabarmati stations.

### How to Decide Quickly
- **If you want zero commute to Gujarat University/CEPT:** Start in Navrangpura or Gulbai Tekra.
- **If you want lower monthly rent without sacrificing Metro access:** Compare Naranpura, Sabarmati, and Chandkheda along the Red Line.
- **Before paying any advance:** Always visit the room in person and confirm written terms directly with the owner or warden.`,
        category: "guide",
        citySlug: "ahmedabad",
        readingTimeMins: 5,
        isPublished: true,
      },
      {
        id: "art_2",
        slug: "ahmedabad-metro-commute-guide-for-pg-seekers",
        title: "Using the Ahmedabad Metro (Blue & Red Lines) to Cut Your Daily PG Commute",
        excerpt:
          "How to pick a budget-friendly PG along the Red or Blue Metro lines instead of paying peak SG Highway rents.",
        content: `## Smart Renting Along Ahmedabad Metro Corridors

If your college is in Navrangpura or your office is near SG Highway or Ashram Road, you do not always have to pay peak-locality rents. Choosing a PG or shared flat within a 10–15 minute walk or auto ride of an Ahmedabad Metro station can reduce monthly rent by ₹2,000–₹4,000 while keeping your commute predictable.

### Blue Line (East–West Corridor: Thaltej Gam ↔ Vastral Gam)
- **Key Student & Work Stops:** Thaltej, Doordarshan Kendra, Gurukul Road, Gujarat University, Commerce Six Road, Stadium, Old High Court, and Kalupur Railway Station.
- **Smart Residential Picks:** Look at **Naranpura**, **Gurukul**, or **Vastral** if Navrangpura and Thaltej PGs exceed your budget.

### Red Line (North–South Corridor: APMC ↔ Motera Stadium)
- **Key Stops:** Paldi, Gandhigram, Old High Court, Usmanpura, Vijay Nagar, Wadaj, Ranip, Sabarmati, and Motera Stadium.
- **Smart Residential Picks:** **Paldi** and **Sabarmati** offer quieter residential lanes and lower per-bed rents compared to CG Road or Prahlad Nagar.

### Using the Old High Court Interchange
- **Why it matters:** Old High Court is the interchange connecting the North–South Red Line and East–West Blue Line. Living anywhere near a Red Line station lets you reach Gujarat University or Thaltej with one simple platform transfer.

### Practical Last-Mile Check
- Before finalizing a PG, test the actual walk from the nearest Metro gate to the building entrance after 8:00 PM to check street lighting and shared-auto availability.`,
        category: "transit",
        citySlug: "ahmedabad",
        readingTimeMins: 4,
        isPublished: true,
      },
      {
        id: "art_3",
        slug: "pg-checklist-before-paying-deposit-ahmedabad",
        title: "12-Point Checklist Before Paying a PG Security Deposit in Ahmedabad",
        excerpt:
          "Verify electricity sub-meters, notice periods, pure-veg/non-veg kitchen rules, and water supply before finalizing your stay.",
        content: `## Protect Yourself Before Moving In

Paying a security deposit before verifying the room and written terms is the most common source of PG disputes. Use this 12-point inspection checklist during your in-person visit in Ahmedabad:

1. **Confirm Deposit Amount & Refund Timeline:** Most Ahmedabad PGs ask for 1 month's rent as security deposit. Ask how many days after checkout the deposit is refunded and whether bank transfer is used.

2. **Get Notice Period Rules in Writing:** Standard notice periods are 15 to 30 days. Clarify whether leaving mid-month forfeits the full month's rent or is pro-rated.

3. **Check AC & Electricity Sub-Meter Rates:** Non-AC beds often include basic fan/light electricity, while AC rooms almost always charge separately per unit via a room sub-meter. Confirm the per-unit rate before moving in.

4. **Inspect Water Quality & Summer Supply:** Ask whether RO drinking water is available on every floor and whether municipal/borewell water runs reliably during peak April–June summer afternoons.

5. **Verify Meal Timings, Quality & Weekend Rules:** Confirm how many meals are included (2 vs 3), whether lunch tiffins are packed for college/office hours, and whether Sunday dinner is served.

6. **Test Wi-Fi Speed Inside the Room:** Stand inside the actual room you will occupy (not the reception desk) and test mobile signal plus Wi-Fi stability if you attend online classes or work from home.

7. **Check Gate Curfew & Visitor Policies:** Many Boys and Girls PGs in Navrangpura, Paldi, and Satellite enforce late-evening entry rules or biometric attendance. Verify these match your schedule.

8. **Inspect Bathroom Ventilation & Cleaning Frequency:** Ask how often rooms and shared washrooms are cleaned and whether housekeeping is included in the monthly rent.

9. **Verify Laundry & Ironing Arrangements:** Confirm whether a washing machine is shared on the terrace/utility area or if laundry is outsourced at an extra monthly charge.

10. **Check Two-Wheeler Parking & Security:** If you ride a scooter or bike, verify covered parking availability, CCTV coverage at the entrance, and whether parking incurs an extra fee.

11. **Inspect Lockers, Mattresses & Power Backup:** Check that cupboards have working locks, mattresses are clean, and inverter/DG backup covers fans and Wi-Fi routers during power cuts.

12. **Never Pay an Advance Without Visiting:** Always inspect the exact bed and room in daylight, meet the owner or authorized warden, and insist on a written/UPI receipt referencing the property name.

*Note: This checklist is for general informational purposes only and is not legal advice. StaySetu is a free discovery directory and does not act as a broker, landlord, or escrow agent. Consult a qualified legal professional if you need a formal rental or leave-and-license agreement.*`,
        category: "safety",
        citySlug: "ahmedabad",
        readingTimeMins: 6,
        isPublished: true,
      },
      {
        id: "art_4",
        slug: "gtu-chandkheda-motera-pg-guide",
        title: "GTU & VGEC Chandkheda PG Guide: Budget Stays, Red Line Metro & Daily Commute",
        excerpt:
          "How engineering students around GTU and VGEC Chandkheda can compare PGs, hostels, and shared flats in Chandkheda, Motera, and Sabarmati.",
        content: `## Finding Student Stays Around Chandkheda & Motera

Chandkheda (PIN 382424) and neighbouring Motera (PIN 380005) form Ahmedabad's primary northern student hub, serving GTU, VGEC, and students who also commute toward Gandhinagar.

### Typical Monthly Budgets
- **Triple/Four-Sharing Non-AC PG:** Roughly ₹4,500 – ₹6,500/month, often including basic meals.
- **Double-Sharing AC PG or Hostel:** Roughly ₹7,000 – ₹9,500/month (with AC electricity frequently billed via sub-meter).
- **2BHK/3BHK Shared Flat:** Splitting a flat with classmates can lower per-person rent, though you will manage cooking, Wi-Fi, and utility bills separately.

### Neighbourhood Comparison
- **Chandkheda (Near Visat Circle / IOC Road):** Closest to VGEC and GTU; plenty of budget messes, stationery shops, and student PGs.
- **Motera:** Direct access to the Red Line Metro (Motera Stadium station) and newer apartment societies.
- **Sabarmati:** Slightly closer to central Ahmedabad with quick BRTS and Red Line Metro connections.

### Practical Checks Before Moving In
- Confirm whether college-hour lunch tiffins are packed on weekdays.
- Check summer water availability and inverter backup for study hours.
- Verify the exact walking or shared-auto time to your campus gate during morning peak hours.`,
        category: "guide",
        citySlug: "ahmedabad",
        readingTimeMins: 4,
        isPublished: true,
      },
      {
        id: "art_5",
        slug: "sg-highway-prahlad-nagar-coliving-vs-pg-guide",
        title: "SG Highway, Prahlad Nagar & Bodakdev: Co-Living vs PG Guide for Working Professionals",
        excerpt:
          "Compare plug-and-play co-living spaces, private rooms, and traditional PGs near Ahmedabad's major corporate and IT corridors.",
        content: `## Choosing Between Co-Living, Private Rooms & PGs Near SG Highway

Working professionals along SG Highway, Prahlad Nagar, Makarba, and Bodakdev usually weigh convenience against monthly cost. Each format fits a different routine.

### 1. Traditional PGs
- **Best for:** Early-career professionals prioritizing lower monthly cost and included meals.
- **Typical Rent:** ₹7,500 – ₹12,500/month depending on sharing and AC.
- **Watch-outs:** Fixed meal timings, guest restrictions, and gate rules that may not suit late shifts.

### 2. Co-Living Spaces
- **Best for:** Professionals who want zero-curfew access, housekeeping, high-speed Wi-Fi, and flexible single/twin rooms without buying furniture.
- **Typical Rent:** ₹10,000 – ₹18,000+/month; food is often optional or pay-per-meal.
- **Watch-outs:** Check lock-in periods, notice period rules, and separate electricity/maintenance charges in writing.

### 3. Private Rooms in Shared Flats
- **Best for:** Remote/hybrid workers needing a quiet room and full kitchen control.
- **Budget Tip:** Look one neighbourhood inward—such as **Vejalpur**, **Jodhpur**, or **Naranpura**—if Prahlad Nagar and Bodakdev rents stretch your budget.`,
        category: "guide",
        citySlug: "ahmedabad",
        readingTimeMins: 5,
        isPublished: true,
      },
      {
        id: "art_6",
        slug: "navrangpura-gujarat-university-accommodation-guide",
        title: "Navrangpura & Gujarat University Corridor: Hostels, PGs & Shared Flats Compared",
        excerpt:
          "A practical breakdown of sub-localities around Gujarat University, CEPT, and LD Engineering for students and interns.",
        content: `## Navigating the Navrangpura Student Belt (PIN 380009)

Navrangpura is Ahmedabad's busiest academic neighbourhood, surrounded by Gujarat University, CEPT University, L.D. College of Engineering, St. Xavier's College, and H.L. College of Commerce.

### Sub-Areas to Know
- **University Road & Vijay Cross Road:** Shortest walk to Gujarat University and CEPT; higher demand means rooms fill quickly before July/August admissions.
- **Commerce Six Road & CG Road Lanes:** Strong Blue Line Metro access, coaching institutes, and tiffin options.
- **Gulbai Tekra & Panjrapole:** Quieter residential pockets with a mix of independent PGs and shared 2BHK flats.

### How to Avoid Common Surprises
- **Ask about sub-meter billing:** Many Navrangpura PGs quote a base rent without AC electricity.
- **Check noise & ventilation:** Properties facing main crossroads can be noisy; inspect the exact room window and ventilation before committing.
- **Compare total monthly cost:** Use StaySetu's free Cost Calculator under Tools to add laundry, tiffin, and AC units before comparing two PGs.`,
        category: "guide",
        citySlug: "ahmedabad",
        readingTimeMins: 5,
        isPublished: true,
      },
      {
        id: "art_7",
        slug: "gift-city-commute-ahmedabad-pg-localities",
        title: "GIFT City Commuters: Best Ahmedabad Localities & Transit Routes for Daily Travel",
        excerpt:
          "Where GIFT City interns and professionals stay in North Ahmedabad to balance rent, city amenities, and daily commute time.",
        content: `## Balancing GIFT City Commute with Ahmedabad Living

Many professionals and interns working in GIFT City prefer staying in North Ahmedabad—especially if they want urban cafés, hospitals, and weekend connectivity—while keeping their morning commute manageable.

### Top North Ahmedabad Base Localities
- **Chandkheda (PIN 382424):** Positioned right along the northern exit toward Gandhinagar, offering affordable PGs, shared flats, and quick highway access.
- **Motera (PIN 380005):** Combines Red Line Metro access back into central Ahmedabad with modern residential societies.
- **Sabarmati & Ranip:** Slightly farther south, useful if you want lower rents and direct Red Line Metro or BRTS links.

### Commute & Budget Checks
- Test your exact door-to-office travel mode (company shuttle, Metro + feeder, or two-wheeler) during weekday morning hours before signing a 6- or 11-month stay.
- Confirm whether covered two-wheeler or car parking is included if you drive daily to Gandhinagar.`,
        category: "transit",
        citySlug: "ahmedabad",
        readingTimeMins: 4,
        isPublished: true,
      },
    ])
    .onConflictDoNothing();

  // 10. AdSense Placements (ALL DISABLED BY DEFAULT)
  await db
    .insert(schema.adPlacements)
    .values([
      {
        id: "ad_home_mid",
        slotKey: "homepage_mid",
        label: "Homepage Mid Content",
        locationDescription: "Between popular neighbourhoods and local guides on homepage",
        minHeightPx: 90,
        isEnabled: false,
      },
      {
        id: "ad_search_inline",
        slotKey: "search_feed",
        label: "Search Results Inline",
        locationDescription: "After every 6th listing card on search results",
        minHeightPx: 120,
        isEnabled: false,
      },
      {
        id: "ad_property_sidebar",
        slotKey: "property_sidebar",
        label: "Property Detail Sidebar",
        locationDescription: "Below owner inquiry box (kept clear of Call/WhatsApp buttons)",
        minHeightPx: 250,
        isEnabled: false,
      },
      {
        id: "ad_guide_article",
        slotKey: "guide_article",
        label: "Guide Article Content",
        locationDescription: "In-article placement on locality and accommodation guides",
        minHeightPx: 90,
        isEnabled: false,
      },
    ])
    .onConflictDoNothing();

  // 11. Platform Settings (Global ads OFF by default)
  await db
    .insert(schema.platformSettings)
    .values([
      { key: "ads_global_enabled", value: "false" },
      { key: "adsense_publisher_id", value: "" },
      { key: "require_moderation_for_new_listings", value: "true" },
      { key: "default_city_slug", value: "ahmedabad" },
    ])
    .onConflictDoNothing();

  // 12. Deduplicated Ahmedabad Leads (idempotent; skips existing properties)
  await importLeads(db);
}
