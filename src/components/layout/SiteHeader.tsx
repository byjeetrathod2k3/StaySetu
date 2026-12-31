"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calculator,
  GitCompare,
  Globe,
  Heart,
  MapPin,
  Menu,
  PlusCircle,
  Users,
  X,
} from "lucide-react";
import { useCompare } from "@/components/providers/CompareProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LOCALE_LABELS, type SupportedLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  user: {
    id: string;
    name: string;
    role: "seeker" | "owner" | "admin";
  } | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const { compareIds, favoriteIds } = useCompare();
  const { locale, setLocale, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/search", label: t.exploreStays, icon: Building2 },
    { href: "/map", label: t.mapSearch, icon: MapPin },
    { href: "/roommates", label: t.roommates, icon: Users },
    { href: "/tools", label: t.tools, icon: Calculator },
    { href: "/guides", label: t.guides, icon: null },
  ];

  const dashboardHref = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E0D7] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Official StaySetu Brand Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap"
          aria-label="StaySetu Home"
        >
          <img
            src="/brand/icon-light.png"
            alt="StaySetu"
            className="h-8 w-8 object-contain"
          />
          <span className="text-base font-extrabold tracking-tight text-[#40243B]">
            StaySetu
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-0.5"
        >
          {navLinks.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-[#40243B] text-[#FFFAF1]"
                    : "text-[#6A5864] hover:bg-[#f7f1e7] hover:text-[#40243B]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Compact Language Switcher (EN / GU / HI) */}
          <div className="hidden xl:flex h-8 items-center gap-1 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-2">
            <Globe className="h-3.5 w-3.5 text-[#6A5864]" />
            <select
              aria-label="Select language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="bg-transparent text-xs font-semibold text-[#40243B] focus:outline-none cursor-pointer"
            >
              {Object.entries(LOCALE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/compare"
            title={t.compare}
            aria-label={`Compare properties (${compareIds.length})`}
            className="relative hidden sm:inline-flex h-8 items-center gap-1 rounded-lg border border-[#E7E0D7] px-2 text-xs font-medium text-[#6A5864] hover:bg-[#f7f1e7] hover:text-[#40243B] whitespace-nowrap"
          >
            <GitCompare className="h-4 w-4 shrink-0" />
            {compareIds.length > 0 && (
              <span className="rounded-full bg-[#AE432E] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {compareIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/saved"
            title={t.saved}
            aria-label={`Saved properties (${favoriteIds.length})`}
            className="relative hidden sm:inline-flex h-8 items-center gap-1 rounded-lg border border-[#E7E0D7] px-2 text-xs font-medium text-[#6A5864] hover:bg-[#f7f1e7] hover:text-[#40243B] whitespace-nowrap"
          >
            <Heart className="h-4 w-4 shrink-0" />
            {favoriteIds.length > 0 && (
              <span className="rounded-full bg-[#126859] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {favoriteIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/list-property"
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#DCE78A] border border-[#c5d46b] px-2.5 text-xs font-bold text-[#40243B] hover:bg-[#cfe06a] whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{t.listFree}</span>
          </Link>

          {user ? (
            <Link
              href={dashboardHref}
              className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-[#40243B] px-3 text-xs font-semibold text-[#FFFAF1] hover:bg-[#2F192B] whitespace-nowrap"
            >
              <span className="max-w-[84px] truncate">{user.name.split(" ")[0]}</span>
              <span className="hidden md:inline rounded bg-[#DCE78A] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#40243B]">
                {user.role}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 sm:h-8 items-center rounded-lg bg-[#40243B] px-3.5 text-xs font-semibold text-[#FFFAF1] hover:bg-[#2F192B] whitespace-nowrap"
            >
              {t.signIn}
            </Link>
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E7E0D7] text-[#40243B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E0D7] bg-white px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-2">
            <span className="text-xs font-semibold text-[#6A5864]">Language</span>
            <select
              aria-label="Mobile language selector"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="bg-transparent text-xs font-bold text-[#40243B]"
            >
              {Object.entries(LOCALE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#162B2B] hover:bg-[#f7f1e7]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/compare"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#162B2B] hover:bg-[#f7f1e7]"
            >
              {t.compare} ({compareIds.length})
            </Link>
            <Link
              href="/saved"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#162B2B] hover:bg-[#f7f1e7]"
            >
              {t.saved} ({favoriteIds.length})
            </Link>
            <Link
              href="/list-property"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#40243B] px-3 py-2 text-center text-sm font-semibold text-[#FFFAF1]"
            >
              {t.listFree}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
