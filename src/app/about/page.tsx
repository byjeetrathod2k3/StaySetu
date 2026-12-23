import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `About ${BRAND_CONFIG.name}`,
  description: `Learn about ${BRAND_CONFIG.name}'s zero-brokerage, open-source mission for Ahmedabad students and professionals.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold text-[#1c1917]">
        About {BRAND_CONFIG.name}
      </h1>
      <p className="text-base leading-relaxed text-[#57534e]">
        {BRAND_CONFIG.name} is an open-source, community-first accommodation
        discovery platform built for Ahmedabad, Gujarat. Our mission is simple:
        help students, working professionals, and property owners connect
        directly without brokerage, paywalls, or spam.
      </p>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-3 text-sm text-[#57534e]">
        <h2 className="text-base font-bold text-[#1c1917]">Core Commitments</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>100% free property listings and accommodation discovery.</li>
          <li>Zero brokerage, zero booking commissions, zero subscriptions.</li>
          <li>Clear separation of Demo Listings and genuine owner listings.</li>
          <li>Explicit owner consent before displaying phone or WhatsApp numbers.</li>
          <li>MIT-licensed open-source codebase.</li>
        </ul>
      </div>
      <div className="flex gap-4 text-sm font-semibold text-[#c2410c]">
        <Link href="/search" className="hover:underline">Explore Stays →</Link>
        <Link href="/list-property" className="hover:underline">List Property Free →</Link>
      </div>
    </div>
  );
}
