"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImageIcon,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";

interface OutreachProperty {
  id: string;
  title: string;
  slug: string;
  localityName: string;
  contactPhone: string | null;
  images: string[];
  status: string;
}

interface OutreachTokenRecord {
  id: string;
  propertyId: string;
  phoneNormalized: string;
  status: string;
  sentAt: string | null;
  claimedAt: string | null;
  expiresAt: string;
  createdAt: string;
}

interface GeneratedOutreach {
  propertyId: string;
  pgTitle: string;
  localityName: string;
  tokenId: string;
  claimUrl: string;
  whatsappUrl: string | null;
  whatsappWebUrl: string | null;
  whatsappAppUrl: string | null;
  message: string;
  maskedPhone: string;
  expiresAt: string;
  generatedAtLabel: string;
}

function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function OwnerOutreachPanel({
  properties,
}: {
  properties: OutreachProperty[];
}) {
  const [tokens, setTokens] = useState<OutreachTokenRecord[]>([]);
  const [loadingTokens, setLoadingTokens] = useState(true);
  const [filterMode, setFilterMode] = useState<
    "missing_photos" | "all_with_phone" | "not_sent" | "sent" | "claimed"
  >("missing_photos");
  const [search, setSearch] = useState("");
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedOutreach | null>(null);
  const [lastSentPropertyId, setLastSentPropertyId] = useState<string | null>(
    null
  );
  const [copiedType, setCopiedType] = useState<"link" | "message" | null>(null);
  const [autoOpenWhatsApp, setAutoOpenWhatsApp] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const waTabRef = useRef<Window | null>(null);

  const loadTokens = async () => {
    setLoadingTokens(true);
    try {
      const res = await fetch("/api/admin/outreach");
      if (res.ok) {
        const data = await res.json();
        setTokens(data.items || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingTokens(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/outreach")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.items) {
          setTokens(data.items);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (active) setLoadingTokens(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const latestTokenByProp = useMemo(() => {
    const map = new Map<string, OutreachTokenRecord>();
    for (const t of tokens) {
      if (!map.has(t.propertyId)) {
        map.set(t.propertyId, t);
      }
    }
    return map;
  }, [tokens]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties
      .filter((p) => Boolean(p.contactPhone && p.contactPhone.trim()))
      .filter((p) => {
        const tok = latestTokenByProp.get(p.id);
        const tokStatus = tok?.status || "not_sent";
        if (filterMode === "missing_photos") return p.images.length === 0;
        if (filterMode === "not_sent") return !tok || tokStatus === "revoked";
        if (filterMode === "sent")
          return tokStatus === "sent" || tokStatus === "pending";
        if (filterMode === "claimed") return tokStatus === "claimed";
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.localityName.toLowerCase().includes(q) ||
          (p.contactPhone || "").toLowerCase().includes(q)
        );
      });
  }, [properties, latestTokenByProp, filterMode, search]);

  async function handleGenerate(prop: OutreachProperty) {
    setError(null);
    setGeneratingId(prop.id);

    const mobile = isMobileDevice();
    // On desktop, pre-open synchronously before await; on mobile we trigger whatsapp:// directly without leaving an empty tab
    let waWin: Window | null = null;
    let openedFresh = false;
    if (autoOpenWhatsApp && !mobile) {
      if (waTabRef.current && !waTabRef.current.closed) {
        waWin = waTabRef.current;
      } else {
        waWin = window.open("about:blank", "staysetu_whatsapp_web");
        if (waWin) {
          waTabRef.current = waWin;
          openedFresh = true;
        }
      }
    }
    try {
      const res = await fetch("/api/admin/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: prop.id, markSent: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (openedFresh && waWin && !waWin.closed) waWin.close();
        setError(data.error || "Failed to generate WhatsApp link");
        return;
      }
      if (autoOpenWhatsApp) {
        if (mobile && (data.whatsappAppUrl || data.whatsappUrl)) {
          window.location.assign(data.whatsappAppUrl || data.whatsappUrl);
        } else if (waWin && !waWin.closed && data.whatsappWebUrl) {
          waWin.location.href = data.whatsappWebUrl;
          waWin.focus();
        }
      } else if (data.message) {
        // When auto-open is off, copy message automatically for instant paste into existing WhatsApp
        copyText(data.message, "message");
      }
      setGenerated({
        propertyId: prop.id,
        pgTitle: prop.title,
        localityName: prop.localityName,
        tokenId: data.tokenId,
        claimUrl: data.claimUrl,
        whatsappUrl: data.whatsappUrl,
        whatsappWebUrl: data.whatsappWebUrl ?? null,
        whatsappAppUrl: data.whatsappAppUrl ?? null,
        message: data.message,
        maskedPhone: data.maskedPhone,
        expiresAt: data.expiresAt,
        generatedAtLabel: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setLastSentPropertyId(prop.id);
      await loadTokens();
    } catch {
      if (openedFresh && waWin && !waWin.closed) waWin.close();
      setError("Network error while generating outreach link.");
    } finally {
      setGeneratingId(null);
    }
  }

  async function copyText(text: string, type: "link" | "message") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#40243B]">
              PG Owner WhatsApp Outreach
            </h2>
            <p className="text-xs text-[#6A5864]">
              Generate a unique claim &amp; photo-upload link for PGs with a
              registered phone number and send via WhatsApp.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadTokens}
            disabled={loadingTokens}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh Status
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A5864]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by PG name, locality, or phone..."
              className="w-full bg-white pl-9"
            />
          </div>
          <Select
            value={filterMode}
            onChange={(e) =>
              setFilterMode(
                e.target.value as
                  | "missing_photos"
                  | "all_with_phone"
                  | "not_sent"
                  | "sent"
                  | "claimed"
              )
            }
            className="w-full bg-white sm:w-56"
          >
            <option value="missing_photos">Missing Photos (With Phone)</option>
            <option value="all_with_phone">All PGs With Phone</option>
            <option value="not_sent">Not Sent Yet</option>
            <option value="sent">Invite Sent</option>
            <option value="claimed">Claimed by Owner</option>
          </Select>
          <label className="inline-flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[#E7E0D7] bg-white px-3 py-2 text-xs font-medium text-[#40243B] sm:w-auto">
            <input
              type="checkbox"
              checked={autoOpenWhatsApp}
              onChange={(e) => setAutoOpenWhatsApp(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#40243B]"
            />
            <span>Auto-open WhatsApp</span>
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {generated && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setGenerated(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="outreach-modal-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-[#FFFAF1] p-4 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Ready to Send ({generated.generatedAtLabel})
                  </Badge>
                  <span className="font-mono text-[11px] text-[#6A5864]">
                    #{generated.tokenId.slice(-6)}
                  </span>
                </div>
                <h3
                  id="outreach-modal-title"
                  className="mt-2 text-lg font-bold text-[#40243B]"
                >
                  {generated.pgTitle}
                </h3>
                <p className="text-xs text-[#6A5864]">
                  {generated.localityName} •{" "}
                  <span className="font-mono font-semibold text-[#40243B]">
                    {generated.maskedPhone}
                  </span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close outreach modal"
                onClick={() => setGenerated(null)}
                className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#E7E0D7]/50 hover:text-[#40243B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#E7E0D7] bg-white p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A5864]">
                  WhatsApp Message Preview
                </span>
                <a
                  href={generated.claimUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#40243B] underline"
                >
                  Preview Claim Page
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <Textarea
                readOnly
                rows={6}
                value={generated.message}
                className="bg-[#FAF4E8] font-mono text-xs"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                {(generated.whatsappAppUrl || generated.whatsappUrl) && (
                  <a
                    href={generated.whatsappAppUrl || generated.whatsappUrl || "#"}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#22bf5b] md:hidden"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Open WhatsApp App</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {generated.whatsappWebUrl && (
                  <a
                    href={generated.whatsappWebUrl}
                    target="staysetu_whatsapp_web"
                    rel="noopener noreferrer"
                    className="hidden h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#22bf5b] md:inline-flex"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Open WhatsApp Web</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-10 sm:h-9"
                  onClick={() => copyText(generated.message, "message")}
                >
                  {copiedType === "message" ? (
                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {copiedType === "message" ? "Copied!" : "Copy Message"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-10 sm:h-9"
                  onClick={() => copyText(generated.claimUrl, "link")}
                >
                  {copiedType === "link" ? (
                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {copiedType === "link" ? "Copied Link!" : "Copy Link"}
                </Button>
                {generated.whatsappUrl && (
                  <a
                    href={generated.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden h-9 items-center gap-1 rounded-lg border border-[#E7E0D7] bg-white px-2.5 text-xs font-medium text-[#6A5864] hover:bg-[#FAF4E8] hover:text-[#40243B] md:inline-flex"
                  >
                    <span>App</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="w-full sm:w-auto"
                onClick={() => setGenerated(null)}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden">
        {rows.length === 0 ? (
          <div className="rounded-xl border border-[#E7E0D7] bg-white px-4 py-8 text-center text-xs text-[#6A5864]">
            No PGs match this filter.
          </div>
        ) : (
          rows.slice(0, 100).map((p) => {
            const tok = latestTokenByProp.get(p.id);
            const tokStatus = tok?.status || "not_sent";
            const isLastSent = lastSentPropertyId === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-4 ${
                  isLastSent
                    ? "border-[#40243B]/40 bg-[#FAF4E8]"
                    : "border-[#E7E0D7] bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#40243B]">
                      <span>{p.title}</span>
                      {isLastSent && (
                        <span className="rounded bg-[#40243B] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Just Sent
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6A5864]">{p.localityName}</p>
                  </div>
                  {tokStatus === "claimed" ? (
                    <Badge className="bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Claimed
                    </Badge>
                  ) : tokStatus === "sent" || tokStatus === "pending" ? (
                    <Badge className="bg-amber-100 text-amber-800">Sent</Badge>
                  ) : (
                    <Badge variant="outline">Not Sent</Badge>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs text-[#6A5864]">
                  <span className="inline-flex items-center gap-1 font-mono text-[#40243B]">
                    <Phone className="h-3 w-3 text-[#6A5864]" />
                    {p.contactPhone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon className="h-3.5 w-3.5" />
                    {p.images.length} photos
                  </span>
                </div>

                <Button
                  disabled={generatingId === p.id}
                  onClick={() => handleGenerate(p)}
                  className="mt-3 h-10 w-full bg-[#40243B] text-xs font-semibold text-white hover:bg-[#40243B]/90"
                >
                  <MessageCircle className="mr-1.5 h-4 w-4" />
                  {generatingId === p.id
                    ? "Generating..."
                    : tokStatus === "sent"
                    ? "Resend via WhatsApp"
                    : "Send via WhatsApp"}
                </Button>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden overflow-hidden rounded-xl border border-[#E7E0D7] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E7E0D7] bg-[#FFFAF1] text-[11px] font-semibold uppercase tracking-wider text-[#6A5864]">
              <tr>
                <th className="px-4 py-3">PG Name &amp; Locality</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Photos</th>
                <th className="px-4 py-3">Outreach Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E0D7]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[#6A5864]"
                  >
                    No PGs match this filter.
                  </td>
                </tr>
              ) : (
                rows.slice(0, 100).map((p) => {
                  const tok = latestTokenByProp.get(p.id);
                  const tokStatus = tok?.status || "not_sent";
                  const isLastSent = lastSentPropertyId === p.id;
                  return (
                    <tr
                      key={p.id}
                      className={
                        isLastSent
                          ? "bg-[#FAF4E8] ring-1 ring-inset ring-[#40243B]/20"
                          : "hover:bg-[#FAF4E8]/50"
                      }
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-[#40243B]">
                          <span>{p.title}</span>
                          {isLastSent && (
                            <span className="rounded bg-[#40243B] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              Just Sent
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6A5864]">
                          {p.localityName}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#40243B]">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-[#6A5864]" />
                          {p.contactPhone}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-[#6A5864]">
                          <ImageIcon className="h-3.5 w-3.5" />
                          {p.images.length}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {tokStatus === "claimed" ? (
                          <Badge className="bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Claimed
                          </Badge>
                        ) : tokStatus === "sent" || tokStatus === "pending" ? (
                          <Badge className="bg-amber-100 text-amber-800">
                            Sent
                          </Badge>
                        ) : (
                          <Badge variant="outline">Not Sent</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          disabled={generatingId === p.id}
                          onClick={() => handleGenerate(p)}
                          className="bg-[#40243B] text-white hover:bg-[#40243B]/90"
                        >
                          <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                          {generatingId === p.id
                            ? "Generating..."
                            : tokStatus === "sent"
                            ? "Resend WhatsApp"
                            : "Send WhatsApp"}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
