"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  CheckSquare,
  Download,
  MapPin,
  Printer,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { formatINR } from "@/lib/utils";

interface LocalityStat {
  slug: string;
  name: string;
  pinCode: string;
  avgRentMin: number | null;
  avgRentMax: number | null;
  description: string | null;
  listingCount: number;
}

const PG_INSPECTION_CHECKLIST = `STAYSETU — 12-POINT PG & HOSTEL INSPECTION CHECKLIST (AHMEDABAD)
====================================================================
1. Visit the exact room & bathroom in person before paying any token/deposit.
2. Verify electricity billing: is AC billed separately via sub-meter, and at what per-unit rate?
3. Confirm notice period (typically 30 days) and deposit refund timeline in writing.
4. Check water supply (24x7 corporation/borewell + RO drinking water).
5. Test mobile network & Wi-Fi speed inside the room (especially for WFH/study).
6. Check summer ventilation, ceiling fan, and AC cooling condition.
7. Confirm meal timings, Sunday/holiday meal availability, and veg/non-veg kitchen rules.
8. Inspect laundry arrangement (washing machine, drying area, or dhobi service).
9. Verify curfew timings, guest/parent visit policy, and biometric/warden security.
10. Check two-wheeler parking safety and lockable wardrobe/cupboard space.
11. Confirm who handles plumbing/electrical repairs and turnaround time.
12. Take a signed receipt or digital acknowledgement for every payment made.`;

const MOVING_CHECKLIST = `STAYSETU — MOVING TO AHMEDABAD CHECKLIST
========================================
[ ] Keep 2–3 passport photos & valid college/office ID handy (do not hand over original IDs).
[ ] Download Ahmedabad Metro & BRTS route maps for your daily commute.
[ ] Pack light cotton clothing for Ahmedabad summers + light jacket for Dec–Jan.
[ ] Carry a universal power strip, padlock for hostel locker, and basic first-aid kit.
[ ] Confirm tiffin/mess arrangement for your first week before settling in.
[ ] Set up UPI/bank alerts and always collect written rent receipts.`;

