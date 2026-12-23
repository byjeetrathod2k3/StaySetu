import React from "react";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-[#E7E0D7]" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-72 animate-pulse rounded-xl border border-[#E7E0D7] bg-white"
          />
        ))}
      </div>
    </div>
  );
}
