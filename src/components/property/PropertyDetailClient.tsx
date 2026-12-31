"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Flag,
  GitCompare,
  Heart,
  MessageSquare,
  Phone,
  Share2,
  X,
} from "lucide-react";
import { useCompare } from "@/components/providers/CompareProvider";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface PropertyDetailClientProps {
  propertyId: string;
  propertySlug?: string;
  propertyTitle: string;
  publicContactPhone: string | null;
  publicWhatsappNumber: string | null;
  contactConsent: boolean;
}

export function PropertyContactBox({
  propertyId,
  propertySlug,
  propertyTitle,
  publicContactPhone,
  publicWhatsappNumber,
  contactConsent,
}: PropertyDetailClientProps) {
  const { compareIds, toggleCompare, favoriteIds, toggleFavorite } = useCompare();
  const isCompared = compareIds.includes(propertyId);
  const isSaved = favoriteIds.includes(propertyId);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [message, setMessage] = useState(
    `Hi, I'm interested in ${propertyTitle}. Is a bed currently available for a visit?`
  );
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Incorrect rent or availability");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSent, setReportSent] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleInquiry(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/properties/${propertyId}/inquire`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: name,
          senderEmail: email,
          senderPhone: phone || undefined,
          moveInDate: moveInDate || undefined,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send inquiry");
      } else {
        setSent(true);
      }
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "property",
        targetId: propertyId,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportSent(true);
      setTimeout(() => {
        setReportOpen(false);
        setReportSent(false);
        setReportDetails("");
      }, 1800);
    }
  }

  function handleShare() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="space-y-4">
      {/* Quick Actions Row */}
      <div className="grid grid-cols-3 gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 px-2 sm:h-8 sm:px-3"
          onClick={() => toggleFavorite(propertyId)}
        >
          <Heart className={`h-4 w-4 shrink-0 ${isSaved ? "fill-[#c2410c] text-[#c2410c]" : ""}`} />
          <span>{isSaved ? "Saved" : "Save"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 px-2 sm:h-8 sm:px-3"
          onClick={() => toggleCompare(propertyId)}
        >
          <GitCompare className={`h-4 w-4 shrink-0 ${isCompared ? "text-[#c2410c]" : ""}`} />
          <span>{isCompared ? "Added" : "Compare"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 px-2 sm:h-8 sm:px-3"
          onClick={handleShare}
        >
          <Share2 className="h-4 w-4 shrink-0" />
          <span>{copied ? "Copied" : "Share"}</span>
        </Button>
      </div>

      {/* Organic Sharing & Poster */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            `Check out "${propertyTitle}" on StaySetu (Zero Brokerage): ${typeof window !== "undefined" ? window.location.href : ""}`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="py-1 font-medium text-[#126859] hover:underline"
        >
          Share on WhatsApp →
        </a>
        {propertySlug && (
          <a
            href={`/property/${propertySlug}/poster`}
            className="py-1 font-medium text-[#40243B] hover:underline"
          >
            Printable Poster →
          </a>
        )}
      </div>

      {/* Direct Authorized Contact (ONLY if owner opted in) */}
      {contactConsent && (publicContactPhone || publicWhatsappNumber) && (
        <div className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] p-4 space-y-2.5">
          <div className="text-xs font-semibold text-[#0f766e]">
            Owner Authorized Direct Contact
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {publicContactPhone && (
              <a
                href={`tel:${publicContactPhone}`}
                className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-3 text-xs font-semibold text-white hover:bg-[#115e59]"
              >
                <Phone className="h-4 w-4" />
                Call {publicContactPhone}
              </a>
            )}
            {publicWhatsappNumber && (
              <a
                href={`https://wa.me/${publicWhatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Hi, I saw "${propertyTitle}" on StaySetu and would like to know about availability.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#0f766e] bg-white px-3 text-xs font-semibold text-[#0f766e] hover:bg-[#f0fdfa]"
              >
                <MessageSquare className="h-4 w-4" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      {/* Inquiry / Visit Request Form */}
      <div className="rounded-xl border border-[#e7e5e4] bg-white p-5">
        <h3 className="text-base font-bold text-[#1c1917]">
          Request a Visit or Message Owner
        </h3>
        <p className="mt-1 text-xs text-[#57534e]">
          100% direct inquiry — zero brokerage or middlemen.
        </p>

        {sent ? (
          <div className="mt-4 rounded-lg border border-[#99f6e4] bg-[#f0fdfa] p-4 text-sm text-[#0f766e]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Inquiry sent to the property owner!
            </div>
            <p className="mt-1 text-xs">
              Never pay a booking deposit before visiting the property in person.
            </p>
          </div>
        ) : (
          <form onSubmit={handleInquiry} className="mt-4 space-y-3">
            <Input
              required
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              required
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                placeholder="Phone (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-w-0"
              />
              <Input
                type="date"
                aria-label="Expected move-in date"
                min={new Date().toISOString().slice(0, 10)}
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="min-w-0"
              />
            </div>
            <Textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {error && <p className="text-xs text-[#b91c1c]">{error}</p>}
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Sending..." : "Send Inquiry / Request Visit"}
            </Button>
          </form>
        )}
      </div>

      {/* Report Incorrect Info */}
      <button
        type="button"
        onClick={() => setReportOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#78716c] hover:text-[#b91c1c] cursor-pointer"
      >
        <Flag className="h-3.5 w-3.5" />
        Report incorrect details or suspicious listing
      </button>

      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#e7e5e4] pb-3">
              <h4 className="font-bold text-[#1c1917]">Report Listing</h4>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setReportOpen(false)}
                className="text-[#78716c]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {reportSent ? (
              <p className="py-6 text-center text-sm font-medium text-[#0f766e]">
                Thank you. Our moderation team will review this report.
              </p>
            ) : (
              <form onSubmit={handleReport} className="mt-4 space-y-3">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#d6d3d1] px-3 text-sm"
                >
                  <option>Incorrect rent or availability</option>
                  <option>Broker posing as direct owner</option>
                  <option>Misleading photos or address</option>
                  <option>Suspicious / advance payment scam</option>
                </select>
                <Textarea
                  required
                  placeholder="Describe what needs correction (min 10 characters)..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                />
                <Button type="submit" variant="danger" className="w-full">
                  Submit Report
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
