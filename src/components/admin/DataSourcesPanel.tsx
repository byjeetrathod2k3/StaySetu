"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Globe,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

interface DataSourceRecord {
  id: string;
  name: string;
  sourceType: string;
  websiteUrl: string | null;
  acquisitionMethod: string;
  sourceOwner: string | null;
  license: string;
  authorizationStatus: string;
  commercialUseAllowed: boolean;
  redistributionAllowed: boolean;
  imageReuseAllowed: boolean;
  permissionExpiresAt: string | null;
  createdAt: string;
}

interface ConnectorStatus {
  id: string;
  name: string;
  category: string;
  enabled: boolean;
  configured: boolean;
  requiredEnvVars: string[];
  complianceNotes: string;
}

export function DataSourcesPanel() {
  const [sources, setSources] = useState<DataSourceRecord[]>([]);
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [sourceType, setSourceType] = useState("licensed_dataset");
  const acquisitionMethod = "excel_csv";
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [sourceOwner, setSourceOwner] = useState("");
  const [license, setLicense] = useState("Written Owner / Partner Agreement");
  const [authorizationStatus, setAuthorizationStatus] = useState("pending_review");
  const [commercialUseAllowed, setCommercialUseAllowed] = useState(false);
  const [imageReuseAllowed, setImageReuseAllowed] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data-sources");
      const data = await res.json();
      if (res.ok) {
        setSources(data.sources || []);
        setConnectors(data.connectors || []);
      } else {
        setError(data.error || "Failed to load data sources.");
      }
    } catch {
      setError("Network error while loading data sources.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/data-sources")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok) {
          setSources(data.sources || []);
          setConnectors(data.connectors || []);
        } else {
          setError(data.error || "Failed to load data sources.");
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading data sources.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/admin/data-sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        sourceType,
        acquisitionMethod,
        websiteUrl: websiteUrl || undefined,
        sourceOwner: sourceOwner || undefined,
        license,
        authorizationStatus,
        commercialUseAllowed,
        imageReuseAllowed,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add data source.");
      return;
    }
    setMsg(`Added data source "${name}" (${authorizationStatus}).`);
    setShowAdd(false);
    setName("");
    setWebsiteUrl("");
    setSourceOwner("");
    await loadAll();
  }

  async function updateStatus(id: string, authorizationStatusNext: string) {
    setError(null);
    setMsg(null);
    const res = await fetch("/api/admin/data-sources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, authorizationStatus: authorizationStatusNext }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed to update authorization status.");
      return;
    }
    setMsg(`Updated source status → ${authorizationStatusNext}`);
    await loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4">
        <div>
          <h2 className="text-lg font-bold text-[#40243B]">
            Data Sources, Licensing &amp; Connectors
          </h2>
          <p className="text-xs text-[#6A5864]">
            Manage source permissions, image reuse rights, and authorized API connectors. Unapproved sources are automatically quarantined.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadAll} disabled={loading}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Data Source
          </Button>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:grid-cols-2"
        >
          <div>
            <label className="block text-xs font-semibold">Source Name *</label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ahmedabad Hostel Association Feed"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Source Type</label>
            <Select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="mt-1"
            >
              <option value="licensed_dataset">Licensed Dataset</option>
              <option value="partner_api">Authorized Partner API</option>
              <option value="excel_import">Excel / CSV Import</option>
              <option value="owner_submission">Owner Submission</option>
              <option value="public_directory">Approved Public Directory</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold">Website URL</label>
            <Input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://partner.example.com"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Source Owner / Provider</label>
            <Input
              value={sourceOwner}
              onChange={(e) => setSourceOwner(e.target.value)}
              placeholder="Organization or Owner Name"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">License / Permission *</label>
            <Input
              required
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Initial Status</label>
            <Select
              value={authorizationStatus}
              onChange={(e) => setAuthorizationStatus(e.target.value)}
              className="mt-1"
            >
              <option value="pending_review">Pending Review (Quarantined)</option>
              <option value="approved">Approved</option>
              <option value="restricted">Restricted</option>
            </Select>
          </div>
          <div className="flex flex-wrap gap-4 sm:col-span-2 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={commercialUseAllowed}
                onChange={(e) => setCommercialUseAllowed(e.target.checked)}
                className="h-4 w-4 accent-[#40243B]"
              />
              Commercial Use Allowed
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={imageReuseAllowed}
                onChange={(e) => setImageReuseAllowed(e.target.checked)}
                className="h-4 w-4 accent-[#40243B]"
              />
              Image Reuse Authorized
            </label>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Data Source</Button>
          </div>
        </form>
      )}

      {/* Registered Data Sources */}
      <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#40243B]">
          <Database className="h-4 w-4 text-[#AE432E]" />
          Registered Data Sources ({sources.length})
        </h3>
        <div className="mt-3 space-y-2.5">
          {sources.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1]/60 p-3 sm:flex-row sm:items-center"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#40243B]">{s.name}</span>
                  <Badge
                    variant={
                      s.authorizationStatus === "approved" ? "verified" : "warning"
                    }
                  >
                    {s.authorizationStatus}
                  </Badge>
                  <Badge variant="outline">{s.sourceType}</Badge>
                </div>
                <p className="text-[#6A5864]">
                  License: <strong>{s.license}</strong> · Images:{" "}
                  <strong>{s.imageReuseAllowed ? "Authorized" : "Held for review"}</strong>
                  {s.websiteUrl ? ` · ${s.websiteUrl}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {s.authorizationStatus !== "approved" && (
                  <Button
                    size="sm"
                    variant="verified"
                    onClick={() => updateStatus(s.id, "approved")}
                  >
                    <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                    Approve
                  </Button>
                )}
                {s.authorizationStatus !== "revoked" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateStatus(s.id, "revoked")}
                  >
                    <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                    Revoke
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modular Connectors */}
      <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#40243B]">
          <Globe className="h-4 w-4 text-[#126859]" />
          Authorized Acquisition Connectors
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {connectors.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-[#E7E0D7] bg-[#FFFAF1]/50 p-3.5 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#40243B]">{c.name}</span>
                <Badge variant={c.enabled ? "verified" : "outline"}>
                  {c.enabled ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Active
                    </span>
                  ) : (
                    "Disabled"
                  )}
                </Badge>
              </div>
              <p className="text-[#6A5864]">{c.complianceNotes}</p>
              {c.requiredEnvVars.length > 0 && (
                <p className="font-mono text-[10px] text-[#AE432E]">
                  Required env: {c.requiredEnvVars.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
