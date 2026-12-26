import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/crypto";
import { ensureSeoBootstrap } from "./bootstrap";

export interface KeywordCandidate {
  primaryKeyword: string;
  secondaryKeywords: string[];
  searchIntent: "commercial" | "informational" | "transactional" | "comparison";
  relatedQuestions: string[];
  targetAudience: string;
  geoRelevance: string;
  clusterId: string;
  suggestedContentType: "guide" | "locality_page" | "comparison" | "checklist";
  targetUrl: string;
  opportunityScore: number;
  notes: string;
}

/**
 * Discovers real, business-relevant keyword opportunities from StaySetu's
 * Ahmedabad localities, landmarks, property inventory, and user search logs.
 * Never fabricates search volumes or ranking difficulty.
 */
export async function discoverKeywordOpportunities(options?: {
  limit?: number;
}): Promise<{
  discoveredCount: number;
  skippedExisting: number;
  totalTracked: number;
  newKeywords: KeywordCandidate[];
}> {
  await ensureSeoBootstrap();
  const db = await getDb();
  const limit = Math.min(30, Math.max(5, options?.limit ?? 15));

  const [localities, landmarks, existingKeywords, articles, analytics] =
    await Promise.all([
      db.select().from(schema.localities),
      db.select().from(schema.landmarks),
      db.select().from(schema.seoKeywords),
      db.select().from(schema.articles),
      db
        .select()
        .from(schema.analyticsEvents)
        .orderBy(desc(schema.analyticsEvents.createdAt))
        .limit(200),
    ]);

  const existingSet = new Set(
    existingKeywords.map((k) => k.primaryKeyword.trim().toLowerCase())
  );
  const articleTitleCorpus = articles
    .map((a) => `${a.title} ${a.slug} ${a.focusKeyword || ""}`.toLowerCase())
    .join(" ");

  const candidates: KeywordCandidate[] = [];

  // 1. Locality-based commercial & informational opportunities
  for (const loc of localities) {
    const slug = loc.slug;
    const name = loc.name;
    const rentNote =
      loc.avgRentMin && loc.avgRentMax
        ? `Local rent band Rs ${loc.avgRentMin.toLocaleString("en-IN")}–${loc.avgRentMax.toLocaleString("en-IN")}.`
        : "Ahmedabad residential locality.";

    candidates.push({
      primaryKeyword: `girls pg in ${name.toLowerCase()} ahmedabad`,
      secondaryKeywords: [
        `safe girls hostel in ${name.toLowerCase()}`,
        `ladies pg near ${name.toLowerCase()} with food`,
        `zero brokerage girls pg ${name.toLowerCase()}`,
      ],
      searchIntent: "commercial",
      relatedQuestions: [
        `What is the average rent for a girls PG in ${name}, Ahmedabad?`,
        `Are meals and Wi-Fi included in ${name} girls PGs?`,
        `How to verify a girls PG in ${name} without paying a broker?`,
      ],
      targetAudience: "Female students and working professionals",
      geoRelevance: `${name}, Ahmedabad, Gujarat`,
      clusterId: "clu_ahmedabad_pg",
      suggestedContentType: "locality_page",
      targetUrl: `/ahmedabad/girls-pg/${slug}`,
      opportunityScore: loc.isPopular ? 88 : 74,
      notes: `High-intent locality landing & guide opportunity. ${rentNote}`,
    });

    candidates.push({
      primaryKeyword: `pg in ${name.toLowerCase()} ahmedabad under 8000`,
      secondaryKeywords: [
        `affordable pg in ${name.toLowerCase()}`,
        `boys pg in ${name.toLowerCase()} ahmedabad`,
        `budget hostel ${name.toLowerCase()}`,
      ],
      searchIntent: "commercial",
      relatedQuestions: [
        `Can you find a twin-sharing PG under ₹8,000 in ${name}?`,
        `What amenities are standard in budget PGs in ${name}?`,
      ],
      targetAudience: "Budget-conscious students and freshers",
      geoRelevance: `${name}, Ahmedabad, Gujarat`,
      clusterId: "clu_ahmedabad_pg",
      suggestedContentType: "guide",
      targetUrl: `/guides/pg-in-${slug}-under-8000`,
      opportunityScore: loc.isPopular ? 84 : 70,
      notes: `Budget-intent long-tail opportunity for ${name}. ${rentNote}`,
    });
  }

  // 2. Landmark / Campus / IT Hub opportunities
  for (const lm of landmarks) {
    const isCampus = lm.category === "university" || lm.category === "college";
    const isMetroOrIt = lm.category === "metro" || lm.category === "it_park";
    candidates.push({
      primaryKeyword: `pg near ${lm.name.toLowerCase()} ahmedabad`,
      secondaryKeywords: [
        `hostel near ${lm.name.toLowerCase()}`,
        `rooms near ${lm.name.toLowerCase()} ahmedabad`,
        `walking distance pg ${lm.name.toLowerCase()}`,
      ],
      searchIntent: "commercial",
      relatedQuestions: [
        `Which localities are closest to ${lm.name} for PG stays?`,
        `What is the typical commute and rent near ${lm.name}?`,
      ],
      targetAudience: isCampus
        ? "University students and coaching aspirants"
        : "Working professionals and daily metro commuters",
      geoRelevance: `Near ${lm.name}, Ahmedabad`,
      clusterId: isCampus ? "clu_student_campuses" : "clu_pro_coliving",
      suggestedContentType: "guide",
      targetUrl: `/ahmedabad/pg-near/${lm.slug}`,
      opportunityScore: isMetroOrIt ? 85 : 82,
      notes: `Landmark proximity intent (${lm.category}).`,
    });
  }

  // 3. Problem-based, comparison & question-based strategic keywords
  const strategicKeywords: KeywordCandidate[] = [
    {
      primaryKeyword: "pg vs flat in ahmedabad cost comparison",
      secondaryKeywords: [
        "is pg cheaper than 1bhk in ahmedabad",
        "ahmedabad monthly living cost student",
        "pg vs shared flat ahmedabad",
      ],
      searchIntent: "comparison",
      relatedQuestions: [
        "Is a PG or a shared 1BHK cheaper in Ahmedabad?",
        "How much deposit does a PG vs flat require in Ahmedabad?",
        "When should students switch from a hostel to a shared flat?",
      ],
      targetAudience: "College students and first-job movers comparing stay formats",
      geoRelevance: "Ahmedabad, Gujarat",
      clusterId: "clu_ahmedabad_pg",
      suggestedContentType: "comparison",
      targetUrl: "/guides/pg-vs-shared-flat-ahmedabad-cost-comparison",
      opportunityScore: 91,
      notes: "High-engagement comparison query linking /tools cost calculator and /roommates.",
    },
    {
      primaryKeyword: "pg security deposit rules ahmedabad",
      secondaryKeywords: [
        "pg deposit refund checklist india",
        "avoid pg broker scam ahmedabad",
        "pg rental agreement terms",
      ],
      searchIntent: "informational",
      relatedQuestions: [
        "How much security deposit is normal for a PG in Ahmedabad?",
        "How do I ensure my PG owner returns the security deposit?",
        "What should be in a PG notice period clause?",
      ],
      targetAudience: "First-time PG tenants and parents",
      geoRelevance: "Ahmedabad, Gujarat",
      clusterId: "clu_safety_deposits",
      suggestedContentType: "checklist",
      targetUrl: "/guides/pg-security-deposit-rules-ahmedabad",
      opportunityScore: 89,
      notes: "Problem-solving trust guide supporting /safety and /verification-policy.",
    },
    {
      primaryKeyword: "coliving near sg highway ahmedabad",
      secondaryKeywords: [
        "single room coliving sg highway",
        "working professional pg prahlad nagar",
        "furnished studio near makarba ahmedabad",
      ],
      searchIntent: "commercial",
      relatedQuestions: [
        "What is included in co-living rent on SG Highway?",
        "Which areas near SG Highway have the best metro connectivity?",
      ],
      targetAudience: "IT & corporate professionals working along SG Highway",
      geoRelevance: "SG Highway & Prahlad Nagar, Ahmedabad",
      clusterId: "clu_pro_coliving",
      suggestedContentType: "guide",
      targetUrl: "/guides/coliving-near-sg-highway-ahmedabad",
      opportunityScore: 90,
      notes: "High-value commercial cluster topic for working professionals.",
    },
    {
      primaryKeyword: "how to find compatible roommate in ahmedabad",
      secondaryKeywords: [
        "flatmate finder ahmedabad no broker",
        "shared apartment checklist ahmedabad",
        "split rent expenses roommate",
      ],
      searchIntent: "informational",
      relatedQuestions: [
        "How do I screen a roommate before sharing a flat in Ahmedabad?",
        "What lifestyle questions should flatmates agree on?",
      ],
      targetAudience: "Young professionals and senior students",
      geoRelevance: "Ahmedabad, Gujarat",
      clusterId: "clu_roommates",
      suggestedContentType: "guide",
      targetUrl: "/guides/how-to-find-compatible-roommate-ahmedabad",
      opportunityScore: 86,
      notes: "Drives qualified traffic directly into /roommates compatibility matching.",
    },
    {
      primaryKeyword: "ahmedabad metro pg connectivity guide",
      secondaryKeywords: [
        "pg near ahmedabad metro station",
        "east west corridor pg ahmedabad",
        "motera to apmc metro pg",
      ],
      searchIntent: "informational",
      relatedQuestions: [
        "Which Ahmedabad PG hubs have direct metro access?",
        "How much commute time can metro access save students in Ahmedabad?",
      ],
      targetAudience: "Students and daily commuters",
      geoRelevance: "Ahmedabad Metro Corridors",
      clusterId: "clu_student_campuses",
      suggestedContentType: "guide",
      targetUrl: "/guides/ahmedabad-metro-pg-connectivity-guide",
      opportunityScore: 87,
      notes: "Unique local angle connecting metro stations to StaySetu locality hubs.",
    },
    {
      primaryKeyword: "gift city gandhinagar commute pg ahmedabad",
      secondaryKeywords: [
        "pg in chandkheda for gift city",
        "where to stay for gift city internship",
        "motera pg for gift city professionals",
      ],
      searchIntent: "commercial",
      relatedQuestions: [
        "Which Ahmedabad localities are best for commuting to GIFT City?",
        "What is the typical PG rent in Chandkheda and Motera?",
      ],
      targetAudience: "GIFT City professionals and finance/tech interns",
      geoRelevance: "Chandkheda, Motera & GIFT City Corridor",
      clusterId: "clu_pro_coliving",
      suggestedContentType: "guide",
      targetUrl: "/guides/gift-city-commute-pg-ahmedabad",
      opportunityScore: 92,
      notes: "Trending high-intent regional corridor with strong conversion potential.",
    },
  ];

  candidates.push(...strategicKeywords);

  // 4. Mine internal search queries from analytics_events (verified local demand)
  for (const evt of analytics) {
    if (evt.eventType === "search" && evt.metadata) {
      try {
        const meta = JSON.parse(evt.metadata) as { q?: string };
        const q = meta.q?.trim().toLowerCase();
        if (q && q.length >= 4 && !q.includes("http")) {
          candidates.push({
            primaryKeyword: q.includes("ahmedabad") ? q : `${q} ahmedabad`,
            secondaryKeywords: [`${q} zero brokerage`, `${q} verified pg`],
            searchIntent: "commercial",
            relatedQuestions: [`What are the best options for ${q} in Ahmedabad?`],
            targetAudience: "Active StaySetu searchers",
            geoRelevance: "Ahmedabad, Gujarat",
            clusterId: "clu_ahmedabad_pg",
            suggestedContentType: "guide",
            targetUrl: "/ahmedabad",
            opportunityScore: 83,
            notes: "Discovered from real on-site search telemetry.",
          });
        }
      } catch {
        // ignore invalid metadata JSON
      }
    }
  }

  // Score boost for keywords not yet covered by existing articles
  const deduped = new Map<string, KeywordCandidate>();
  for (const c of candidates) {
    const key = c.primaryKeyword.trim().toLowerCase();
    if (!deduped.has(key)) {
      const alreadyCovered = articleTitleCorpus.includes(key.split(" ").slice(0, 3).join(" "));
      deduped.set(key, {
        ...c,
        opportunityScore: alreadyCovered
          ? Math.max(40, c.opportunityScore - 20)
          : c.opportunityScore,
      });
    }
  }

  const sorted = Array.from(deduped.values()).sort(
    (a, b) => b.opportunityScore - a.opportunityScore
  );

  const inserted: KeywordCandidate[] = [];
  let skippedExisting = 0;

  for (const cand of sorted) {
    if (inserted.length >= limit) break;
    const key = cand.primaryKeyword.trim().toLowerCase();
    if (existingSet.has(key)) {
      skippedExisting++;
      continue;
    }
    existingSet.add(key);

    await db.insert(schema.seoKeywords).values({
      id: newId("kw"),
      primaryKeyword: cand.primaryKeyword,
      secondaryKeywords: JSON.stringify(cand.secondaryKeywords),
      searchIntent: cand.searchIntent,
      relatedQuestions: JSON.stringify(cand.relatedQuestions),
      targetAudience: cand.targetAudience,
      geoRelevance: cand.geoRelevance,
      clusterId: cand.clusterId,
      suggestedContentType: cand.suggestedContentType,
      targetUrl: cand.targetUrl,
      status: "discovered",
      opportunityScore: cand.opportunityScore,
      searchVolume: null,
      difficulty: null,
      dataSource: "internal_gap_analysis",
      verifiedMetrics: false,
      notes: cand.notes,
    });
    inserted.push(cand);
  }

  return {
    discoveredCount: inserted.length,
    skippedExisting,
    totalTracked: existingKeywords.length + inserted.length,
    newKeywords: inserted,
  };
}
