"use client";

import React from "react";
import { useConsent } from "@/components/providers/ConsentProvider";

export function CookieSettingsButton({
  className,
  label = "Cookie Settings",
}: {
  className?: string;
  label?: string;
}) {
  const { openPreferences } = useConsent();
  return (
    <button
      type="button"
      onClick={openPreferences}
      className={
        className ||
        "text-left hover:text-[#DCE78A] underline underline-offset-2 cursor-pointer"
      }
    >
      {label}
    </button>
  );
}
