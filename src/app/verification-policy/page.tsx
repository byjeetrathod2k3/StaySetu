import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Verification & Trust Policy",
  description:
    "How StaySetu classifies directory listings, contact-verified listings, and owner-verified properties.",
  alternates: { canonical: "/verification-policy" },
};

export default function VerificationPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AE432E]">
          Policy Version 2026-12-20.1
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#40243B] sm:text-3xl">
          Listing Verification &amp; Trust Policy
        </h1>
        <p className="mt-2 text-sm text-[#6A5864]">
          StaySetu is a free accommodation discovery platform connecting
          students and professionals directly with owners. We do not act as
          broker, landlord, or escrow agent.
        </p>

        <div className="mt-6 space-y-4 text-sm text-[#6A5864]">
          <div className="rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4">
            <h2 className="font-bold text-[#40243B]">
              1. Unverified / Directory Listing
            </h2>
            <p className="mt-1">
              Imported or newly submitted listings awaiting direct owner claim
              and moderation review. Rent and bed availability appear as &ldquo;On
              request&rdquo; until confirmed by the owner. Private phone numbers
              are hidden unless the owner explicitly grants publication consent.
            </p>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
            <h2 className="font-bold text-[#40243B]">
              2. Owner-Verified Listing
            </h2>
            <p className="mt-1">
              Indicates that an administrator reviewed the owner&apos;s claim
              submission and verified contact responsiveness. It does{" "}
              <strong className="text-[#162B2B]">not</strong> guarantee
              structural safety, legal title, or offline rental terms.
            </p>
          </div>

          <div className="rounded-xl border border-[#AE432E]/30 bg-[#AE432E]/5 p-4">
            <h2 className="font-bold text-[#AE432E]">
              Safety Reminder for Seekers
            </h2>
            <p className="mt-1 text-[#162B2B]">
              Always inspect the property in person, verify identity and rental
              receipts, and never transfer booking advances or security deposits
              to unverified accounts.
            </p>
          </div>

          <p className="pt-2">
            <Link href="/safety" className="font-semibold text-[#40243B] underline">
              Read Safety Guidelines
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
