import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const DEFAULT_AUTHORS = [
  {
    id: "auth_editorial",
    slug: "staysetu-editorial",
    name: "StaySetu Editorial Desk",
    roleTitle: "Ahmedabad Housing & Rental Research Team",
    bio: "Researches zero-brokerage PG accommodations, hostel safety standards, metro commutes, and rental agreements across Ahmedabad.",
    credentials: "Local Ahmedabad Housing & Tenant Advisory",
  },
  {
    id: "auth_campus",
    slug: "campus-housing-desk",
    name: "Campus & Commute Desk",
    roleTitle: "Student Accommodation Specialist",
    bio: "Covers university-adjacent localities including Navrangpura, Chandkheda, Vastrapur, and Bopal with verified commute and budget breakdowns.",
    credentials: "Student Housing & Transit Research",
  },
];

export const DEFAULT_CATEGORIES = [
  {
    id: "cat_pg_guides",
    slug: "pg-hostel-guides",
    name: "PG & Hostel Guides",
    description: "Practical guides on choosing, inspecting, and living in PGs and hostels.",
    displayOrder: 1,
  },
  {
    id: "cat_localities",
    slug: "locality-guides",
    name: "Locality Deep Dives",
    description: "Neighbourhood comparisons, rent ranges, and transit access across Ahmedabad.",
    displayOrder: 2,
  },
  {
    id: "cat_safety",
    slug: "tenant-safety",
    name: "Tenant Rights & Safety",
    description: "Security deposit protection, rental agreements, and verification checklists.",
    displayOrder: 3,
  },
  {
    id: "cat_roommates",
    slug: "roommate-coliving",
    name: "Roommates & Co-Living",
    description: "Shared flatmate compatibility, house rules, and co-living comparisons.",
    displayOrder: 4,
  },
  {
    id: "cat_budget",
    slug: "budget-planning",
    name: "Budget & Cost Planning",
    description: "Monthly cost of living, food plans, electricity billing, and budget tiers.",
    displayOrder: 5,
  },
];

export const DEFAULT_CLUSTERS = [
  {
    id: "clu_ahmedabad_pg",
    slug: "ahmedabad-pg-hostels",
    name: "Ahmedabad PG & Hostel Pillar",
    pillarTitle: "Zero-Brokerage PGs & Hostels in Ahmedabad",
    pillarUrl: "/ahmedabad/pg",
    description: "Core commercial & informational hub for Paying Guest and hostel stays across Ahmedabad.",
    targetAudience: "Students and working professionals relocating to Ahmedabad",
    primaryIntent: "commercial",
  },
  {
    id: "clu_student_campuses",
    slug: "ahmedabad-student-housing",
    name: "Student Housing Near Campuses",
    pillarTitle: "Best Student Areas & Campus PGs in Ahmedabad",
    pillarUrl: "/guides/best-areas-for-students-in-ahmedabad",
    description: "Campus-focused guides for Gujarat University, Nirma, LD Engineering, GTU Chandkheda, and IIM/HL.",
    targetAudience: "College students and coaching aspirants",
    primaryIntent: "informational",
  },
  {
    id: "clu_pro_coliving",
    slug: "ahmedabad-it-coliving",
    name: "Working Professional & IT Park Stays",
    pillarTitle: "Co-Living & PGs Near SG Highway & Prahlad Nagar",
    pillarUrl: "/ahmedabad/coliving",
    description: "Commute-optimized stays near SG Highway, Prahlad Nagar, Makarba, and GIFT City corridors.",
    targetAudience: "IT professionals, analysts, and corporate interns",
    primaryIntent: "commercial",
  },
  {
    id: "clu_safety_deposits",
    slug: "tenant-safety-deposits",
    name: "Deposit Safety & Rental Checklists",
    pillarTitle: "PG Security Deposit & Inspection Checklist",
    pillarUrl: "/safety",
    description: "Trust-building guides on avoiding broker scams, deposit disputes, and verifying listings.",
    targetAudience: "First-time renters and parents",
    primaryIntent: "informational",
  },
  {
    id: "clu_roommates",
    slug: "roommate-matching-ahmedabad",
    name: "Roommate & Shared Flat Matching",
    pillarTitle: "Find Compatible Roommates in Ahmedabad",
    pillarUrl: "/roommates",
    description: "Shared apartment guides, compatibility criteria, and expense-splitting frameworks.",
    targetAudience: "Young professionals and senior students",
    primaryIntent: "transactional",
  },
];

