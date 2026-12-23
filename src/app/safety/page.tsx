import React from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Safety Guidelines",
  description:
    "Essential safety guidelines for visiting PGs, verifying owners, and meeting roommates in Ahmedabad.",
  alternates: { canonical: "/safety" },
};

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <div className="flex items-center gap-2 text-[#0f766e]">
        <ShieldCheck className="h-6 w-6" />
        <h1 className="text-3xl font-bold text-[#1c1917]">Safety Guidelines</h1>
      </div>
      <p className="text-sm text-[#57534e]">
        Your safety comes first. Follow these practical steps before finalizing
        any PG, hostel, or roommate arrangement:
      </p>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-4 text-sm text-[#57534e]">
        <div>
          <h2 className="font-bold text-[#1c1917]">1. Never Pay Advance Before Visiting</h2>
          <p className="mt-1">
            Always inspect the room, bathroom, kitchen, and neighbourhood in
            person during daylight hours before paying any token or security deposit.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[#1c1917]">2. Get Terms in Writing</h2>
          <p className="mt-1">
            Confirm monthly rent, electricity meter rate, notice period, and
            deposit refund conditions on a written receipt or agreement.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[#1c1917]">3. Meet Roommates in Public First</h2>
          <p className="mt-1">
            When teaming up with a new flatmate, meet at a public café or campus
            first and share your visit details with a friend or family member.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[#1c1917]">4. Report Suspicious Listings</h2>
          <p className="mt-1">
            Use the &ldquo;Report incorrect details&rdquo; button on any listing if
            someone demands upfront UPI transfers before a visit.
          </p>
        </div>
      </div>
    </div>
  );
}
