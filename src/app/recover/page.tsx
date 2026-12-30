"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RecoverAccountPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process recovery request.");
        return;
      }
      setMessage(
        data.message ||
          "If an account exists for that email, recovery instructions have been queued."
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[#e7e5e4] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#1c1917]">Account Recovery</h1>
        <p className="mt-1 text-sm text-[#57534e]">
          Enter your registered email to request password recovery.
        </p>

        {message ? (
          <div className="mt-6 rounded-lg border border-[#99f6e4] bg-[#f0fdfa] p-4 text-sm text-[#0f766e]">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {error && (
              <p className="text-xs font-medium text-red-600">{error}</p>
            )}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Sending..." : "Request Recovery"}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[#57534e]">
          <Link href="/login" className="font-semibold text-[#c2410c] hover:underline">
            Back to Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
