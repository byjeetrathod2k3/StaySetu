import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="text-sm font-semibold text-[#c2410c]">404</div>
      <h1 className="mt-2 text-2xl font-bold text-[#1c1917]">Page not found</h1>
      <p className="mt-2 text-sm text-[#57534e]">
        The accommodation or page you&apos;re looking for may have moved or been archived.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/">
          <Button variant="outline">Go Home</Button>
        </Link>
        <Link href="/search">
          <Button>Search Ahmedabad Stays</Button>
        </Link>
      </div>
    </div>
  );
}
