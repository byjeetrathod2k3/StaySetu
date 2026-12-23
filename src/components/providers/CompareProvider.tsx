"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useConsent } from "@/components/providers/ConsentProvider";

interface CompareContextValue {
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  favoriteIds: string[];
  toggleFavorite: (id: string) => Promise<boolean>;
}

const CompareContext = createContext<CompareContextValue>({
  compareIds: [],
  toggleCompare: () => {},
  clearCompare: () => {},
  favoriteIds: [],
  toggleFavorite: async () => false,
});

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { consent } = useConsent();
  const functionalAllowed = Boolean(consent?.categories.functional);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        localStorage.removeItem("pgmitra_compare");
        if (functionalAllowed) {
          const stored = localStorage.getItem("staysetu_compare");
          if (stored) setCompareIds(JSON.parse(stored));
        }
      } catch {
        // ignore storage errors
      }
    });

    fetch("/api/user/favorites")
      .then((r) => (r.ok ? r.json() : { favorites: [] }))
      .then((data) => {
        if (Array.isArray(data.favorites)) setFavoriteIds(data.favorites);
      })
      .catch(() => {});
  }, [functionalAllowed]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      const exists = prev.includes(id);
      const next = exists
        ? prev.filter((x) => x !== id)
        : prev.length >= 4
          ? [...prev.slice(1), id]
          : [...prev, id];
      try {
        if (functionalAllowed) {
          localStorage.setItem("staysetu_compare", JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    try {
      localStorage.removeItem("staysetu_compare");
      localStorage.removeItem("pgmitra_compare");
    } catch {
      // ignore
    }
  };

  const toggleFavorite = async (id: string): Promise<boolean> => {
    const res = await fetch("/api/user/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId: id }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return false;
    }
    if (!res.ok) return false;
    const data = await res.json();
    setFavoriteIds((prev) =>
      data.saved ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)
    );
    return Boolean(data.saved);
  };

  return (
    <CompareContext.Provider
      value={{ compareIds, toggleCompare, clearCompare, favoriteIds, toggleFavorite }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
