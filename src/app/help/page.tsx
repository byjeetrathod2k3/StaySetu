import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "Help Centre & Contact",
  description: `Get help with ${BRAND_CONFIG.name}, report an issue, or contact our Ahmedabad support team.`,
  alternates: { canonical: "/help" },
};

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold text-[#1c1917]">
        Help Centre &amp; Contact Us
      </h1>
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-6 space-y-4 text-sm text-[#57534e]">
        <div>
          <h2 className="font-bold text-[#1c1917]">Is {BRAND_CONFIG.name} really free?</h2>
          <p className="mt-1">
            Yes. Both listing a property and contacting owners are 100% free
            with zero brokerage or commissions.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[#1c1917]">How do I update or delete my listing?</h2>
          <p className="mt-1">
            Sign in to your <Link href="/owner" className="text-[#c2410c] underline">Owner Portal</Link> to update rent, available beds, or archive a listing anytime.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[#1c1917]">Support &amp; Grievance Requests</h2>
          {BRAND_CONFIG.contactEmail || BRAND_CONFIG.grievanceEmail ? (
            <p className="mt-1">
              {BRAND_CONFIG.contactEmail ? (
                <>
                  General support: <strong>{BRAND_CONFIG.contactEmail}</strong>
                  <br />
                </>
              ) : null}
              {BRAND_CONFIG.grievanceEmail ? (
                <>
                  Privacy / DPDP Grievance Officer:{" "}
                  <strong>{BRAND_CONFIG.grievanceEmail}</strong>
                </>
              ) : null}
            </p>
          ) : (
            <p className="mt-1">
              Use the &ldquo;Report incorrect details&rdquo; button on any
              property page to flag inaccurate listings, or submit a data rights
              or grievance request from your{" "}
              <Link href="/dashboard" className="text-[#c2410c] underline">
                User Dashboard
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
