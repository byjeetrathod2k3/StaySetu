"use client";

import dynamic from "next/dynamic";
import type { MapMarkerItem } from "@/components/map/LeafletMap";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[280px] w-full animate-pulse bg-[#ede9e3]" />
  ),
});

export function PropertyMapWrapper({ item }: { item: MapMarkerItem }) {
  return (
    <LeafletMap
      items={[item]}
      centerLat={item.lat}
      centerLng={item.lng}
      zoom={15}
      className="h-[280px] w-full"
    />
  );
}
