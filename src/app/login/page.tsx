"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BRAND_CONFIG } from "@/config/brand";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nextUrl =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("next")
      : null;
  const isLeadReviewPrompt = Boolean(nextUrl && nextUrl.includes("inquiries"));
  const isOwnerPrompt = Boolean(nextUrl && nextUrl.startsWith("/owner"));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      const role = data.user?.role;
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : null;
      const target =
        safeNext ||
        (role === "admin" ? "/admin" : role === "owner" ? "/owner" : "/dashboard");
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[#e7e5e4] bg-white p-6 sm:p-8 shadow-[var(--shadow-xs)]">
        <h1 className="text-2xl font-bold text-[#1c1917]">
          Sign in to {BRAND_CONFIG.name}
        </h1>
        <p className="mt-1 text-sm text-[#57534e]">
          Access your saved stays, roommate profile, or owner listings.
        </p>

        {isOwnerPrompt && (
          <div className="mt-4 rounded-xl border border-[#b6ded6] bg-[#eef7f5] p-3.5 text-xs text-[#126859]">
            <strong className="block font-semibold">
              {isLeadReviewPrompt
                ? "Sign in required to view lead contact details"
                : "Owner Portal sign-in required"}
            </strong>
            <span className="mt-0.5 block">
              {isLeadReviewPrompt
                ? "For seeker privacy (DPDP Act 2023), lead phone numbers and emails are only visible after you sign in to your Owner Portal."
                : "Sign in with your registered owner account to manage your properties and inquiries."}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1c1917]">
              Email Address
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#1c1917]">
                Password
              </label>
              <Link
                href="/recover"
                className="text-xs font-medium text-[#c2410c] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#b91c1c]">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#57534e]">
          New to {BRAND_CONFIG.name}?{" "}
          <Link href="/register" className="font-semibold text-[#c2410c] hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </div>
  );
}
