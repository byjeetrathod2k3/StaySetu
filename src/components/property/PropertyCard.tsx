"use client";

import React from "react";
import Link from "next/link";
import {
  BedDouble,
  CheckCircle2,
  GitCompare,
  Heart,
  MapPin,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCompare } from "@/components/providers/CompareProvider";
import type { PropertyCardDTO } from "@/lib/queries";
import { cn, formatINR } from "@/lib/utils";

const TYPE_LABELS: Record<string, string> = {
  pg: "PG",
  hostel: "Hostel",
  coliving: "Co-Living",
  private_room: "Private Room",
  shared_apartment: "Shared Flat",
};

const GENDER_LABELS: Record<string, string> = {
  boys: "Boys",
  girls: "Girls",
  unisex: "Unisex",
};

export function PropertyCard({
  property,
  onHover,
  priority = false,
}: {
  property: PropertyCardDTO;
  onHover?: (id: string | null) => void;
  priority?: boolean;
}) {
  const { compareIds, toggleCompare, favoriteIds, toggleFavorite } = useCompare();
  const isCompared = compareIds.includes(property.id);
  const isSaved = favoriteIds.includes(property.id);
  const hasPhotos = property.images.length > 0;
  const heroImg = property.images[0] || "/brand/no-property-photo.jpg";

  return (
    <article
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#E7E0D7] bg-white transition-shadow hover:shadow-[var(--shadow-md)]"
    >
      {/* Image Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FFFAF1]">
        <Link href={`/property/${property.slug}`} className="block h-full w-full">
          <img
            src={heroImg}
            alt={
              hasPhotos
                ? `${property.title} in ${property.localityName}, Ahmedabad`
                : `No property photo available for ${property.title} in ${property.localityName}, Ahmedabad`
            }
            className={`h-full w-full ${
              hasPhotos
                ? "object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                : "object-contain bg-[#FFFAF1]"
            }`}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
          />
        </Link>

        {/* Top-left trust & demo badges */}
        <div className="pointer-events-none absolute left-3 right-24 top-3 flex flex-wrap gap-1.5">
          {property.isDemo && (
            <Badge variant="demo" className="shadow-xs">
              Demo Listing
            </Badge>
          )}
          {property.verificationStatus === "verified" && (
            <Badge
              variant="verified"
              className="shadow-xs"
              title="Owner-verified listing reviewed by StaySetu moderation"
            >
              <ShieldCheck className="h-3 w-3" />
              Owner-Verified
            </Badge>
          )}
          <Badge variant="outline" className="bg-white/95 shadow-xs">
            {TYPE_LABELS[property.propertyType] || property.propertyType} ·{" "}
            {GENDER_LABELS[property.genderPolicy] || property.genderPolicy}
          </Badge>
        </div>

        {/* Top-right save & compare */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            aria-label={isCompared ? "Remove from compare" : "Add to compare"}
            title={isCompared ? "Remove from compare" : "Compare"}
            className={cn(
              "flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full border bg-white/95 shadow-xs transition-colors cursor-pointer",
              isCompared
                ? "border-[#AE432E] text-[#AE432E]"
                : "border-[#E7E0D7] text-[#6A5864] hover:text-[#40243B]"
            )}
          >
            <GitCompare className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(property.id)}
            aria-label={isSaved ? "Remove from saved" : "Save property"}
            title={isSaved ? "Saved" : "Save property"}
            className={cn(
              "flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full border bg-white/95 shadow-xs transition-colors cursor-pointer",
              isSaved
                ? "border-[#AE432E] text-[#AE432E]"
                : "border-[#E7E0D7] text-[#6A5864] hover:text-[#AE432E]"
            )}
          >
            <Heart className={cn("h-4 w-4", isSaved && "fill-current")} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-mono text-lg font-bold text-[#40243B]">
            {property.minRent > 0 ? (
              <>
                {formatINR(property.minRent)}
                <span className="font-sans text-xs font-normal text-[#6A5864]">
                  /mo
                </span>
              </>
            ) : (
              <span className="font-sans text-sm font-semibold text-[#40243B]">
                Rent on request
              </span>
            )}
          </p>
          <span className="text-xs text-[#6A5864]">
            Deposit: {formatINR(property.securityDeposit)}
          </span>
        </div>

        <Link
          href={`/property/${property.slug}`}
          className="mt-1.5 line-clamp-1 text-base font-semibold text-[#162B2B] hover:text-[#AE432E]"
        >
          {property.title}
        </Link>

        <p className="mt-1 flex items-center gap-1 text-xs text-[#6A5864]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#AE432E]" />
          <span className="truncate">
            {property.localityName}, Ahmedabad · {property.pinCode}
          </span>
          {property.distanceKm != null && (
            <span className="ml-auto shrink-0 font-medium text-[#126859]">
              {property.distanceKm} km
            </span>
          )}
        </p>

        {/* Key Attributes */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {property.foodIncluded && (
            <span className="inline-flex items-center gap-1 rounded bg-[#f7f1e7] px-2 py-0.5 text-[11px] font-medium text-[#40243B]">
              <Utensils className="h-3 w-3 text-[#AE432E]" />
              {property.foodType === "veg_only" ? "Veg Food Incl." : "Meals Incl."}
            </span>
          )}
          {property.amenities.slice(0, 3).map((am) => (
            <span
              key={am.slug}
              className="rounded bg-[#f7f1e7] px-2 py-0.5 text-[11px] text-[#6A5864]"
            >
              {am.name}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#E7E0D7] pt-3 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-[#126859]">
            <BedDouble className="h-3.5 w-3.5" />
            {property.availableBeds > 0
              ? `${property.availableBeds} bed${property.availableBeds > 1 ? "s" : ""} open`
              : "Check availability"}
          </span>
          <span className="inline-flex items-center gap-1 text-[#6A5864]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#40243B]" />
            {property.listingBy === "owner" ? "Direct Owner" : "Operator"}
          </span>
        </div>
      </div>
    </article>
  );
}
