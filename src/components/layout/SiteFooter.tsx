import React from "react";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { CookieSettingsButton } from "@/components/providers/CookieSettingsButton";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E7E0D7] bg-[#40243B] text-[#FFFAF1] mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <img
              src="/brand/logo-dark.png"
              alt="StaySetu — Find your space. Find your people."
              className="h-10 w-auto object-contain"
            />
            <p className="mt-3 text-sm leading-relaxed text-[#D9E4F2]">
              100% free, zero-brokerage accommodation &amp; roommate discovery
              for students and working professionals in Ahmedabad, Gujarat.
            </p>
            <p className="mt-3 text-xs text-[#DCE78A]">
              Directory listings await owner verification.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#DCE78A]">
              Discover Ahmedabad
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D9E4F2]">
              <li><Link href="/ahmedabad" className="hover:text-[#DCE78A]">Ahmedabad Hub</Link></li>
              <li><Link href="/ahmedabad/pg" className="hover:text-[#DCE78A]">PGs in Ahmedabad</Link></li>
              <li><Link href="/ahmedabad/hostels" className="hover:text-[#DCE78A]">Hostels in Ahmedabad</Link></li>
              <li><Link href="/ahmedabad/coliving" className="hover:text-[#DCE78A]">Co-Living Spaces</Link></li>
              <li><Link href="/ahmedabad/flatmates" className="hover:text-[#DCE78A]">Find a Flatmate</Link></li>
              <li><Link href="/locations" className="hover:text-[#DCE78A]">All Localities &amp; Landmarks</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#DCE78A]">
              Popular Hubs &amp; Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D9E4F2]">
              <li><Link href="/ahmedabad/pg/navrangpura" className="hover:text-[#DCE78A]">PG in Navrangpura</Link></li>
              <li><Link href="/ahmedabad/girls-pg/satellite" className="hover:text-[#DCE78A]">Girls PG in Satellite</Link></li>
              <li><Link href="/ahmedabad/pg-near/gujarat-university" className="hover:text-[#DCE78A]">PG near Gujarat University</Link></li>
              <li><Link href="/ahmedabad/pg-under-8000" className="hover:text-[#DCE78A]">PG Under ₹8,000</Link></li>
              <li><Link href="/tools" className="hover:text-[#DCE78A]">Monthly Cost Calculator &amp; Tools</Link></li>
              <li><Link href="/guides" className="hover:text-[#DCE78A]">Ahmedabad Stay Guides</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#DCE78A]">
              Trust &amp; Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D9E4F2]">
              <li><Link href="/list-property" className="hover:text-[#DCE78A]">List Your Property Free</Link></li>
              <li><Link href="/about" className="hover:text-[#DCE78A]">About {BRAND_CONFIG.name}</Link></li>
              <li><Link href="/safety" className="hover:text-[#DCE78A]">Safety &amp; Verification Tiers</Link></li>
              <li><Link href="/community-guidelines" className="hover:text-[#DCE78A]">Community Guidelines</Link></li>
              <li><Link href="/help" className="hover:text-[#DCE78A]">Help Centre &amp; Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-[#DCE78A]">Privacy Policy (DPDP)</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-[#DCE78A]">Cookie Policy</Link></li>
              <li><Link href="/copyright" className="hover:text-[#DCE78A]">Copyright &amp; Removal</Link></li>
              <li><Link href="/verification-policy" className="hover:text-[#DCE78A]">Verification Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#DCE78A]">Terms &amp; Report Issue</Link></li>
              <li><CookieSettingsButton /></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#D9E4F2] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {BRAND_CONFIG.name}. {BRAND_CONFIG.tagline}</p>
          {BRAND_CONFIG.contactEmail ? (
            <p>Contact: {BRAND_CONFIG.contactEmail}</p>
          ) : (
            <p>
              <Link href="/help" className="hover:text-[#DCE78A]">
                Help Centre &amp; Report an Issue
              </Link>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
