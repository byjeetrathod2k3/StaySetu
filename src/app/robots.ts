import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const allowPaths = [
    "/",
    "/ahmedabad",
    "/ahmedabad/",
    "/property/",
    "/roommates",
    "/guides",
    "/locations",
    "/tools",
    "/about",
    "/safety",
    "/llms.txt",
    "/llms-full.txt",
  ];
  const disallowPaths = [
    "/admin",
    "/owner",
    "/dashboard",
    "/claim/",
    "/api/",
    "/login",
    "/register",
    "/recover",
    "/saved",
    "/compare",
    "/search",
    "/property/*/poster",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: allowPaths,
        disallow: disallowPaths,
      },
      {
        userAgent: ["OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot"],
        allow: allowPaths,
        disallow: disallowPaths,
      },
    ],
    sitemap: [
      `${BRAND_CONFIG.siteUrl}/sitemap.xml`,
      `${BRAND_CONFIG.siteUrl}/sitemaps/properties.xml`,
      `${BRAND_CONFIG.siteUrl}/sitemaps/localities.xml`,
    ],
  };
}
