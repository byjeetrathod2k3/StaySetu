const fallbackSiteUrl =
  process.env.NODE_ENV === "production"
    ? "https://staysetu.cypraon.com"
    : "http://localhost:3000";

export const BRAND_CONFIG = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "StaySetu",
  tagline: "Find your space. Find your people.",
  description:
    "StaySetu helps students, working professionals, and property owners in Ahmedabad discover PGs, hostels, co-living spaces, rooms, and compatible roommates with zero brokerage.",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || fallbackSiteUrl).replace(/\/+$/, ""),
  defaultCitySlug: process.env.NEXT_PUBLIC_DEFAULT_CITY || "ahmedabad",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "rathodjeet.work@gmail.com",
  grievanceEmail: process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL || "rathodjeet.work@gmail.com",
  colors: {
    primary: "#40243B",
    accent: "#DCE78A",
    background: "#FFFAF1",
    surface: "#FFFFFF",
    secondarySurface: "#D9E4F2",
    highlight: "#AE432E",
    secondaryText: "#6A5864",
    border: "#E7E0D7",
    dark: "#162B2B",
    trust: "#126859",
  },
  adsense: {
    enabledByDefault: process.env.NEXT_PUBLIC_ADSENSE_ENABLED === "true",
    publisherId: process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || "",
  },
} as const;
