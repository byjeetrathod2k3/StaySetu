"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, ShieldCheck, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BRAND_CONFIG } from "@/config/brand";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"seeker" | "owner">("seeker");
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dpdpConsent) {
      setError("Please consent to the Privacy Policy to create an account.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          password,
          role,
          dpdpConsent: true,
          marketingConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      router.push(role === "owner" ? "/owner" : "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-2xl items-center px-4 py-6 sm:px-6 sm:py-8">
      <div className="w-full rounded-2xl border border-[#E7E0D7] bg-white p-5 shadow-[var(--shadow-sm)] sm:p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-[#E7E0D7] pb-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-[#40243B] sm:text-2xl">
              Create Free Account
            </h1>
            <p className="mt-0.5 text-xs text-[#6A5864] sm:text-sm">
              Zero brokerage for seekers, roommates, and property owners.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#DCE78A] px-2.5 py-1 text-[11px] font-semibold text-[#40243B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% Free
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Segmented Account Type */}
          <div>
            <span className="block text-xs font-semibold text-[#40243B]">
              I am joining as
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("seeker")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  role === "seeker"
                    ? "border-[#40243B] bg-[#40243B] text-white"
                    : "border-[#E7E0D7] bg-[#FFFAF1] text-[#162B2B] hover:border-[#40243B]/40"
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                <span className="truncate">Seeker / Roommate</span>
              </button>
              <button
                type="button"
                onClick={() => setRole("owner")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  role === "owner"
                    ? "border-[#40243B] bg-[#40243B] text-white"
                    : "border-[#E7E0D7] bg-[#FFFAF1] text-[#162B2B] hover:border-[#40243B]/40"
                }`}
              >
                <Building2 className="h-4 w-4 shrink-0" />
                <span className="truncate">Property Owner</span>
              </button>
            </div>
          </div>

          {/* Compact Adaptive 2-Column Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-[#40243B]"
              >
                Full Name <span className="text-[#AE432E]">*</span>
              </label>
              <Input
                id="reg-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Mehta"
                className="mt-1"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-[#40243B]"
              >
                Email Address <span className="text-[#AE432E]">*</span>
              </label>
              <Input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-[#40243B]"
              >
                Password (min 8 chars){" "}
                <span className="text-[#AE432E]">*</span>
              </label>
              <div className="relative mt-1">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6A5864] hover:text-[#40243B] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold text-[#40243B]"
              >
                Phone Number{" "}
                <span className="font-normal text-[#6A5864]">(Optional)</span>
              </label>
              <Input
                id="reg-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98250 XXXXX"
                className="mt-1"
              />
            </div>
          </div>

          {/* Consent Checkboxes */}
          <div className="space-y-2 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-3 text-xs text-[#6A5864]">
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={(e) => setDpdpConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#40243B]"
              />
              <span>
                I accept the{" "}
                <Link
                  href="/terms"
                  className="font-semibold text-[#40243B] underline hover:text-[#AE432E]"
                >
                  Terms
                </Link>{" "}
                and consent to {BRAND_CONFIG.name} processing my account data per
                the{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-[#40243B] underline hover:text-[#AE432E]"
                >
                  Privacy Policy
                </Link>{" "}
                (DPDP Act 2023).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#40243B]"
              />
              <span>
                Optional: Send me occasional availability reminders &amp; city
                guides.
              </span>
            </label>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#AE432E]" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
            <Button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto sm:min-w-[200px]"
            >
              {loading ? "Creating account..." : "Create Free Account"}
            </Button>
            <p className="text-xs text-[#6A5864]">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#40243B] underline hover:text-[#AE432E]"
              >
                Sign in
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
