"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  ImageIcon,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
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
  tokenId: string;
  claimUrl: string;
  whatsappUrl: string | null;
  whatsappWebUrl: string | null;
  message: string;
  maskedPhone: string;
  expiresAt: string;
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
  const [copiedType, setCopiedType] = useState<"link" | "message" | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  async function handleGenerate(prop: OutreachProperty, autoOpenWeb = true) {
    setError(null);
    setGeneratingId(prop.id);
    // Open synchronously before await so browsers don't block the WhatsApp Web tab
    const waWin = autoOpenWeb
      ? window.open("about:blank", "staysetu_whatsapp_web")
      : null;
    try {
      const res = await fetch("/api/admin/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: prop.id, markSent: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (waWin && !waWin.closed) waWin.close();
        setError(data.error || "Failed to generate WhatsApp link");
        return;
      }
      if (waWin && !waWin.closed && data.whatsappWebUrl) {
        waWin.location.href = data.whatsappWebUrl;
      }
      setGenerated({
        propertyId: prop.id,
        pgTitle: prop.title,
        tokenId: data.tokenId,
        claimUrl: data.claimUrl,
        whatsappUrl: data.whatsappUrl,
        whatsappWebUrl: data.whatsappWebUrl ?? null,
        message: data.message,
        maskedPhone: data.maskedPhone,
        expiresAt: data.expiresAt,
      });
      await loadTokens();
    } catch {
      if (waWin && !waWin.closed) waWin.close();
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

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A5864]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by PG name, locality, or phone..."
              className="bg-white pl-9"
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
            className="w-56 bg-white"
          >
            <option value="missing_photos">Missing Photos (With Phone)</option>
            <option value="all_with_phone">All PGs With Phone</option>
            <option value="not_sent">Not Sent Yet</option>
            <option value="sent">Invite Sent</option>
            <option value="claimed">Claimed by Owner</option>
          </Select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {generated && (
        <div className="rounded-xl border-2 border-[#40243B]/30 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                Ready to Send — {generated.pgTitle} ({generated.maskedPhone})
              </p>
              <p className="text-[11px] text-[#6A5864]">
                Link expires in 7 days. Owner will confirm their mobile number
                and land directly on the PG photo uploader.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {generated.whatsappWebUrl && (
                <a
                  href={generated.whatsappWebUrl}
                  target="staysetu_whatsapp_web"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-semibold text-white hover:bg-[#22bf5b]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Open WhatsApp Web</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {generated.whatsappUrl && (
                <a
                  href={generated.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-white px-3 text-xs font-semibold text-[#40243B] hover:bg-[#FAF4E8]"
                >
                  <span>App (wa.me)</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyText(generated.message, "message")}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                {copiedType === "message" ? "Copied Message!" : "Copy Message"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyText(generated.claimUrl, "link")}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                {copiedType === "link" ? "Copied Link!" : "Copy Link"}
              </Button>
            </div>
          </div>

          <Textarea
            readOnly
            rows={5}
            value={generated.message}
            className="mt-3 bg-[#FAF4E8] font-mono text-xs"
          />
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E7E0D7] bg-white">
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
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF4E8]/50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#40243B]">
                          {p.title}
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
