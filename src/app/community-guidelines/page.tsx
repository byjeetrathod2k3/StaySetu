import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Community Guidelines",
  description: "Standards for honest listings, respectful roommate communication, and zero discrimination.",
  alternates: { canonical: "/community-guidelines" },
};

export default function CommunityGuidelinesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold text-[#1c1917]">
        Community Guidelines
      </h1>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-4 text-sm text-[#57534e]">
        <p>
          <strong>Honest Representation:</strong> Property owners must publish
          accurate rent, deposit, food, and bed-availability details. Duplicate
          or misleading listings are removed.
        </p>
        <p>
          <strong>No Spam or Scraping:</strong> Bulk harvesting of owner
          contact details or sending unsolicited promotional messages is strictly
          prohibited.
        </p>
        <p>
          <strong>Respectful Roommate Discovery:</strong> Communicate politely
          and respect each member&apos;s privacy and lifestyle preferences.
        </p>
      </div>
    </div>
  );
}
