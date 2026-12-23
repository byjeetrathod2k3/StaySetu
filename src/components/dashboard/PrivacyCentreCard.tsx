"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useConsent } from "@/components/providers/ConsentProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatDateShort } from "@/lib/utils";

interface RightsReq {
  id: string;
  requestType: string;
  subject: string;
  status: string;
  createdAt: string;
}

export function PrivacyCentreCard() {
  const { consent, openPreferences, withdrawConsent } = useConsent();
  const [requests, setRequests] = useState<RightsReq[]>([]);
  const [requestType, setRequestType] = useState<
    "access" | "correction" | "erasure" | "grievance" | "copyright_takedown"
  >("grievance");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function loadRequests() {
    try {
      const res = await fetch("/api/user/data-rights");
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/user/data-rights")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.requests) setRequests(data.requests);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    setStatusMsg(null);
    const res = await fetch("/api/user/data-rights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType, subject, details }),
    });
    const out = await res.json();
    if (!res.ok) {
      setErrMsg(out.error || "Failed to submit request");
      return;
    }
    setSubject("");
    setDetails("");
    setStatusMsg("Request logged in governance queue (status: pending).");
    await loadRequests();
  }

  return (
    <section className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E7E0D7] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#40243B]">
            <ShieldCheck className="h-4 w-4 text-[#AE432E]" />
            Privacy Centre &amp; DPDP Data Rights
          </h2>
          <p className="mt-1 text-xs text-[#6A5864]">
            Manage cookie consent, withdraw optional permissions, or submit a
            formal data rights / grievance request.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={openPreferences}>
            Cookie Preferences
          </Button>
          {consent && (
            <Button type="button" size="sm" variant="danger" onClick={withdrawConsent}>
              Withdraw Optional Consent
            </Button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Request Type
            </label>
            <Select
              value={requestType}
              onChange={(e) =>
                setRequestType(e.target.value as typeof requestType)
              }
              className="mt-1"
            >
              <option value="grievance">Privacy Grievance</option>
              <option value="access">Data Access Request</option>
              <option value="correction">Data Correction Request</option>
              <option value="erasure">Data Erasure Request</option>
              <option value="copyright_takedown">Copyright / Content Removal</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Subject (Required)
            </label>
            <Input
              required
              minLength={3}
              placeholder="e.g. Correct my phone or remove listing"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#40243B]">
            Details (Required)
          </label>
          <Textarea
            required
            minLength={10}
            rows={2}
            placeholder="Describe your data rights request or grievance clearly..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="mt-1"
          />
        </div>
        <Button type="submit" size="sm">
          Submit Data Rights Request
        </Button>
        {errMsg && <p className="text-xs text-[#AE432E]">{errMsg}</p>}
        {statusMsg && <p className="text-xs text-[#126859]">{statusMsg}</p>}
      </form>

      {requests.length > 0 && (
        <div className="border-t border-[#E7E0D7] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6A5864]">
            Your Submitted Requests
          </h3>
          <ul className="mt-2 space-y-2">
            {requests.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#162B2B]">
                    {r.subject}
                  </span>{" "}
                  <span className="text-[#6A5864]">
                    ({r.requestType} · {formatDateShort(r.createdAt)})
                  </span>
                </div>
                <Badge variant={r.status === "completed" ? "verified" : "warning"}>
                  {r.status}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