export const DEFAULT_LANDING_PAGES = [
  {
    id: "page_home",
    path: "/",
    pageType: "homepage",
    title: "StaySetu Homepage",
    seoTitle: "StaySetu — Zero-Brokerage PGs, Hostels & Roommates in Ahmedabad",
    metaDescription:
      "StaySetu helps students, working professionals, and property owners in Ahmedabad discover PGs, hostels, co-living spaces, rooms, and compatible roommates with zero brokerage.",
    h1Heading: "Find PGs, hostels & compatible roommates in Ahmedabad — directly.",
    canonicalUrl: "/",
    schemaType: "WebSite",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_ahmedabad",
    path: "/ahmedabad",
    pageType: "city_hub",
    title: "Ahmedabad PG & Hostel Directory",
    seoTitle: "PGs, Hostels & Co-Living in Ahmedabad (Zero Brokerage)",
    metaDescription:
      "Explore verified boys PGs, girls PGs, hostels, co-living spaces, and shared rooms across Ahmedabad localities with transparent pricing.",
    h1Heading: "PGs, Hostels & Co-Living in Ahmedabad",
    canonicalUrl: "/ahmedabad",
    schemaType: "FAQPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_pg",
    path: "/ahmedabad/pg",
    pageType: "category_hub",
    title: "PG in Ahmedabad",
    seoTitle: "PG in Ahmedabad — Verified Zero-Brokerage Paying Guest Stays",
    metaDescription:
      "Compare single, double, and triple-sharing PGs in Ahmedabad with food, Wi-Fi, AC, and direct owner contact.",
    h1Heading: "Paying Guest (PG) Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_girls_pg",
    path: "/ahmedabad/girls-pg",
    pageType: "category_hub",
    title: "Girls PG in Ahmedabad",
    seoTitle: "Girls PG in Ahmedabad — Safe, Verified Women's Hostels & PGs",
    metaDescription:
      "Find safe, warden-supervised girls PGs in Navrangpura, Vastrapur, Satellite, and SG Highway with transparent rules and zero brokerage.",
    h1Heading: "Girls PG Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/girls-pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_boys_pg",
    path: "/ahmedabad/boys-pg",
    pageType: "category_hub",
    title: "Boys PG in Ahmedabad",
    seoTitle: "Boys PG in Ahmedabad — Student & Working Professional Stays",
    metaDescription:
      "Browse boys PGs near Gujarat University, Nirma, Chandkheda, and SG Highway with flexible curfew and meal options.",
    h1Heading: "Boys PG Accommodations in Ahmedabad",
    canonicalUrl: "/ahmedabad/boys-pg",
    schemaType: "CollectionPage",
    clusterId: "clu_ahmedabad_pg",
  },
  {
    id: "page_coliving",
    path: "/ahmedabad/coliving",
    pageType: "category_hub",
    title: "Co-Living in Ahmedabad",
    seoTitle: "Co-Living Spaces in Ahmedabad — Modern Fully-Furnished Stays",
    metaDescription:
      "Discover plug-and-play co-living spaces in Ahmedabad near SG Highway, Prahlad Nagar, and Satellite with high-speed Wi-Fi and housekeeping.",
    h1Heading: "Co-Living Spaces in Ahmedabad",
    canonicalUrl: "/ahmedabad/coliving",
    schemaType: "CollectionPage",
    clusterId: "clu_pro_coliving",
  },
  {
    id: "page_roommates",
    path: "/roommates",
    pageType: "directory",
    title: "Roommates in Ahmedabad",
    seoTitle: "Find Roommates & Flatmates in Ahmedabad — Compatibility Matched",
    metaDescription:
      "Connect with verified students and working professionals looking for roommates and shared flats in Ahmedabad.",
    h1Heading: "Find Compatible Roommates in Ahmedabad",
    canonicalUrl: "/roommates",
    schemaType: "CollectionPage",
    clusterId: "clu_roommates",
  },
];

let bootstrapped = false;

export async function ensureSeoBootstrap(): Promise<void> {
  if (bootstrapped) return;
  const db = await getDb();

  const existingSettings = await db
    .select({ id: schema.seoAutomationSettings.id })
    .from(schema.seoAutomationSettings)
    .where(eq(schema.seoAutomationSettings.id, "default"))
    .limit(1);

  if (existingSettings.length === 0) {
    await db
      .insert(schema.seoAutomationSettings)
      .values({
        id: "default",
        approvalMode: "manual_approval",
        timezone: "Asia/Kolkata",
        publishingFrequency: "daily",
        preferredPublishTime: "09:00",
        dailyKeywordDiscovery: true,
        dailyContentGeneration: true,
        weeklyTechnicalAudit: true,
        weeklyInternalLinkAudit: true,
        monthlyContentRefresh: true,
        minSeoScore: 75,
        minReadabilityScore: 60,
        minOriginalityScore: 80,
        maxAutoPublishPerDay: 1,
      })
      .onConflictDoNothing();
  }

  for (const author of DEFAULT_AUTHORS) {
    await db.insert(schema.seoAuthors).values(author).onConflictDoNothing();
  }
  for (const cat of DEFAULT_CATEGORIES) {
    await db.insert(schema.seoCategories).values(cat).onConflictDoNothing();
  }
  for (const cluster of DEFAULT_CLUSTERS) {
    await db.insert(schema.seoClusters).values(cluster).onConflictDoNothing();
  }
  for (const page of DEFAULT_LANDING_PAGES) {
    await db.insert(schema.seoPages).values(page).onConflictDoNothing();
  }

  bootstrapped = true;
}
