import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import { getAdConfig, getPropertyBySlug, searchProperties } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { PropertyContactBox } from "@/components/property/PropertyDetailClient";
import { PropertyCard } from "@/components/property/PropertyCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { formatDateShort, formatINR } from "@/lib/utils";
import { BRAND_CONFIG } from "@/config/brand";
import { PropertyMapWrapper } from "@/components/property/PropertyMapWrapper";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const prop = await getPropertyBySlug(slug);
  if (!prop) return { title: "Property Not Found" };

  const cleanDesc =
    prop.description.length > 150
      ? `${prop.description.slice(0, 147).trimEnd()}...`
      : prop.description;

  return {
    title: `${prop.title} in ${prop.locality?.name || "Ahmedabad"}`,
    description: `${cleanDesc} Starting at ${formatINR(prop.minRent)}/month.`,
    alternates: { canonical: `/property/${prop.slug}` },
    openGraph: {
      title: `${prop.title} | ${BRAND_CONFIG.name}`,
      description: `Starting at ${formatINR(prop.minRent)}/mo in ${prop.locality?.name || "Ahmedabad"}`,
      url: `/property/${prop.slug}`,
      images: [
        {
          url: prop.images?.[0] || "/brand/logo-dark-wide.jpg",
          alt: prop.title,
        },
      ],
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [prop, adConfig] = await Promise.all([
    getPropertyBySlug(slug),
    getAdConfig(),
  ]);

  if (!prop || prop.status !== "published") {
    notFound();
  }

  const similar = await searchProperties({
    locality: prop.locality?.slug,
    limit: 4,
  });
  const similarItems = similar.items.filter((i) => i.id !== prop.id).slice(0, 3);
  const sidebarAd = adConfig.placements.find(
    (p) => p.slotKey === "property_sidebar"
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: prop.title,
    description: prop.description,
    url: `${BRAND_CONFIG.siteUrl}/property/${prop.slug}`,
    image:
      prop.images?.[0]
        ? prop.images[0].startsWith("http")
          ? prop.images[0]
          : `${BRAND_CONFIG.siteUrl}${prop.images[0]}`
        : `${BRAND_CONFIG.siteUrl}/brand/logo-dark-wide.jpg`,
    address: {
      "@type": "PostalAddress",
      streetAddress: prop.addressLine,
      addressLocality: prop.locality?.name || "Ahmedabad",
      addressRegion: "Gujarat",
      postalCode: prop.pinCode,
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: prop.lat,
      longitude: prop.lng,
    },
    priceRange:
      prop.minRent > 0
        ? `${formatINR(prop.minRent)} - ${formatINR(prop.maxRent)}`
        : "On request",
    ...(prop.amenities.length > 0
      ? {
          amenityFeature: prop.amenities.map((am) => ({
            "@type": "LocationFeatureSpecification",
            name: am.name,
            value: true,
          })),
        }
      : {}),
    ...(prop.minRent > 0
      ? {
          makesOffer: {
            "@type": "Offer",
            priceCurrency: "INR",
            priceSpecification: {
              "@type": "PriceSpecification",
              priceCurrency: "INR",
              minPrice: prop.minRent,
              maxPrice: Math.max(prop.minRent, prop.maxRent),
              unitText: "MONTH",
            },
            availability:
              prop.availableBeds > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: BRAND_CONFIG.siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Ahmedabad PGs",
        item: `${BRAND_CONFIG.siteUrl}/ahmedabad/pg`,
      },
      ...(prop.locality
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: prop.locality.name,
              item: `${BRAND_CONFIG.siteUrl}/ahmedabad/pg/${prop.locality.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: prop.locality ? 4 : 3,
        name: prop.title,
        item: `${BRAND_CONFIG.siteUrl}/property/${prop.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#57534e]"
      >
        <Link href="/search" className="inline-flex items-center gap-1 hover:text-[#c2410c]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Search
        </Link>
        <span>/</span>
        <Link href="/ahmedabad/pg" className="hover:text-[#c2410c]">
          Ahmedabad
        </Link>
        {prop.locality && (
          <>
            <span>/</span>
            <Link
              href={`/ahmedabad/pg/${prop.locality.slug}`}
              className="hover:text-[#c2410c]"
            >
              {prop.locality.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-medium text-[#1c1917]">{prop.title}</span>
      </nav>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Header */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {prop.isDemo && <Badge variant="demo">Demo Listing</Badge>}
              {prop.verificationStatus === "verified" && (
                <Badge variant="verified">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Property
                </Badge>
              )}
              <Badge variant="brand" className="uppercase">
                {prop.propertyType.replace("_", " ")} · {prop.genderPolicy}
              </Badge>
              <Badge variant="outline">
                {prop.listingBy === "owner" ? "Direct Owner" : "Managed Operator"}
              </Badge>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-[#1c1917] sm:text-3xl break-words">
              {prop.title}
            </h1>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-[#57534e]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" />
              <span>
                {prop.addressLine}
                {prop.pinCode && !prop.addressLine.includes(prop.pinCode)
                  ? ` · PIN ${prop.pinCode}`
                  : ""}
              </span>
            </p>
          </div>

          {/* Photo Gallery */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 overflow-hidden rounded-xl border border-[#E7E0D7] bg-[#FFFAF1]">
              <img
                src={prop.images[0] || "/brand/no-property-photo.jpg"}
                alt={
                  prop.images[0]
                    ? prop.title
                    : `No property photo available for ${prop.title}`
                }
                className={`h-64 sm:h-80 w-full ${
                  prop.images[0] ? "object-cover" : "object-contain bg-[#FFFAF1]"
                }`}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-1 gap-3">
              {(prop.images.slice(1, 3).length > 0
                ? prop.images.slice(1, 3)
                : ["/brand/photo-unavailable.jpg"]
              ).map((img, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-[#E7E0D7] bg-[#FFFAF1]"
                >
                  <img
                    src={img}
                    alt={
                      prop.images.length > 1
                        ? `${prop.title} view ${idx + 2}`
                        : `Photo unavailable for ${prop.title}`
                    }
                    className={`h-32 sm:h-[154px] w-full ${
                      prop.images.length > 1
                        ? "object-cover"
                        : "object-contain bg-[#FFFAF1]"
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Key Pricing & Snapshot */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#e7e5e4] bg-white p-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-[#78716c]">Monthly Rent</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-[#1c1917]">
                {formatINR(prop.minRent)}
                {prop.maxRent > prop.minRent ? `–${formatINR(prop.maxRent)}` : ""}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#78716c]">Security Deposit</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-[#1c1917]">
                {formatINR(prop.securityDeposit)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#78716c]">Available Beds</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#0f766e]">
                <BedDouble className="h-4 w-4" />
                {prop.availableBeds} of {prop.totalBeds}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#78716c]">Last Updated</div>
              <div className="mt-0.5 text-sm font-medium text-[#1c1917]">
                {formatDateShort(prop.updatedAt)}
              </div>
            </div>
          </div>

          {/* Description */}
          <section className="rounded-xl border border-[#e7e5e4] bg-white p-5">
            <h2 className="text-lg font-bold text-[#1c1917]">About this stay</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
              {prop.description}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#e7e5e4] pt-4 text-xs text-[#57534e] sm:grid-cols-2">
              <div>
                <strong className="text-[#1c1917]">Electricity:</strong>{" "}
                {prop.electricityCharges}
              </div>
              <div>
                <strong className="text-[#1c1917]">Furnishing:</strong>{" "}
                {prop.furnishedStatus.replace("_", " ")}
              </div>
              <div>
                <strong className="text-[#1c1917]">Listing Source:</strong>{" "}
                {prop.sourceName}
              </div>
              <div>
                <strong className="text-[#1c1917]">Managed by:</strong>{" "}
                {prop.owner.businessName || prop.owner.name}
              </div>
            </div>
          </section>

          {/* Room Types & Pricing */}
          <section className="rounded-xl border border-[#e7e5e4] bg-white p-5">
            <h2 className="text-lg font-bold text-[#1c1917]">
              Available Room Types
            </h2>
            {prop.roomTypes.length > 0 ? (
              <div className="mt-3 divide-y divide-[#e7e5e4]">
                {prop.roomTypes.map((rt) => (
                  <div
                    key={rt.id}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="font-semibold text-[#1c1917]">{rt.name}</div>
                      <div className="text-xs text-[#57534e]">
                        {rt.sharingCapacity === 1
                          ? "Private Room"
                          : `${rt.sharingCapacity}-Sharing`}{" "}
                        · {rt.isAc ? "AC" : "Non-AC"} ·{" "}
                        {rt.attachedBathroom ? "Attached Bath" : "Shared Bath"}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-[#0f766e]">
                        {rt.availableBeds} bed{rt.availableBeds === 1 ? "" : "s"} open
                      </span>
                      <span className="font-mono text-base font-bold text-[#1c1917]">
                        {formatINR(rt.monthlyRent)}/mo
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 rounded-lg bg-[#faf9f6] px-3.5 py-2.5 text-xs text-[#57534e]">
                Room types and bed-wise pricing are being updated. Contact the owner directly to confirm sharing options and availability.
              </p>
            )}
          </section>

          {/* Amenities */}
          <section className="rounded-xl border border-[#e7e5e4] bg-white p-5">
            <h2 className="text-lg font-bold text-[#1c1917]">Amenities</h2>
            {prop.amenities.length > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {prop.amenities.map((am) => (
                  <div
                    key={am.id}
                    className="flex items-center gap-2 rounded-lg bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#1c1917]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0f766e]" />
                    <span className="min-w-0 break-words">{am.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 rounded-lg bg-[#faf9f6] px-3.5 py-2.5 text-xs text-[#57534e]">
                Amenities list is not yet updated for this listing. Confirm Wi-Fi, laundry, and AC availability with the owner.
              </p>
            )}
          </section>

          {/* Food & House Rules */}
          <section className="rounded-xl border border-[#e7e5e4] bg-white p-5">
            <h2 className="text-lg font-bold text-[#1c1917]">
              Food &amp; House Rules
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-[#faf9f6] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1c1917]">
                  <Utensils className="h-4 w-4 text-[#c2410c]" />
                  Meals &amp; Kitchen
                </div>
                <p className="mt-1 text-xs text-[#57534e]">
                  {prop.foodIncluded
                    ? prop.mealDetails || "Meals included in monthly rent"
                    : prop.mealDetails || "Self-cooking / external tiffin"}
                </p>
              </div>
              <div className="rounded-lg bg-[#faf9f6] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1c1917]">
                  <Clock className="h-4 w-4 text-[#c2410c]" />
                  Curfew &amp; Visitors
                </div>
                <p className="mt-1 text-xs text-[#57534e]">
                  {prop.curfewTime === prop.visitorPolicy
                    ? `Curfew & Visitors: ${prop.curfewTime}`
                    : `Curfew: ${prop.curfewTime} · Visitors: ${prop.visitorPolicy}`}
                </p>
              </div>
            </div>
            {prop.houseRules.length > 0 && (
              <ul className="mt-3 list-disc pl-5 text-xs text-[#57534e] space-y-1">
                {prop.houseRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            )}
          </section>

          {/* Map & Nearby Landmarks */}
          <section className="rounded-xl border border-[#e7e5e4] bg-white p-5">
            <h2 className="text-lg font-bold text-[#1c1917]">
              Location &amp; Nearby Landmarks
            </h2>
            <div className="mt-3 overflow-hidden rounded-lg border border-[#e7e5e4]">
              <PropertyMapWrapper
                item={{
                  id: prop.id,
                  slug: prop.slug,
                  title: prop.title,
                  lat: prop.lat,
                  lng: prop.lng,
                  minRent: prop.minRent,
                  localityName: prop.locality?.name || "Ahmedabad",
                  isDemo: prop.isDemo,
                }}
              />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {prop.nearbyLandmarks.map((lm) => (
                <Link
                  key={lm.id}
                  href={`/ahmedabad/pg-near/${lm.slug}`}
                  className="flex items-center justify-between rounded-lg border border-[#e7e5e4] px-3 py-2 text-xs hover:border-[#c2410c]"
                >
                  <span className="font-medium text-[#1c1917]">{lm.name}</span>
                  <span className="font-mono text-[#0f766e]">
                    {lm.distanceKm} km
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sticky Sidebar */}
        <aside className="space-y-6">
          <div className="sticky top-20 space-y-4">
            <PropertyContactBox
              propertyId={prop.id}
              propertySlug={prop.slug}
              propertyTitle={prop.title}
              publicContactPhone={prop.publicContactPhone}
              publicWhatsappNumber={prop.publicWhatsappNumber}
              contactConsent={prop.contactConsent}
            />

            <AdSlot
              slotKey="property_sidebar"
              globalEnabled={adConfig.globalEnabled}
              slotEnabled={sidebarAd?.isEnabled ?? false}
              publisherId={adConfig.publisherId}
              adUnitId={sidebarAd?.adUnitId}
              minHeightPx={sidebarAd?.minHeightPx ?? 250}
            />
          </div>
        </aside>
      </div>

      {/* Similar Properties */}
      {similarItems.length > 0 && (
        <section className="mt-14 border-t border-[#e7e5e4] pt-10">
          <h2 className="text-xl font-bold text-[#1c1917]">
            Similar Stays in {prop.locality?.name || "Ahmedabad"}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similarItems.map((item) => (
              <PropertyCard key={item.id} property={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
