"use client";

import React, { useEffect, useState } from "react";
import {
  COOKIE_AND_STORAGE_INVENTORY,
  RETENTION_SCHEDULE,
  VENDOR_REGISTER,
} from "@/lib/consent";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateShort } from "@/lib/utils";

interface GovernanceData {
  consentSummary: {
    totalRecords: number;
    acceptAll: number;
    rejectOptional: number;
    custom: number;
    withdraw: number;
    analyticsEnabled: number;
    functionalEnabled: number;
  };
  dataRightsRequests: {
    id: string;
    requesterEmail: string;
    requestType: string;
    subject: string;
    details: string;
    status: string;
    resolutionNotes: string | null;
    createdAt: string;
  }[];
  expiredSessionsCount: number;
}

export function AdminGovernancePanel() {
  const [data, setData] = useState<GovernanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  async function loadGovernance() {
    const res = await fetch("/api/admin/governance");
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/governance")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateRightsStatus(
    id: string,
    status: "in_review" | "completed" | "rejected"
  ) {
    const res = await fetch("/api/admin/governance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMessage(`Request updated to ${status}.`);
      await loadGovernance();
    }
  }

  async function cleanupExpiredSessions() {
    const res = await fetch("/api/admin/governance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cleanup_expired_sessions" }),
    });
    if (res.ok) {
      const out = await res.json();
      setMessage(`Cleaned up ${out.deletedCount ?? 0} expired sessions.`);
      await loadGovernance();
    }
  }

  if (loading && !data) {
    return (
      <div className="rounded-xl border border-[#E7E0D7] bg-white p-6 text-sm text-[#6A5864]">
        Loading live governance telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-[#126859]/30 bg-[#DCE78A]/30 px-4 py-2.5 text-xs font-semibold text-[#40243B]">
          {message}
        </div>
      )}

      {/* Consent Telemetry */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-5">
        <h2 className="text-base font-bold text-[#40243B]">
          Consent Management Telemetry (Live DB)
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3">
            <div className="text-xs text-[#6A5864]">Recorded Choices</div>
            <div className="mt-1 text-xl font-bold text-[#40243B]">
              {data?.consentSummary.totalRecords ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3">
            <div className="text-xs text-[#6A5864]">Accept All</div>
            <div className="mt-1 text-xl font-bold text-[#40243B]">
              {data?.consentSummary.acceptAll ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3">
            <div className="text-xs text-[#6A5864]">Reject Optional</div>
            <div className="mt-1 text-xl font-bold text-[#40243B]">
              {data?.consentSummary.rejectOptional ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3">
            <div className="text-xs text-[#6A5864]">Withdrawn</div>
            <div className="mt-1 text-xl font-bold text-[#AE432E]">
              {data?.consentSummary.withdraw ?? 0}
            </div>
          </div>
        </div>
      </section>

      {/* Data Rights & Grievance Queue */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-5">
        <h2 className="text-base font-bold text-[#40243B]">
          Data Rights, DPDP &amp; Takedown Queue
        </h2>
        {!data || data.dataRightsRequests.length === 0 ? (
          <p className="mt-2 text-xs text-[#6A5864]">
            No data rights or copyright takedown requests in queue.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {data.dataRightsRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-[#E7E0D7] p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{req.requestType}</Badge>
                    <Badge
                      variant={
                        req.status === "completed"
                          ? "verified"
                          : req.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {req.status}
                    </Badge>
                    <span className="text-xs font-semibold text-[#162B2B]">
                      {req.subject}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6A5864]">
                    {req.requesterEmail} · {formatDateShort(req.createdAt)} —{" "}
                    {req.details}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateRightsStatus(req.id, "in_review")}
                  >
                    Review
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => updateRightsStatus(req.id, "completed")}
                  >
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => updateRightsStatus(req.id, "rejected")}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Retention & Cleanup */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#40243B]">
              Data Retention &amp; Cleanup
            </h2>
            <p className="text-xs text-[#6A5864]">
              Expired sessions awaiting cleanup:{" "}
              <strong>{data?.expiredSessionsCount ?? 0}</strong>
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={cleanupExpiredSessions}>
            Purge Expired Sessions
          </Button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {RETENTION_SCHEDULE.map((r) => (
            <div
              key={r.category}
              className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-3 text-xs"
            >
              <div className="font-semibold text-[#40243B]">{r.category}</div>
              <div className="mt-0.5 text-[#6A5864]">
                {r.retention} · {r.deletionMethod}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cookie & Vendor Registers */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-5">
          <h2 className="text-base font-bold text-[#40243B]">
            Cookie &amp; Storage Registry ({COOKIE_AND_STORAGE_INVENTORY.length})
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {COOKIE_AND_STORAGE_INVENTORY.map((c) => (
              <li
                key={c.name}
                className="rounded-lg border border-[#E7E0D7] p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#162B2B]">
                    {c.name}
                  </span>
                  <Badge variant="outline">{c.category}</Badge>
                </div>
                <p className="mt-1 text-[#6A5864]">{c.purpose}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#E7E0D7] bg-white p-5">
          <h2 className="text-base font-bold text-[#40243B]">
            Third-Party Vendor Register ({VENDOR_REGISTER.length})
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {VENDOR_REGISTER.map((v) => (
              <li
                key={v.provider}
                className="rounded-lg border border-[#E7E0D7] p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#162B2B]">
                    {v.provider}
                  </span>
                  <Badge variant="outline">{v.region}</Badge>
                </div>
                <p className="mt-1 text-[#6A5864]">
                  {v.purpose} — {v.status}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
