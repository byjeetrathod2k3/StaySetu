import type { Metadata } from "next";
import Link from "next/link";
import {
  CONSENT_POLICY_VERSION,
  CONSENT_TTL_DAYS,
  COOKIE_AND_STORAGE_INVENTORY,
} from "@/lib/consent";
import { CookieSettingsButton } from "@/components/providers/CookieSettingsButton";

export const metadata: Metadata = {
  title: "Cookie Policy & Storage Inventory",
  description:
    "Complete cookie and browser storage inventory, consent categories, and preference controls for StaySetu.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E0D7] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#AE432E]">
              Policy Version {CONSENT_POLICY_VERSION}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#40243B] sm:text-3xl">
              Cookie &amp; Browser Storage Policy
            </h1>
            <p className="mt-2 text-sm text-[#6A5864]">
              StaySetu keeps optional storage disabled until you grant consent.
              Preferences expire after {CONSENT_TTL_DAYS} days or when the
              policy version changes.
            </p>
          </div>
          <CookieSettingsButton
            label="Manage Cookie Preferences"
            className="inline-flex h-10 items-center rounded-lg bg-[#40243B] px-4 text-xs font-semibold text-white hover:bg-[#40243B]/90 cursor-pointer"
          />
        </div>

        <section className="mt-6 space-y-3 text-sm leading-relaxed text-[#162B2B]">
          <h2 className="text-lg font-bold text-[#40243B]">
            1. Consent Categories
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[#6A5864]">
            <li>
              <strong className="text-[#162B2B]">Strictly Necessary:</strong>{" "}
              Required for authentication security (<code>staysetu_session</code>),
              consent memory, and owner listing draft autosave. Always active.
            </li>
            <li>
              <strong className="text-[#162B2B]">Functional &amp; Preferences:</strong>{" "}
              Remembers your language (English, Gujarati, Hindi) and property
              comparison tray across visits.
            </li>
            <li>
              <strong className="text-[#162B2B]">Analytics &amp; Performance:</strong>{" "}
              PII-free usage metrics to improve Ahmedabad locality coverage.
            </li>
            <li>
              <strong className="text-[#162B2B]">Marketing &amp; Advertising:</strong>{" "}
              Currently inactive globally; reserved for future Google AdSense
              monetization only after approval and explicit consent.
            </li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-[#40243B]">
            2. Verified Cookie &amp; Storage Inventory
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#E7E0D7]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#FFFAF1] text-[#40243B]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Name</th>
                  <th className="px-3 py-2.5 font-semibold">Type</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  <th className="px-3 py-2.5 font-semibold">Purpose</th>
                  <th className="px-3 py-2.5 font-semibold">Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D7] bg-white">
                {COOKIE_AND_STORAGE_INVENTORY.map((item) => (
                  <tr key={item.name}>
                    <td className="px-3 py-2.5 font-mono text-xs font-medium text-[#162B2B]">
                      {item.name}
                    </td>
                    <td className="px-3 py-2.5 text-[#6A5864]">
                      {item.mechanism}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full bg-[#D9E4F2] px-2 py-0.5 text-[11px] font-medium text-[#162B2B]">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#6A5864]">{item.purpose}</td>
                    <td className="px-3 py-2.5 text-[#6A5864]">
                      {item.expiration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 space-y-2 text-sm text-[#6A5864]">
          <h2 className="text-lg font-bold text-[#40243B]">
            3. Withdrawing Consent
          </h2>
          <p>
            When you withdraw optional consent, StaySetu immediately stops
            subsequent optional storage/tracking and removes accessible optional{" "}
            <code>localStorage</code> keys and first-party analytics cookies.
            If third-party services are enabled in future, previously transmitted
            data held by external vendors cannot be deleted directly by
            StaySetu and must be requested under those providers&apos; policies.
          </p>
          <p className="pt-2">
            See also:{" "}
            <Link href="/privacy" className="font-semibold text-[#40243B] underline">
              Privacy Policy (DPDP)
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="font-semibold text-[#40243B] underline">
              Terms &amp; Conditions
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
