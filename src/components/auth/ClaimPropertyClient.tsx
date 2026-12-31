"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Camera, CheckCircle2, Phone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ClaimPropertyClientProps {
  token: string;
  valid: boolean;
  reason?: string;
  property?: {
    id: string;
    title: string;
    slug: string;
    addressLine: string;
    imagesCount: number;
  };
  maskedPhone?: string;
  nextUrl?: string;
}

export function ClaimPropertyClient({
  token,
  valid,
  reason,
  property,
  maskedPhone,
  nextUrl,
}: ClaimPropertyClientProps) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/claim-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          phone,
          ownerName: ownerName.trim() || undefined,
          next: nextUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify mobile number.");
        setSubmitting(false);
        return;
      }
      router.push(data.redirectTo || "/owner");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  if (!valid || !property) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-[#E7E0D7] bg-[#FFFAF1] p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#40243B]">
            Invite Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#6A5864]">
            {reason || "This PG claim link is invalid or has expired."}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href="/login">
              <Button className="w-full bg-[#40243B] text-white hover:bg-[#40243B]/90 sm:w-auto">
                Go to Login
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" className="w-full sm:w-auto">
                Back to StaySetu
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
      <div className="rounded-2xl border border-[#E7E0D7] bg-[#FFFAF1] p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#40243B]/10 px-3 py-1 text-xs font-semibold text-[#40243B]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>StaySetu PG Owner Verification</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#40243B]">
          {nextUrl?.includes("inquiries")
            ? "Verify Mobile to View Lead Details"
            : "Claim & Upload Photos for Your PG"}
        </h1>

        <div className="mt-4 rounded-xl border border-[#E7E0D7] bg-white p-4">
          <p className="text-sm font-bold text-[#40243B]">{property.title}</p>
          <p className="mt-1 text-xs text-[#6A5864]">{property.addressLine}</p>
          <div className="mt-2 flex items-center gap-2 text-xs font-medium text-[#6A5864]">
            <Camera className="h-3.5 w-3.5 text-[#40243B]" />
            <span>
              Current photos:{" "}
              <strong className="text-[#40243B]">{property.imagesCount}</strong>
              {property.imagesCount === 0
                ? " — Add clear photos to get 3x more inquiries!"
                : ""}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="owner-phone"
              className="block text-xs font-semibold uppercase tracking-wider text-[#40243B]"
            >
              Confirm Your Registered Mobile Number
            </label>
            <p className="mt-1 text-xs text-[#6A5864]">
              Enter the 10-digit mobile number listed for this PG (hint:{" "}
              <span className="font-mono font-semibold text-[#40243B]">
                {maskedPhone}
              </span>
              )
            </p>
            <div className="relative mt-2">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A5864]" />
              <Input
                id="owner-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="bg-white pl-9 text-base"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="owner-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#40243B]"
            >
              Your Name (Optional)
            </label>
            <Input
              id="owner-name"
              type="text"
              autoComplete="name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Rameshbhai Patel"
              className="mt-1.5 bg-white"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="h-11 w-full bg-[#40243B] text-sm font-semibold text-white hover:bg-[#40243B]/90"
          >
            {submitting
              ? "Verifying..."
              : "Log In & Upload PG Photos"}
          </Button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FAF4E8] p-3 text-xs text-[#6A5864]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#40243B]" />
          <p>
            After confirming your number, you&apos;ll be taken directly to your
            Owner Portal to upload Exterior, Room, Bathroom, and Common Area
            photos and manage rent or bed availability.
          </p>
        </div>
      </div>
    </div>
  );
}
