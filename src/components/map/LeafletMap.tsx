"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatINR } from "@/lib/utils";

export interface MapMarkerItem {
  id: string;
  slug: string;
  title: string;
  lat: number;
  lng: number;
  minRent: number;
  localityName: string;
  isDemo?: boolean;
}

export default function LeafletMap({
  items,
  centerLat = 23.0305,
  centerLng = 72.545,
  zoom = 12,
  highlightedId,
  className = "h-[480px] w-full rounded-xl",
}: {
  items: MapMarkerItem[];
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  highlightedId?: string | null;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [centerLat, centerLng, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    for (const item of items) {
      const isHighlighted = item.id === highlightedId;
      const marker = L.circleMarker([item.lat, item.lng], {
        radius: isHighlighted ? 11 : 8,
        fillColor: isHighlighted ? "#AE432E" : "#40243B",
        color: "#DCE78A",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.94,
      }).addTo(map);

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:160px">
          <div style="font-weight:700;font-size:13px;color:#40243B;margin-bottom:2px">${formatINR(item.minRent)}/mo</div>
          <div style="font-weight:600;font-size:12px;color:#162B2B">${item.title}</div>
          <div style="font-size:11px;color:#6A5864;margin-bottom:6px">${item.localityName}, Ahmedabad</div>
          <a href="/property/${item.slug}" style="font-size:12px;font-weight:700;color:#AE432E;text-decoration:none">View details →</a>
        </div>`
      );
      markersRef.current.set(item.id, marker);
    }
  }, [items, highlightedId]);

  return (
    <div
      ref={containerRef}
      className={`isolate relative z-0 ${className}`}
      aria-label="Interactive StaySetu Ahmedabad accommodation map"
    />
  );
}
