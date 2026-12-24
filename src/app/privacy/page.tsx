import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Privacy Policy (DPDP Act 2023)",
  description: `How ${BRAND_CONFIG.name} collects, protects, and lets you export or delete your personal data under India's DPDP Act 2023.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold text-[#1c1917]">
        Privacy Policy &amp; DPDP Act 2023 Compliance
      </h1>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-4 text-sm text-[#57534e]">
        <p>
          <strong>Data Minimization:</strong> {BRAND_CONFIG.name} collects only
          the minimum information needed to run your account, roommate profile,
          or property listings. We do <strong>not</strong> collect Aadhaar
          numbers or government ID copies.
        </p>
        <p>
          <strong>Explicit Consent:</strong> Phone and WhatsApp numbers on
          property listings are displayed publicly only when the owner
          explicitly enables contact consent.
        </p>
        <p>
          <strong>Your Rights (Access &amp; Erasure):</strong> You can export a
          full JSON copy of your personal data or permanently delete your
          account at any time from your{" "}
          <Link href="/dashboard" className="text-[#c2410c] underline">
            User Dashboard
          </Link>
          .
        </p>
        {BRAND_CONFIG.grievanceEmail ? (
          <p>
            <strong>Grievance Officer:</strong> {BRAND_CONFIG.grievanceEmail}
          </p>
        ) : (
          <p>
            <strong>Grievance &amp; Data Rights Requests:</strong> Submit a
            request directly through your{" "}
            <Link href="/dashboard" className="text-[#c2410c] underline">
              User Dashboard
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
