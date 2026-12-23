"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-8 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-[#AE432E]">
          Something went wrong
        </div>
        <h1 className="text-2xl font-bold text-[#40243B]">
          We couldn&apos;t load this page
        </h1>
        <p className="text-sm text-[#6A5864]">
          Please try again or return to the StaySetu homepage.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button onClick={() => reset()}>Try Again</Button>
          <Link href="/">
            <Button variant="outline">Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
