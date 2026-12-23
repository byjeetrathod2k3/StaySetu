"use client";

import React, { useEffect } from "react";
import { useConsent } from "@/components/providers/ConsentProvider";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    __staysetuAdsenseLoaded?: boolean;
  }
}

interface AdSlotProps {
  slotKey: string;
  globalEnabled: boolean;
  slotEnabled: boolean;
  publisherId?: string;
  adUnitId?: string | null;
  minHeightPx?: number;
}

export function AdSlot({
  slotKey,
  globalEnabled,
  slotEnabled,
  publisherId,
  adUnitId,
  minHeightPx = 90,
}: AdSlotProps) {
  const { consent } = useConsent();
  const advertisingAllowed = Boolean(consent?.categories.advertising);
  const validPublisher = Boolean(
    publisherId && /^ca-pub-\d{16}$/.test(publisherId.trim())
  );
  const shouldRender =
    globalEnabled && slotEnabled && validPublisher && advertisingAllowed;

  useEffect(() => {
    if (!shouldRender || !publisherId) return;
    if (typeof window === "undefined") return;

    if (!window.__staysetuAdsenseLoaded) {
      window.__staysetuAdsenseLoaded = true;
      const existing = document.querySelector(
        'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
      );
      if (!existing) {
        const script = document.createElement("script");
        script.async = true;
        script.crossOrigin = "anonymous";
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          publisherId.trim()
        )}`;
        document.head.appendChild(script);
      }
    }

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Gracefully ignore ad blockers or unfilled slots
    }
  }, [shouldRender, publisherId, slotKey]);

  // Strictly hidden by default until global Ads + slot + valid Publisher ID + explicit advertising consent are enabled
  if (!shouldRender) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsored Advertisement"
      className="my-6 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-3 text-center"
    >
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6A5864]">
        Advertisement
      </div>
      <div
        id={`ad-slot-${slotKey}`}
        style={{ minHeight: `${minHeightPx}px` }}
        className="flex items-center justify-center rounded-lg bg-white text-xs text-[#6A5864]"
      >
        <ins
          className="adsbygoogle block w-full"
          data-ad-client={publisherId}
          data-ad-slot={adUnitId || ""}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
