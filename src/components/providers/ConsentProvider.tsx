"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, Settings2, ShieldCheck, X } from "lucide-react";
import {
  CONSENT_POLICY_VERSION,
  CONSENT_STORAGE_KEY,
  cleanupWithdrawnStorage,
  createConsentPreferences,
  parseConsentJson,
  type ConsentPreferences,
} from "@/lib/consent";

interface ConsentContextValue {
  consent: ConsentPreferences | null;
  hasInteracted: boolean;
  isBannerVisible: boolean;
  isPreferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  rejectOptional: () => void;
  savePreferences: (cats: {
    functional: boolean;
    analytics: boolean;
    advertising: boolean;
  }) => void;
  withdrawConsent: () => void;
}

const ConsentContext = createContext<ConsentContextValue>({
  consent: null,
  hasInteracted: false,
  isBannerVisible: false,
  isPreferencesOpen: false,
  openPreferences: () => {},
  closePreferences: () => {},
  acceptAll: () => {},
  rejectOptional: () => {},
  savePreferences: () => {},
  withdrawConsent: () => {},
});

export function useConsent() {
  return useContext(ConsentContext);
}

async function auditConsentChoice(
  prefs: ConsentPreferences,
  action: "accept_all" | "reject_optional" | "custom" | "withdraw"
) {
  try {
    await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consentToken: prefs.token,
        policyVersion: prefs.version,
        functional: prefs.categories.functional,
        analytics: prefs.categories.analytics,
        advertising: prefs.categories.advertising,
        action,
      }),
    });
  } catch {
    // Non-blocking audit
  }
}

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<ConsentPreferences | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  // Draft state inside preferences modal (no optional category preselected)
  const [draftFunctional, setDraftFunctional] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState(false);
  const [draftAdvertising, setDraftAdvertising] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
        const valid = parseConsentJson(raw);
        if (valid) {
          setConsent(valid);
          setDraftFunctional(valid.categories.functional);
          setDraftAnalytics(valid.categories.analytics);
          setDraftAdvertising(valid.categories.advertising);
        } else {
          // Expired or outdated policy version -> clear stale key
          if (raw) localStorage.removeItem(CONSENT_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    });
  }, []);

  const persistAndApply = useCallback(
    (
      next: ConsentPreferences,
      action: "accept_all" | "reject_optional" | "custom" | "withdraw"
    ) => {
      setConsent(next);
      setDraftFunctional(next.categories.functional);
      setDraftAnalytics(next.categories.analytics);
      setDraftAdvertising(next.categories.advertising);
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      cleanupWithdrawnStorage(next);
      setIsPreferencesOpen(false);
      void auditConsentChoice(next, action);
    },
    []
  );

  const acceptAll = useCallback(() => {
    const next = createConsentPreferences({
      functional: true,
      analytics: true,
      advertising: true,
      token: consent?.token,
    });
    persistAndApply(next, "accept_all");
  }, [consent?.token, persistAndApply]);

  const rejectOptional = useCallback(() => {
    const next = createConsentPreferences({
      functional: false,
      analytics: false,
      advertising: false,
      token: consent?.token,
    });
    persistAndApply(next, "reject_optional");
  }, [consent?.token, persistAndApply]);

  const savePreferences = useCallback(
    (cats: { functional: boolean; analytics: boolean; advertising: boolean }) => {
      const next = createConsentPreferences({
        ...cats,
        token: consent?.token,
      });
      persistAndApply(next, "custom");
    },
    [consent?.token, persistAndApply]
  );

  const withdrawConsent = useCallback(() => {
    const next = createConsentPreferences({
      functional: false,
      analytics: false,
      advertising: false,
      token: consent?.token,
    });
    persistAndApply(next, "withdraw");
  }, [consent?.token, persistAndApply]);

  const openPreferences = useCallback(() => {
    if (consent) {
      setDraftFunctional(consent.categories.functional);
      setDraftAnalytics(consent.categories.analytics);
      setDraftAdvertising(consent.categories.advertising);
    } else {
      setDraftFunctional(false);
      setDraftAnalytics(false);
      setDraftAdvertising(false);
    }
    setIsPreferencesOpen(true);
  }, [consent]);

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false);
  }, []);

  // Esc key closes preferences dialog
  useEffect(() => {
    if (!isPreferencesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPreferencesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPreferencesOpen]);

  // Consent-gated first-party PII-free page view analytics
  useEffect(() => {
    if (!consent?.categories.analytics) return;
    if (!pathname || pathname.startsWith("/admin")) return;
    const deviceType = window.innerWidth < 768 ? "mobile" : "desktop";
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "page_view",
        path: pathname.slice(0, 200),
        deviceType,
      }),
    }).catch(() => {});
  }, [pathname, consent?.categories.analytics]);

  const isBannerVisible = hydrated && consent === null && !isPreferencesOpen;

  return (
    <ConsentContext.Provider
      value={{
        consent,
        hasInteracted: consent !== null,
        isBannerVisible,
        isPreferencesOpen,
        openPreferences,
        closePreferences,
        acceptAll,
        rejectOptional,
        savePreferences,
        withdrawConsent,
      }}
    >
      {children}

      {/* Non-intrusive Cookie & Privacy Banner */}
      {isBannerVisible && (
        <aside
          role="region"
          aria-label="Cookie and privacy consent notice"
          className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-4xl rounded-2xl border border-[#E7E0D7] bg-white p-4 shadow-lg sm:bottom-5 sm:p-5"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#40243B]">
                <Cookie className="h-4 w-4 text-[#AE432E]" />
                <span>Your Privacy &amp; Cookie Choices</span>
              </div>
              <p className="text-xs leading-relaxed text-[#6A5864] sm:text-sm">
                StaySetu uses strictly necessary cookies/storage for login security
                and consent memory. Optional functional, analytics, and ad storage
                stay off until you choose.{" "}
                <Link
                  href="/cookie-policy"
                  className="font-medium text-[#40243B] underline hover:text-[#AE432E]"
                >
                  Cookie Policy
                </Link>{" "}
                ·{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-[#40243B] underline hover:text-[#AE432E]"
                >
                  Privacy Policy
                </Link>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openPreferences}
                className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 text-xs font-semibold text-[#162B2B] hover:border-[#40243B]/40 cursor-pointer"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Customize
              </button>
              <button
                type="button"
                onClick={rejectOptional}
                className="inline-flex h-10 sm:h-9 items-center rounded-lg border border-[#40243B] bg-white px-3.5 text-xs font-semibold text-[#40243B] hover:bg-[#FFFAF1] cursor-pointer"
              >
                Reject Optional
              </button>
              <button
                type="button"
                onClick={acceptAll}
                className="inline-flex h-10 sm:h-9 items-center rounded-lg bg-[#40243B] px-3.5 text-xs font-semibold text-white hover:bg-[#40243B]/90 cursor-pointer"
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Cookie Preferences Centre Modal */}
      {isPreferencesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-prefs-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-[#E7E0D7] bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E0D7] pb-4">
              <div>
                <h2
                  id="cookie-prefs-title"
                  className="flex items-center gap-2 text-lg font-bold text-[#40243B]"
                >
                  <ShieldCheck className="h-5 w-5 text-[#AE432E]" />
                  Cookie &amp; Storage Preferences
                </h2>
                <p className="mt-1 text-xs text-[#6A5864]">
                  Policy version {CONSENT_POLICY_VERSION} · Changes apply
                  immediately. You can withdraw optional consent anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={closePreferences}
                aria-label="Close cookie preferences"
                className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#FFFAF1] hover:text-[#162B2B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Strictly Necessary */}
              <div className="rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#162B2B]">
                      Strictly Necessary
                    </p>
                    <p className="mt-0.5 text-xs text-[#6A5864]">
                      Authentication session cookie (<code>staysetu_session</code>
                      ), consent preference memory, and owner listing draft
                      autosave. Always active.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#DCE78A] px-2.5 py-0.5 text-[11px] font-semibold text-[#40243B]">
                    Always Active
                  </span>
                </div>
              </div>

              {/* Functional */}
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white p-3.5 hover:bg-[#FFFAF1]/60">
                <div>
                  <p className="text-sm font-semibold text-[#162B2B]">
                    Functional &amp; Preferences
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A5864]">
                    Saves your preferred language (English/Gujarati/Hindi) and
                    side-by-side property comparison list across visits.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftFunctional}
                  onChange={(e) => setDraftFunctional(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#40243B]"
                />
              </label>

              {/* Analytics */}
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white p-3.5 hover:bg-[#FFFAF1]/60">
                <div>
                  <p className="text-sm font-semibold text-[#162B2B]">
                    Analytics &amp; Performance
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A5864]">
                    PII-free search &amp; locality demand metrics to improve
                    Ahmedabad coverage. Disabled until opted in.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftAnalytics}
                  onChange={(e) => setDraftAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#40243B]"
                />
              </label>

              {/* Advertising */}
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white p-3.5 hover:bg-[#FFFAF1]/60">
                <div>
                  <p className="text-sm font-semibold text-[#162B2B]">
                    Marketing &amp; Advertising
                  </p>
                  <p className="mt-0.5 text-xs text-[#6A5864]">
                    Currently inactive globally while StaySetu is ad-free.
                    Controls future non-intrusive ad slots if activated.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftAdvertising}
                  onChange={(e) => setDraftAdvertising(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#40243B]"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E0D7] pt-4">
              {consent ? (
                <button
                  type="button"
                  onClick={withdrawConsent}
                  className="text-xs font-semibold text-[#AE432E] underline hover:opacity-80 cursor-pointer"
                >
                  Withdraw All Optional Consent
                </button>
              ) : (
                <Link
                  href="/cookie-policy"
                  onClick={closePreferences}
                  className="text-xs font-medium text-[#6A5864] underline hover:text-[#40243B]"
                >
                  View Full Cookie Inventory
                </Link>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={rejectOptional}
                  className="h-9 rounded-lg border border-[#40243B] bg-white px-3 text-xs font-semibold text-[#40243B] hover:bg-[#FFFAF1] cursor-pointer"
                >
                  Reject Optional
                </button>
                <button
                  type="button"
                  onClick={() =>
                    savePreferences({
                      functional: draftFunctional,
                      analytics: draftAnalytics,
                      advertising: draftAdvertising,
                    })
                  }
                  className="h-9 rounded-lg border border-[#E7E0D7] bg-[#DCE78A] px-3.5 text-xs font-semibold text-[#40243B] hover:opacity-90 cursor-pointer"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="h-9 rounded-lg bg-[#40243B] px-3.5 text-xs font-semibold text-white hover:bg-[#40243B]/90 cursor-pointer"
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ConsentContext.Provider>
  );
}
