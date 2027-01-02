import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  ShieldCheck,
  TrainFront,
  Users,
  Briefcase,
} from "lucide-react";
import {
  getAdConfig,
  getAllLandmarks,
  getAllLocalities,
  getPublishedArticles,
  searchProperties,
} from "@/lib/queries";
import { LocationSearchBox } from "@/components/search/LocationSearchBox";
import { PropertyCard } from "@/components/property/PropertyCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import { BRAND_CONFIG } from "@/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — Zero-Brokerage PGs, Hostels & Roommates in Ahmedabad`,
  description: BRAND_CONFIG.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${BRAND_CONFIG.name} — Zero-Brokerage PGs, Hostels & Roommates in Ahmedabad`,
    description: BRAND_CONFIG.description,
    url: "/",
  },
};

export default async function HomePage() {
  // Run in two stages to avoid opening 11+ concurrent DB connections on serverless poolers
  const recentProps = await searchProperties({ limit: 6, sort: "relevant" });
  const [localities, landmarks, articles, adConfig] = await Promise.all([
    getAllLocalities(),
    getAllLandmarks(),
    getPublishedArticles(),
    getAdConfig(),
  ]);

  const popularLocalities = localities.filter((l) => l.isPopular).slice(0, 8);
  const colleges = landmarks
    .filter((l) => l.category === "university" || l.category === "college")
    .slice(0, 6);
  const metroAndTech = landmarks
    .filter((l) => l.category === "metro" || l.category === "it_park")
    .slice(0, 6);

  const homeMidAd = adConfig.placements.find((p) => p.slotKey === "homepage_mid");

  const hasDemo = recentProps.items.some((p) => p.isDemo);

  return (
    <div className="pb-8">
      {/* Hero Section */}
      <section className="border-b border-[#E7E0D7] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#c5d46b] bg-[#DCE78A] px-3 py-1 text-xs font-bold text-[#40243B]">
              <span>Ahmedabad Launch</span>
              <span>·</span>
              <span>100% Free &amp; Zero Brokerage</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#40243B] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Find PGs, hostels &amp; compatible roommates in Ahmedabad — directly.
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[#6A5864] sm:text-lg">
              {BRAND_CONFIG.name} connects students, working professionals, and
              property owners with transparent per-bed pricing, honest house
              rules, and zero platform commissions.
            </p>

            <div className="mt-6">
              <LocationSearchBox />
            </div>

            {/* Quick Category Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                href="/ahmedabad/pg"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-medium text-[#40243B] hover:border-[#40243B] hover:bg-[#DCE78A]/40"
              >
                <Building2 className="h-3.5 w-3.5 text-[#AE432E]" />
                Explore PGs
              </Link>
              <Link
                href="/ahmedabad/hostels"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-medium text-[#40243B] hover:border-[#40243B] hover:bg-[#DCE78A]/40"
              >
                Hostels
              </Link>
              <Link
                href="/ahmedabad/coliving"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-medium text-[#40243B] hover:border-[#40243B] hover:bg-[#DCE78A]/40"
              >
                Co-Living
              </Link>
              <Link
                href="/roommates"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-1.5 text-xs font-medium text-[#40243B] hover:border-[#40243B] hover:bg-[#DCE78A]/40"
              >
                <Users className="h-3.5 w-3.5 text-[#126859]" />
                Find Roommates
              </Link>
              <Link
                href="/tools"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#D9E4F2] px-3 py-1.5 text-xs font-semibold text-[#162B2B] hover:border-[#40243B]"
              >
                Cost Calculator &amp; Tools
              </Link>
              <Link
                href="/list-property"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c5d46b] bg-[#DCE78A] px-3 py-1.5 text-xs font-bold text-[#40243B] hover:bg-[#cfe06a]"
              >
                List a Property Free →
              </Link>
            </div>
          </div>

          {/* Audience & Gender Quick Cards */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Boys PG", href: "/search?type=pg&gender=boys", sub: "Single & Sharing" },
              { label: "Girls PG", href: "/search?type=pg&gender=girls", sub: "Warden & Safe" },
              { label: "Unisex Co-Living", href: "/search?gender=unisex", sub: "IT & Corporate" },
              { label: "Under ₹7,500", href: "/search?maxRent=7500", sub: "Student Budget" },
              { label: "Food Included", href: "/search?food=included", sub: "Veg & Mess" },
              { label: "Direct Owner", href: "/search?ownerOnly=true", sub: "Zero Brokerage" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-3.5 transition-all hover:border-[#40243B] hover:bg-white hover:shadow-xs"
              >
                <div className="text-sm font-semibold text-[#40243B]">
                  {item.label}
                </div>
                <div className="mt-0.5 text-xs text-[#6A5864]">{item.sub}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured / Recently Updated Listings */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#40243B] sm:text-2xl">
                Explore Ahmedabad Accommodations
              </h2>
              {hasDemo && <Badge variant="demo">Includes Sample Listings</Badge>}
            </div>
            <p className="mt-1 text-sm text-[#6A5864]">
              {hasDemo
                ? "Sample listings are labelled as Demo Listing; owner-submitted stays appear alongside them."
                : "Direct-owner PGs, hostels, and co-living spaces across Ahmedabad with transparent pricing."}
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#AE432E] hover:underline"
          >
            View all listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentProps.items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#E7E0D7] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#40243B]">
              No published listings found yet.
            </p>
            <p className="mt-1 text-xs text-[#6A5864]">
              Browse all Ahmedabad localities or list your property for free.
            </p>
            <Link
              href="/list-property"
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-[#40243B] px-4 text-xs font-semibold text-white hover:bg-[#40243B]/90"
            >
              List Property Free
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentProps.items.map((prop, idx) => (
              <PropertyCard key={prop.id} property={prop} priority={idx < 3} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Ahmedabad Neighbourhoods */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-[#40243B] sm:text-2xl">
              Popular Ahmedabad Neighbourhoods
            </h2>
            <p className="mt-1 text-sm text-[#6A5864]">
              Explore rent ranges and local connectivity across 26+ Ahmedabad areas.
            </p>
          </div>
          <Link
            href="/locations"
            className="shrink-0 text-sm font-semibold text-[#AE432E] hover:underline"
          >
            All {localities.length} localities →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularLocalities.map((loc) => (
            <Link
              key={loc.id}
              href={`/ahmedabad/pg/${loc.slug}`}
              className="group rounded-xl border border-[#e7e5e4] bg-white p-4 transition-shadow hover:shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[#1c1917] group-hover:text-[#c2410c]">
                  {loc.name}
                </h3>
                <MapPin className="h-4 w-4 text-[#78716c] group-hover:text-[#c2410c]" />
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534e]">
                {loc.description}
              </p>
              <div className="mt-3 font-mono text-xs font-medium text-[#0f766e]">
                Typical: {formatINR(loc.avgRentMin)} – {formatINR(loc.avgRentMax)}/mo
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* College, Workplace & Metro Discovery */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#e7e5e4] bg-white p-6">
            <div className="flex items-center gap-2 text-[#c2410c]">
              <GraduationCap className="h-5 w-5" />
              <h2 className="text-lg font-bold text-[#1c1917]">
                Stays Near Colleges &amp; Universities
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#57534e]">
              Discover student PGs and hostels sorted by distance to your campus.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {colleges.map((c) => (
                <Link
                  key={c.id}
                  href={`/ahmedabad/pg-near/${c.slug}`}
                  className="rounded-lg border border-[#e7e5e4] bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#1c1917] hover:border-[#c2410c] hover:text-[#c2410c]"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#e7e5e4] bg-white p-6">
            <div className="flex items-center gap-2 text-[#0f766e]">
              <TrainFront className="h-5 w-5" />
              <h2 className="text-lg font-bold text-[#1c1917]">
                Near Metro Stations &amp; IT Hubs
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#57534e]">
              Find rooms along the Ahmedabad Blue &amp; Red Metro lines and SG Highway.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {metroAndTech.map((m) => (
                <Link
                  key={m.id}
                  href={`/ahmedabad/pg-near/${m.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e5e4] bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#1c1917] hover:border-[#0f766e] hover:text-[#0f766e]"
                >
                  <Briefcase className="h-3 w-3" />
                  {m.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Optional AdSlot (disabled by default) */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <AdSlot
          slotKey="homepage_mid"
          globalEnabled={adConfig.globalEnabled}
          slotEnabled={homeMidAd?.isEnabled ?? false}
          publisherId={adConfig.publisherId}
          adUnitId={homeMidAd?.adUnitId}
          minHeightPx={homeMidAd?.minHeightPx ?? 90}
        />
      </div>

      {/* How It Works & Safety */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="rounded-2xl border border-[#e7e5e4] bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div>
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#fff7ed] text-[#c2410c]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#1c1917]">
                100% Free &amp; Direct
              </h3>
              <p className="mt-1.5 text-sm text-[#57534e]">
                Owners list for free and seekers browse without paywalls,
                subscriptions, or hidden brokerage fees.
              </p>
            </div>
            <div>
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#f0fdfa] text-[#0f766e]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#1c1917]">
                Privacy &amp; Safety First
              </h3>
              <p className="mt-1.5 text-sm text-[#57534e]">
                Phone numbers are only shown when owners explicitly consent.
                Always visit properties in person before paying any deposit.
              </p>
            </div>
            <div>
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef2ff] text-[#4338ca]">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#1c1917]">
                Transparent Roommate Matching
              </h3>
              <p className="mt-1.5 text-sm text-[#57534e]">
                Match by budget, locality, food preference, sleep schedule, and
                WFH habits — with clear compatibility explanations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Local Accommodation Guides */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-[#40243B] sm:text-2xl">
              Ahmedabad Accommodation Guides
            </h2>
            <p className="mt-1 text-sm text-[#6A5864]">
              Practical local advice on localities, metro commutes, and deposit checklists.
            </p>
          </div>
          <Link
            href="/guides"
            className="shrink-0 text-sm font-semibold text-[#AE432E] hover:underline"
          >
            All guides →
          </Link>
        </div>

        {articles.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#E7E0D7] bg-white p-6 text-center text-xs text-[#6A5864]">
            Ahmedabad living guides are being updated. Check back soon!
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {articles.slice(0, 3).map((art) => (
              <Link
                key={art.id}
                href={`/guides/${art.slug}`}
                className="flex flex-col rounded-xl border border-[#E7E0D7] bg-white p-5 transition-all hover:border-[#40243B]/40 hover:shadow-[var(--shadow-sm)]"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#AE432E]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="uppercase">{art.category}</span>
                  <span className="text-[#6A5864]">· {art.readingTimeMins} min read</span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-[#40243B] line-clamp-2">
                  {art.title}
                </h3>
                <p className="mt-2 text-sm text-[#6A5864] line-clamp-3">
                  {art.excerpt}
                </p>
                <span className="mt-auto pt-4 text-xs font-semibold text-[#AE432E]">
                  Read guide →
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