export function ToolsClient({ localities }: { localities: LocalityStat[] }) {
  const [activeTab, setActiveTab] = useState<
    "calculator" | "localities" | "splitter" | "checklists"
  >("calculator");

  // 1. True Monthly Cost Calculator
  const [rent, setRent] = useState(8500);
  const [deposit, setDeposit] = useState(8500);
  const [electricity, setElectricity] = useState(900);
  const [food, setFood] = useState(2500);
  const [laundry, setLaundry] = useState(400);
  const [internet, setInternet] = useState(0);
  const [transport, setTransport] = useState(800);
  const [oneTime, setOneTime] = useState(500);

  const monthlyTotal = rent + electricity + food + laundry + internet + transport;
  const moveInCash = rent + deposit + oneTime;

  // 2. Locality Comparison
  const [locA, setLocA] = useState(localities[0]?.slug || "navrangpura");
  const [locB, setLocB] = useState(localities[3]?.slug || "satellite");
  const [locC, setLocC] = useState(localities[4]?.slug || "prahlad-nagar");

  const comparedLocs = useMemo(
    () =>
      [locA, locB, locC]
        .map((slug) => localities.find((l) => l.slug === slug))
        .filter((l): l is LocalityStat => Boolean(l)),
    [locA, locB, locC, localities]
  );

  // 3. Room-Sharing Expense Splitter
  const [flatmates, setFlatmates] = useState(3);
  const [flatRent, setFlatRent] = useState(24000);
  const [flatUtilities, setFlatUtilities] = useState(2400);
  const [flatMaid, setFlatMaid] = useState(3000);
  const [flatWifi, setFlatWifi] = useState(900);
  const totalShared = flatRent + flatUtilities + flatMaid + flatWifi;
  const perPersonShare = Math.round(totalShared / Math.max(1, flatmates));

  function downloadText(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="border-b border-[#E7E0D7] pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE78A] px-3 py-1 text-xs font-bold text-[#40243B]">
          100% Free Utilities · No Sign-In Required
        </div>
        <h1 className="mt-3 text-2xl font-bold text-[#40243B] sm:text-3xl">
          StaySetu Planning &amp; Comparison Tools
        </h1>
        <p className="mt-1 text-sm text-[#6A5864]">
          Budget your true monthly stay cost, compare Ahmedabad localities,
          split flatshare bills, and download inspection checklists.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: "calculator" as const, label: "Monthly Cost Calculator", icon: Calculator },
            { id: "localities" as const, label: "Compare Localities", icon: MapPin },
            { id: "splitter" as const, label: "Flatmate Bill Splitter", icon: Users },
            { id: "checklists" as const, label: "PG & Moving Checklists", icon: CheckSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? "border-[#40243B] bg-[#40243B] text-[#FFFAF1]"
                    : "border-[#E7E0D7] bg-white text-[#6A5864] hover:text-[#40243B]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. True Monthly Cost Calculator */}
      {activeTab === "calculator" && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 grid grid-cols-1 gap-4 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:grid-cols-2 sm:p-6">
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Monthly Rent (₹)
              </label>
              <Input
                type="number"
                value={rent}
                onChange={(e) => setRent(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Security Deposit (One-time, ₹)
              </label>
              <Input
                type="number"
                value={deposit}
                onChange={(e) => setDeposit(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Electricity / AC Sub-meter (₹/mo)
              </label>
              <Input
                type="number"
                value={electricity}
                onChange={(e) => setElectricity(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Food / Tiffin / Extra Meals (₹/mo)
              </label>
              <Input
                type="number"
                value={food}
                onChange={(e) => setFood(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Laundry &amp; Housekeeping (₹/mo)
              </label>
              <Input
                type="number"
                value={laundry}
                onChange={(e) => setLaundry(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Internet / Wi-Fi (₹/mo, 0 if included)
              </label>
              <Input
                type="number"
                value={internet}
                onChange={(e) => setInternet(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Metro / BRTS / Commute (₹/mo)
              </label>
              <Input
                type="number"
                value={transport}
                onChange={(e) => setTransport(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                One-time Move-in / KYC / Supplies (₹)
              </label>
              <Input
                type="number"
                value={oneTime}
                onChange={(e) => setOneTime(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-[#40243B] p-6 text-[#FFFAF1] space-y-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#DCE78A]">
                True Monthly Living Cost
              </div>
              <div className="mt-1 font-mono text-3xl font-bold">
                {formatINR(monthlyTotal)}
                <span className="text-sm font-normal text-[#D9E4F2]">/mo</span>
              </div>
            </div>
            <div className="border-t border-white/15 pt-4">
              <div className="text-xs uppercase tracking-wider text-[#DCE78A]">
                Upfront Move-In Cash Needed
              </div>
              <div className="mt-1 font-mono text-2xl font-bold">
                {formatINR(moveInCash)}
              </div>
              <p className="mt-1 text-xs text-[#D9E4F2]">
                Includes 1st month rent + refundable deposit + one-time charges.
              </p>
            </div>
            <Link href={`/search?maxRent=${rent}`} className="block">
              <Button variant="accent" className="w-full">
                Find Stays Under {formatINR(rent)}
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* 2. Locality Comparison Engine */}
      {activeTab === "localities" && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: "Locality 1", val: locA, set: setLocA },
              { label: "Locality 2", val: locB, set: setLocB },
              { label: "Locality 3", val: locC, set: setLocC },
            ].map((picker) => (
              <div key={picker.label}>
                <label className="block text-xs font-semibold text-[#40243B]">
                  {picker.label}
                </label>
                <Select
                  value={picker.val}
                  onChange={(e) => picker.set(e.target.value)}
                  className="mt-1"
                >
                  {localities.map((l) => (
                    <option key={l.slug} value={l.slug}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {comparedLocs.map((l) => (
              <div
                key={l.slug}
                className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#40243B]">{l.name}</h2>
                  <span className="font-mono text-xs text-[#6A5864]">
                    PIN {l.pinCode}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#6A5864]">
                  {l.description || "Ahmedabad residential & student hub."}
                </p>
                <div className="rounded-lg bg-[#FFFAF1] p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#6A5864]">Observed Rent Range</span>
                    <span className="font-mono font-bold text-[#126859]">
                      {l.avgRentMin && l.avgRentMax
                        ? `${formatINR(l.avgRentMin)} – ${formatINR(l.avgRentMax)}`
                        : "Data pending"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6A5864]">Active Listings</span>
                    <span className="font-semibold text-[#40243B]">
                      {l.listingCount}
                    </span>
                  </div>
                </div>
                <Link href={`/ahmedabad/pg/${l.slug}`} className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    Explore {l.name} PGs →
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Room-Sharing Expense Splitter */}
      {activeTab === "splitter" && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E7E0D7] bg-white p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Number of Flatmates
                </label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={flatmates}
                  onChange={(e) => setFlatmates(Number(e.target.value) || 1)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Total Flat Rent (₹)
                </label>
                <Input
                  type="number"
                  value={flatRent}
                  onChange={(e) => setFlatRent(Number(e.target.value) || 0)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Electricity &amp; Gas (₹)
                </label>
                <Input
                  type="number"
                  value={flatUtilities}
                  onChange={(e) => setFlatUtilities(Number(e.target.value) || 0)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Maid / Cook (₹)
                </label>
                <Input
                  type="number"
                  value={flatMaid}
                  onChange={(e) => setFlatMaid(Number(e.target.value) || 0)}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Shared Fiber Wi-Fi (₹)
              </label>
              <Input
                type="number"
                value={flatWifi}
                onChange={(e) => setFlatWifi(Number(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-[#D9E4F2] p-6 flex flex-col justify-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#40243B]">
              Per-Person Monthly Share ({flatmates} flatmates)
            </div>
            <div className="mt-2 font-mono text-4xl font-bold text-[#40243B]">
              {formatINR(perPersonShare)}
              <span className="text-base font-normal">/person</span>
            </div>
            <p className="mt-2 text-xs text-[#162B2B]">
              Total combined household expense: {formatINR(totalShared)}/month.
            </p>
          </div>
        </div>
      )}

      {/* 4. Downloadable Checklists */}
      {activeTab === "checklists" && (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#40243B]">
              12-Point PG &amp; Hostel Inspection Checklist
            </h2>
            <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#FFFAF1] p-4 text-xs leading-relaxed text-[#162B2B]">
              {PG_INSPECTION_CHECKLIST}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  downloadText("staysetu-pg-inspection-checklist.txt", PG_INSPECTION_CHECKLIST)
                }
              >
                <Download className="h-4 w-4" />
                Download Checklist (.txt)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Print
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#40243B]">
              Moving to Ahmedabad Checklist
            </h2>
            <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#FFFAF1] p-4 text-xs leading-relaxed text-[#162B2B]">
              {MOVING_CHECKLIST}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  downloadText("staysetu-moving-to-ahmedabad.txt", MOVING_CHECKLIST)
                }
              >
                <Download className="h-4 w-4" />
                Download Checklist (.txt)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
