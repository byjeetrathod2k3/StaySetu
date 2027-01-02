"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, ExternalLink, ImageIcon, Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { PropertyPhotoManager } from "@/components/owner/PropertyPhotoManager";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { formatINR } from "@/lib/utils";

interface OwnerProperty {
  id: string;
  slug: string;
  title: string;
  description?: string;
  propertyType: string;
  genderPolicy?: string;
  cityId?: string;
  localityId?: string;
  addressLine?: string;
  pinCode?: string;
  minRent: number;
  maxRent?: number;
  securityDeposit?: number;
  electricityCharges?: string;
  foodIncluded?: boolean;
  foodType?: string;
  furnishedStatus?: string;
  curfewTime?: string;
  availableBeds: number;
  totalBeds: number;
  contactConsent?: boolean;
  contactPhone?: string;
  whatsappNumber?: string;
  contactEmail?: string;
  status: string;
  verificationStatus: string;
  viewsCount: number;
  images?: string[];
}

interface OwnerInquiry {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string | null;
  message: string;
  status: string;
  ownerReply: string | null;
}

export function OwnerPortalClient({
  userName,
  initialClaimedPropertyId = null,
  initialTab,
  initialProperties,
  initialInquiries,
  cities = [],
  localities,
  amenities,
}: {
  userName: string;
  initialClaimedPropertyId?: string | null;
  initialTab?: "properties" | "create" | "inquiries";
  initialProperties: OwnerProperty[];
  initialInquiries: OwnerInquiry[];
  cities?: { id: string; name: string; state: string }[];
  localities: { id: string; name: string; cityId?: string; pinCodes?: string[] }[];
  amenities: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [props, setProps] = useState(initialProperties);
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [activeTab, setActiveTab] = useState<"properties" | "create" | "inquiries">(
    initialTab || (initialProperties.length === 0 ? "create" : "properties")
  );
  const [step, setStep] = useState(1);
  const [statusMsg, setStatusMsg] = useState<string | null>(
    initialClaimedPropertyId
      ? "Mobile number verified! Your PG is now linked to your account — upload clear photos below."
      : null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inqFilter, setInqFilter] = useState("all");

  // Multi-step form state with localStorage autosave
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("pg");
  const [genderPolicy, setGenderPolicy] = useState("boys");
  const [cityId, setCityId] = useState(cities[0]?.id || "");
  const filteredLocalities = cityId
    ? localities.filter((l) => !l.cityId || l.cityId === cityId)
    : localities;
  const [localityId, setLocalityId] = useState(
    filteredLocalities[0]?.id || localities[0]?.id || ""
  );
  const selectedLocality = localities.find((l) => l.id === localityId);
  const [addressLine, setAddressLine] = useState("");
  const [pinCode, setPinCode] = useState(
    filteredLocalities[0]?.pinCodes?.[0] || localities[0]?.pinCodes?.[0] || "380009"
  );
  const wizardTopRef = useRef<HTMLElement | null>(null);
  const step2FirstInputRef = useRef<HTMLInputElement | null>(null);
  const step3FirstInputRef = useRef<HTMLInputElement | null>(null);

  function goToStep(nextStep: 1 | 2 | 3) {
    setStep(nextStep);
    requestAnimationFrame(() => {
      wizardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        if (nextStep === 2) step2FirstInputRef.current?.focus();
        if (nextStep === 3) step3FirstInputRef.current?.focus();
      }, 120);
    });
  }
  const [description, setDescription] = useState("");
  const [minRent, setMinRent] = useState(7500);
  const [maxRent, setMaxRent] = useState(12000);
  const [securityDeposit, setSecurityDeposit] = useState(7500);
  const [totalBeds, setTotalBeds] = useState(10);
  const [availableBeds, setAvailableBeds] = useState(3);
  const [furnishedStatus, setFurnishedStatus] = useState("fully_furnished");
  const [electricityCharges, setElectricityCharges] = useState("Extra as per meter");
  const [curfewTime, setCurfewTime] = useState("No curfew");
  const [roomName, setRoomName] = useState("Standard Sharing");
  const [sharingCapacity, setSharingCapacity] = useState(2);
  const [isAc, setIsAc] = useState(false);
  const [attachedBathroom, setAttachedBathroom] = useState(false);
  const [foodIncluded, setFoodIncluded] = useState(true);
  const [foodType, setFoodType] = useState("veg_only");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [photoModalProp, setPhotoModalProp] = useState<{
    id: string;
    title: string;
    images: string[];
  } | null>(() => {
    if (!initialClaimedPropertyId) return null;
    const match = initialProperties.find((p) => p.id === initialClaimedPropertyId);
    if (!match) return null;
    return {
      id: match.id,
      title: match.title,
      images: match.images || [],
    };
  });
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [editingProp, setEditingProp] = useState<OwnerProperty | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [contactConsent, setContactConsent] = useState(true);
  const [contactPhone, setContactPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem("staysetu_owner_draft");
        if (saved) {
          const d = JSON.parse(saved);
          if (d.title) setTitle(d.title);
          if (d.addressLine) setAddressLine(d.addressLine);
          if (d.description) setDescription(d.description);
        }
      } catch {
        // ignore
      }
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "staysetu_owner_draft",
        JSON.stringify({ title, addressLine, description })
      );
    } catch {
      // ignore
    }
  }, [title, addressLine, description]);

  async function refreshProps() {
    const listRes = await fetch("/api/owner/properties");
    if (listRes.ok) {
      const listData = await listRes.json();
      setProps(listData.items || []);
    }
  }

  async function submitProperty(submitForReview: boolean) {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/owner/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          propertyType,
          genderPolicy,
          localityId,
          addressLine,
          pinCode,
          minRent: Number(minRent),
          maxRent: Math.max(Number(minRent), Number(maxRent)),
          securityDeposit: Number(securityDeposit),
          electricityCharges,
          furnishedStatus,
          curfewTime,
          roomName,
          sharingCapacity: Number(sharingCapacity),
          isAc,
          attachedBathroom,
          totalBeds: Number(totalBeds),
          availableBeds: Number(availableBeds),
          foodIncluded,
          foodType,
          amenityIds: selectedAmenities,
          images,
          contactConsent,
          contactPhone: contactPhone.trim() || undefined,
          whatsappNumber: whatsappNumber.trim() || contactPhone.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
          submitForReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to create listing");
        return;
      }
      localStorage.removeItem("staysetu_owner_draft");
      setStatusMsg(
        submitForReview
          ? "Listing submitted for moderation review!"
          : "Saved as draft!"
      );
      setActiveTab("properties");
      setStep(1);
      await refreshProps();
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating property. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveExistingPhotos() {
    if (!photoModalProp) return;
    setSavingPhotos(true);
    try {
      const res = await fetch("/api/owner/properties", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: photoModalProp.id,
          images: photoModalProp.images,
        }),
      });
      if (res.ok) {
        setStatusMsg("Property photos and order updated.");
        setPhotoModalProp(null);
        await refreshProps();
        router.refresh();
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.error || "Failed to save photos. Please try again.");
      }
    } finally {
      setSavingPhotos(false);
    }
  }

  async function updateBedsOrStatus(
    id: string,
    payload: { availableBeds?: number; status?: string; duplicateAsDraft?: boolean }
  ) {
    const res = await fetch("/api/owner/properties", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      setStatusMsg(
        payload.duplicateAsDraft
          ? "Duplicated property as a new draft."
          : "Property updated."
      );
      await refreshProps();
    } else {
      const errData = await res.json().catch(() => ({}));
      setErrorMsg(errData.error || "Failed to update property.");
    }
  }

  async function saveEditedProperty(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProp) return;
    setErrorMsg(null);
    setSavingEdit(true);
    try {
      const res = await fetch("/api/owner/properties", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingProp.id,
          title: editingProp.title,
          description: editingProp.description,
          propertyType: editingProp.propertyType,
          genderPolicy: editingProp.genderPolicy,
          localityId: editingProp.localityId,
          addressLine: editingProp.addressLine,
          pinCode: editingProp.pinCode,
          minRent: Number(editingProp.minRent),
          maxRent: Math.max(
            Number(editingProp.minRent),
            Number(editingProp.maxRent ?? editingProp.minRent)
          ),
          securityDeposit: Number(editingProp.securityDeposit ?? 0),
          electricityCharges: editingProp.electricityCharges,
          foodIncluded: editingProp.foodIncluded,
          foodType: editingProp.foodType,
          furnishedStatus: editingProp.furnishedStatus,
          curfewTime: editingProp.curfewTime,
          totalBeds: Number(editingProp.totalBeds),
          availableBeds: Number(editingProp.availableBeds),
          contactConsent: editingProp.contactConsent,
          contactPhone: editingProp.contactPhone?.trim() || null,
          whatsappNumber: editingProp.whatsappNumber?.trim() || null,
          contactEmail: editingProp.contactEmail?.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update property details.");
        return;
      }
      setStatusMsg(`Updated "${editingProp.title}" successfully.`);
      setEditingProp(null);
      await refreshProps();
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving property changes.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteProperty(prop: OwnerProperty) {
    if (
      !confirm(
        `Permanently delete "${prop.title}"? This removes the listing and all its rooms.`
      )
    ) {
      return;
    }
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/owner/properties?id=${encodeURIComponent(prop.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to delete property.");
        return;
      }
      setProps((prev) => prev.filter((p) => p.id !== prop.id));
      setStatusMsg(`Deleted "${prop.title}".`);
      router.refresh();
    } catch {
      setErrorMsg("Network error while deleting property.");
    }
  }

  async function updateInquiry(id: string, status: string, ownerReply?: string) {
    const res = await fetch("/api/owner/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, ownerReply }),
    });
    if (res.ok) {
      setInquiries((prev) =>
        prev.map((inq) =>
          inq.id === id
            ? { ...inq, status, ownerReply: ownerReply ?? inq.ownerReply }
            : inq
        )
      );
    } else {
      const errData = await res.json().catch(() => ({}));
      setErrorMsg(errData.error || "Failed to update inquiry.");
    }
  }

  const propColumns: ColumnDef<OwnerProperty>[] = [
    {
      key: "title",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.title,
      csvValue: (r) => r.title,
      render: (r) => (
        <div>
          <Link
            href={`/property/${r.slug}`}
            className="font-semibold text-[#40243B] hover:text-[#AE432E]"
          >
            {r.title}
          </Link>
          <div className="text-[11px] text-[#6A5864] uppercase">
            {r.propertyType.replace("_", " ")} ·{" "}
            {Array.isArray(r.images) ? r.images.length : 0} photo(s)
          </div>
        </div>
      ),
    },
    {
      key: "minRent",
      header: "Rent",
      sortable: true,
      sortValue: (r) => r.minRent,
      csvValue: (r) => String(r.minRent),
      render: (r) => <span className="font-mono font-semibold">{formatINR(r.minRent)}</span>,
    },
    {
      key: "beds",
      header: "Open Beds",
      sortable: true,
      sortValue: (r) => r.availableBeds,
      csvValue: (r) => `${r.availableBeds}/${r.totalBeds}`,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-[#126859]">
            {r.availableBeds}/{r.totalBeds}
          </span>
          <button
            type="button"
            onClick={() =>
              updateBedsOrStatus(r.id, { availableBeds: r.availableBeds + 1 })
            }
            className="rounded border border-[#E7E0D7] px-1.5 py-0.5 text-[10px] hover:bg-[#FFFAF1] cursor-pointer"
          >
            +1
          </button>
          <button
            type="button"
            onClick={() =>
              updateBedsOrStatus(r.id, {
                availableBeds: Math.max(0, r.availableBeds - 1),
              })
            }
            className="rounded border border-[#E7E0D7] px-1.5 py-0.5 text-[10px] hover:bg-[#FFFAF1] cursor-pointer"
          >
            -1
          </button>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      csvValue: (r) => r.status,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={r.status === "published" ? "verified" : "warning"}>
            {r.status}
          </Badge>
          <Badge variant="outline">{r.verificationStatus}</Badge>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={
              (Array.isArray(r.images) ? r.images.length : 0) === 0
                ? "primary"
                : "outline"
            }
            title="Upload & order photos"
            onClick={() =>
              setPhotoModalProp({
                id: r.id,
                title: r.title,
                images: Array.isArray(r.images) ? r.images : [],
              })
            }
          >
            <ImageIcon className="h-3 w-3" />
            {(Array.isArray(r.images) ? r.images.length : 0) === 0
              ? "Add Photos (0)"
              : `Photos (${r.images?.length ?? 0})`}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            title="Edit property details"
            onClick={() => setEditingProp({ ...r })}
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </Button>
          <Link
            href={`/property/${r.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E7E0D7] px-2.5 text-xs font-medium text-[#40243B] hover:bg-[#FFFAF1]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>View</span>
          </Link>
          <Button
            type="button"
            size="sm"
            variant="outline"
            title="Duplicate as draft"
            onClick={() => updateBedsOrStatus(r.id, { duplicateAsDraft: true })}
          >
            <Copy className="h-3 w-3" />
            <span>Duplicate</span>
          </Button>
          {r.status !== "archived" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => updateBedsOrStatus(r.id, { status: "archived" })}
            >
              Archive
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            title="Delete property"
            onClick={() => deleteProperty(r)}
            className="border-red-200 text-[#AE432E] hover:bg-red-50"
          >
            <Trash2 className="h-3 w-3" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  const publishedCount = props.filter((p) => p.status === "published").length;
  const pendingCount = props.filter((p) => p.status === "pending_review").length;
  const totalOpenBeds = props.reduce((acc, p) => acc + p.availableBeds, 0);
  const filteredInquiries = inquiries.filter((i) =>
    inqFilter === "all" ? true : i.status === inqFilter
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7E0D7] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#40243B]">
            Owner Portal — {userName}
          </h1>
          <p className="text-sm text-[#6A5864]">
            Manage StaySetu properties, bed availability, verification, and inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={activeTab === "properties" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("properties")}
          >
            Properties ({props.length})
          </Button>
          <Button
            variant={activeTab === "inquiries" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("inquiries")}
          >
            Inquiries ({inquiries.length})
          </Button>
          <Button
            variant={activeTab === "create" ? "accent" : "primary"}
            size="sm"
            onClick={() => setActiveTab("create")}
          >
            <PlusCircle className="h-4 w-4" />
            Add Property
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
          <div className="text-xs text-[#6A5864]">Published Listings</div>
          <div className="mt-1 text-2xl font-bold text-[#126859]">{publishedCount}</div>
        </div>
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
          <div className="text-xs text-[#6A5864]">Pending Moderation</div>
          <div className="mt-1 text-2xl font-bold text-[#AE432E]">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
          <div className="text-xs text-[#6A5864]">Total Open Beds</div>
          <div className="mt-1 text-2xl font-bold text-[#40243B]">{totalOpenBeds}</div>
        </div>
        <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
          <div className="text-xs text-[#6A5864]">Total Inquiries</div>
          <div className="mt-1 text-2xl font-bold text-[#40243B]">{inquiries.length}</div>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-[#b6ded6] bg-[#eef7f5] p-3 text-xs font-semibold text-[#126859]">
          {statusMsg}
        </div>
      )}
      {activeTab === "properties" &&
        props.some((p) => !p.images || p.images.length === 0) && (() => {
          const firstMissing = props.find(
            (p) => !p.images || p.images.length === 0
          )!;
          return (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-amber-950">
                <p className="font-bold">
                  Photos needed for &ldquo;{firstMissing.title}&rdquo;
                </p>
                <p className="mt-0.5 text-amber-900">
                  Listings with clear photos (Exterior, Room, Bathroom &amp; Common Area) get 3x more student inquiries.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                className="w-full shrink-0 sm:w-auto"
                onClick={() =>
                  setPhotoModalProp({
                    id: firstMissing.id,
                    title: firstMissing.title,
                    images: [],
                  })
                }
              >
                <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                Upload Photos Now
              </Button>
            </div>
          );
        })()}
      {errorMsg && activeTab !== "create" && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {activeTab === "properties" && (
        <DataTable
          data={props}
          columns={propColumns}
          searchPlaceholder="Search your properties..."
          searchKeys={(r) => `${r.title} ${r.propertyType} ${r.status}`}
          statusFilter={{
            label: "Status",
            getValue: (r) => r.status,
            options: [
              { value: "published", label: "Published" },
              { value: "pending_review", label: "Pending Review" },
              { value: "draft", label: "Draft" },
              { value: "archived", label: "Archived" },
            ],
          }}
          exportFilename="staysetu-owner-properties.csv"
          emptyText="No properties yet. Click Add Property to list for free."
        />
      )}

      {activeTab === "create" && (
        <section
          ref={wizardTopRef}
          className="rounded-xl border border-[#E7E0D7] bg-white p-4 sm:p-6 scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E0D7] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#40243B] sm:text-lg">
                Submit Property Listing (Step {step} of 3)
              </h2>
              <p className="text-[11px] text-[#6A5864]">
                Fast 3-step listing · Draft autosaved locally
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              {[
                { num: 1 as const, label: "1. Location" },
                { num: 2 as const, label: "2. Rent & Photos" },
                { num: 3 as const, label: "3. Contact" },
              ].map((s) => (
                <span
                  key={s.num}
                  className={`rounded-full px-2.5 py-1 ${
                    step === s.num
                      ? "bg-[#40243B] text-white"
                      : step > s.num
                      ? "bg-[#DCE78A] text-[#40243B]"
                      : "bg-[#FFFAF1] text-[#6A5864] border border-[#E7E0D7]"
                  }`}
                >
                  {s.label}
                </span>
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Property Name</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Navrang Residency Boys PG"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Type</label>
                <Select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="mt-1"
                >
                  <option value="pg">PG</option>
                  <option value="hostel">Hostel</option>
                  <option value="coliving">Co-Living</option>
                  <option value="private_room">Private Room</option>
                  <option value="shared_apartment">Shared Apartment</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold">Gender Policy</label>
                <Select
                  value={genderPolicy}
                  onChange={(e) => setGenderPolicy(e.target.value)}
                  className="mt-1"
                >
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="unisex">Unisex</option>
                </Select>
              </div>
              {cities.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold">City</label>
                  <Select
                    value={cityId}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setCityId(nextCity);
                      const nextLoc = localities.find(
                        (l) => !l.cityId || l.cityId === nextCity
                      );
                      if (nextLoc) {
                        setLocalityId(nextLoc.id);
                        if (nextLoc.pinCodes?.[0]) {
                          setPinCode(nextLoc.pinCodes[0]);
                        }
                      }
                    }}
                    className="mt-1"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}, {c.state}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold">Locality (Auto-fills PIN)</label>
                <Select
                  value={localityId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setLocalityId(nextId);
                    const locObj = localities.find((l) => l.id === nextId);
                    if (locObj?.pinCodes?.[0]) {
                      setPinCode(locObj.pinCodes[0]);
                    }
                  }}
                  className="mt-1"
                >
                  {filteredLocalities.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold">PIN Code</label>
                <Input
                  value={pinCode}
                  maxLength={6}
                  inputMode="numeric"
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="380009"
                  className="mt-1 font-mono"
                />
                {selectedLocality?.pinCodes && selectedLocality.pinCodes.length > 1 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {selectedLocality.pinCodes.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPinCode(p)}
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                          pinCode === p
                            ? "border-[#40243B] bg-[#40243B] text-white"
                            : "border-[#E7E0D7] bg-[#FFFAF1] text-[#6A5864]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Street Address</label>
                <Input
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Near Commerce Six Road, Navrangpura, Ahmedabad"
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Description (min 20 chars)</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe rooms, nearby landmarks, food, and study environment..."
                  className="mt-1"
                />
              </div>
              {errorMsg && (
                <p className="sm:col-span-2 text-xs font-medium text-[#AE432E]">
                  {errorMsg}
                </p>
              )}
              <div className="sm:col-span-2 flex justify-end">
                <Button
                  type="button"
                  className="w-full sm:w-auto"
                  onClick={() => {
                    if (title.trim().length < 5) {
                      setErrorMsg("Property name must be at least 5 characters.");
                      return;
                    }
                    if (!/^\d{6}$/.test(pinCode.trim())) {
                      setErrorMsg("Please enter a valid 6-digit PIN code.");
                      return;
                    }
                    if (addressLine.trim().length < 5) {
                      setErrorMsg("Street address must be at least 5 characters.");
                      return;
                    }
                    if (description.trim().length < 20) {
                      setErrorMsg("Description must be at least 20 characters.");
                      return;
                    }
                    setErrorMsg(null);
                    goToStep(2);
                  }}
                >
                  Next: Pricing &amp; Amenities →
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#6A5864]">
                  Quick Rent:
                </span>
                {[5000, 6500, 8000, 10000, 12000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setMinRent(amt);
                      setMaxRent(Math.max(amt, maxRent));
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      minRent === amt
                        ? "border-[#40243B] bg-[#40243B] text-white"
                        : "border-[#E7E0D7] bg-[#FFFAF1] text-[#40243B]"
                    }`}
                  >
                    ₹{amt.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div>
                  <label className="block text-xs font-semibold">Min Rent (₹)</label>
                  <Input
                    ref={step2FirstInputRef}
                    type="number"
                    value={minRent}
                    onChange={(e) => setMinRent(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Max Rent (₹)</label>
                  <Input
                    type="number"
                    value={maxRent}
                    onChange={(e) => setMaxRent(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold">Deposit (₹)</label>
                  <Input
                    type="number"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                    className="mt-1"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[
                      { label: "₹0", value: 0 },
                      { label: "1x Rent", value: minRent },
                      { label: "2x Rent", value: minRent * 2 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setSecurityDeposit(preset.value)}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                          securityDeposit === preset.value
                            ? "border-[#40243B] bg-[#DCE78A] text-[#40243B]"
                            : "border-[#E7E0D7] bg-[#FFFAF1] text-[#6A5864]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Total Beds</label>
                  <Input
                    type="number"
                    value={totalBeds}
                    onChange={(e) => setTotalBeds(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Available Beds</label>
                  <Input
                    type="number"
                    value={availableBeds}
                    onChange={(e) => setAvailableBeds(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold">Furnishing</label>
                  <Select
                    value={furnishedStatus}
                    onChange={(e) => setFurnishedStatus(e.target.value)}
                    className="mt-1"
                  >
                    <option value="fully_furnished">Fully Furnished</option>
                    <option value="semi_furnished">Semi Furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Electricity Charges</label>
                  <Input
                    value={electricityCharges}
                    onChange={(e) => setElectricityCharges(e.target.value)}
                    placeholder="Extra as per meter"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Gate / Curfew Time</label>
                  <Input
                    value={curfewTime}
                    onChange={(e) => setCurfewTime(e.target.value)}
                    placeholder="No curfew"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 items-end">
                <div>
                  <label className="block text-xs font-semibold">Room Label</label>
                  <Input
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Standard Sharing"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Sharing (Beds/Room)</label>
                  <Select
                    value={String(sharingCapacity)}
                    onChange={(e) => setSharingCapacity(Number(e.target.value))}
                    className="mt-1"
                  >
                    <option value="1">1 Sharing (Single)</option>
                    <option value="2">2 Sharing (Double)</option>
                    <option value="3">3 Sharing (Triple)</option>
                    <option value="4">4 Sharing</option>
                    <option value="5">5 Sharing</option>
                    <option value="6">6 Sharing</option>
                  </Select>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={isAc}
                    onChange={(e) => setIsAc(e.target.checked)}
                    className="h-4 w-4 accent-[#40243B]"
                  />
                  AC Room
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={attachedBathroom}
                    onChange={(e) => setAttachedBathroom(e.target.checked)}
                    className="h-4 w-4 accent-[#40243B]"
                  />
                  Attached Bathroom
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={foodIncluded}
                    onChange={(e) => setFoodIncluded(e.target.checked)}
                    className="h-4 w-4 accent-[#40243B]"
                  />
                  Meals / Food Included
                </label>
                <Select
                  value={foodType}
                  onChange={(e) => setFoodType(e.target.value)}
                  className="w-full sm:w-44"
                >
                  <option value="veg_only">Pure Veg Only</option>
                  <option value="veg_nonveg">Veg &amp; Non-Veg</option>
                  <option value="none">No Food</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((am) => {
                    const active = selectedAmenities.includes(am.id);
                    return (
                      <button
                        key={am.id}
                        type="button"
                        onClick={() =>
                          setSelectedAmenities((prev) =>
                            active ? prev.filter((x) => x !== am.id) : [...prev, am.id]
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          active
                            ? "border-[#40243B] bg-[#DCE78A] text-[#40243B]"
                            : "border-[#E7E0D7] bg-white text-[#6A5864]"
                        }`}
                      >
                        {am.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <PropertyPhotoManager images={images} onChange={setImages} />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => goToStep(1)}
                >
                  ← Back
                </Button>
                <Button
                  type="button"
                  className="w-full sm:w-auto"
                  onClick={() => goToStep(3)}
                >
                  Next: Contact &amp; Preview →
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-[#FFFAF1] border border-[#E7E0D7] p-4 space-y-1 text-sm">
                <div className="font-bold text-[#40243B]">{title || "Untitled Property"}</div>
                <div className="text-xs text-[#6A5864]">
                  {propertyType.toUpperCase()} · {genderPolicy} · {formatINR(minRent)}–{formatINR(Math.max(minRent, maxRent))}/mo ·{" "}
                  {availableBeds}/{totalBeds} beds open
                </div>
                <div className="text-xs text-[#6A5864]">
                  {addressLine}
                  {cities.find((c) => c.id === cityId)
                    ? `, ${cities.find((c) => c.id === cityId)?.name}`
                    : ""}{" "}
                  ({pinCode})
                </div>
              </div>

              <div className="rounded-lg border border-[#E7E0D7] p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  Owner Contact Details
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold">
                      Contact Phone *
                    </label>
                    <Input
                      ref={step3FirstInputRef}
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98250 XXXXX"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      WhatsApp Number
                    </label>
                    <Input
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="Same as phone if blank"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Contact Email (Optional)
                    </label>
                    <Input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="owner@example.com"
                      className="mt-1"
                    />
                  </div>
                </div>
                <label className="flex items-start gap-2 text-xs font-medium text-[#162B2B] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={contactConsent}
                    onChange={(e) => setContactConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#126859]"
                  />
                  <span>
                    I authorize StaySetu to display my phone &amp; WhatsApp number on
                    the public listing for direct Call/WhatsApp inquiries. (If
                    unchecked, your number stays private for admin verification only.)
                  </span>
                </label>
              </div>

              {errorMsg && <p className="text-xs font-medium text-[#AE432E]">{errorMsg}</p>}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => goToStep(2)}
                >
                  ← Back
                </Button>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                    onClick={() => submitProperty(false)}
                  >
                    {submitting ? "Saving..." : "Save as Draft"}
                  </Button>
                  <Button
                    type="button"
                    disabled={submitting}
                    className="w-full sm:w-auto"
                    onClick={() => submitProperty(true)}
                  >
                    {submitting ? "Submitting..." : "Submit for Moderation Review"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === "inquiries" && (
        <section className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-[#40243B]">
              Inquiries &amp; Visit Requests
            </h2>
            <Select
              value={inqFilter}
              onChange={(e) => setInqFilter(e.target.value)}
              className="w-full sm:w-44 h-9 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="replied">Replied</option>
              <option value="visit_scheduled">Visit Scheduled</option>
              <option value="closed">Closed</option>
            </Select>
          </div>
          {filteredInquiries.length === 0 ? (
            <p className="text-sm text-[#6A5864]">No inquiries matching filter.</p>
          ) : (
            <div className="space-y-3">
              {filteredInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-xl border border-[#E7E0D7] bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm text-[#40243B]">
                      {inq.senderName} ({inq.senderEmail})
                    </div>
                    <Badge variant={inq.status === "replied" ? "verified" : "accent"}>
                      {inq.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-[#6A5864]">{inq.message}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {!inq.ownerReply && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateInquiry(
                            inq.id,
                            "replied",
                            "Bed is available. Please let us know when you'd like to visit."
                          )
                        }
                      >
                        Send Availability Reply
                      </Button>
                    )}
                    {inq.status !== "visit_scheduled" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="verified"
                        onClick={() => updateInquiry(inq.id, "visit_scheduled")}
                      >
                        Mark Visit Scheduled
                      </Button>
                    )}
                    {inq.status !== "closed" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => updateInquiry(inq.id, "closed")}
                      >
                        Archive
                      </Button>
                    )}
                  </div>
                  {inq.ownerReply && (
                    <div className="flex items-center gap-1.5 text-xs text-[#126859]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Replied: {inq.ownerReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Edit Property Details Modal */}
      {editingProp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-prop-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onSubmit={saveEditedProperty}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-white p-5 shadow-xl sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E0D7] pb-3">
              <div>
                <h2
                  id="edit-prop-modal-title"
                  className="text-lg font-bold text-[#40243B]"
                >
                  Edit Property Details
                </h2>
                <p className="text-xs text-[#6A5864]">{editingProp.title}</p>
              </div>
              <button
                type="button"
                aria-label="Close edit modal"
                onClick={() => setEditingProp(null)}
                className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#FFFAF1] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Property Name</label>
                <Input
                  required
                  minLength={5}
                  value={editingProp.title}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, title: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Type</label>
                <Select
                  value={editingProp.propertyType}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, propertyType: e.target.value })
                  }
                  className="mt-1"
                >
                  <option value="pg">PG</option>
                  <option value="hostel">Hostel</option>
                  <option value="coliving">Co-Living</option>
                  <option value="private_room">Private Room</option>
                  <option value="shared_apartment">Shared Apartment</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold">Gender Policy</label>
                <Select
                  value={editingProp.genderPolicy || "boys"}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, genderPolicy: e.target.value })
                  }
                  className="mt-1"
                >
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="unisex">Unisex</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold">Locality (Auto-fills PIN)</label>
                <Select
                  value={editingProp.localityId || localities[0]?.id || ""}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const locObj = localities.find((l) => l.id === nextId);
                    setEditingProp({
                      ...editingProp,
                      localityId: nextId,
                      ...(locObj?.pinCodes?.[0]
                        ? { pinCode: locObj.pinCodes[0] }
                        : {}),
                    });
                  }}
                  className="mt-1"
                >
                  {localities.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold">PIN Code</label>
                <Input
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={editingProp.pinCode || ""}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, pinCode: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Street Address</label>
                <Input
                  required
                  minLength={5}
                  value={editingProp.addressLine || ""}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, addressLine: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold">Description</label>
                <Textarea
                  required
                  minLength={20}
                  rows={3}
                  value={editingProp.description || ""}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, description: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Min Rent (₹)</label>
                <Input
                  type="number"
                  min={1000}
                  value={editingProp.minRent}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      minRent: Number(e.target.value),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Max Rent (₹)</label>
                <Input
                  type="number"
                  min={1000}
                  value={editingProp.maxRent ?? editingProp.minRent}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      maxRent: Number(e.target.value),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Deposit (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={editingProp.securityDeposit ?? 0}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      securityDeposit: Number(e.target.value),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Furnishing</label>
                <Select
                  value={editingProp.furnishedStatus || "fully_furnished"}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      furnishedStatus: e.target.value,
                    })
                  }
                  className="mt-1"
                >
                  <option value="fully_furnished">Fully Furnished</option>
                  <option value="semi_furnished">Semi Furnished</option>
                  <option value="unfurnished">Unfurnished</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold">Total Beds</label>
                <Input
                  type="number"
                  min={1}
                  value={editingProp.totalBeds}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      totalBeds: Number(e.target.value),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Available Beds</label>
                <Input
                  type="number"
                  min={0}
                  value={editingProp.availableBeds}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      availableBeds: Number(e.target.value),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Contact Phone</label>
                <Input
                  type="tel"
                  value={editingProp.contactPhone || ""}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      contactPhone: e.target.value,
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">WhatsApp Number</label>
                <Input
                  type="tel"
                  value={editingProp.whatsappNumber || ""}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      whatsappNumber: e.target.value,
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProp.contactConsent)}
                    onChange={(e) =>
                      setEditingProp({
                        ...editingProp,
                        contactConsent: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#126859]"
                  />
                  Show my phone &amp; WhatsApp publicly on StaySetu listing
                </label>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#AE432E]">{errorMsg}</p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-[#E7E0D7] pt-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setEditingProp(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingEdit}
                className="w-full sm:w-auto"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Manage Photos Modal for Existing Property */}
      {photoModalProp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#E7E0D7] pb-3">
              <div>
                <h2
                  id="photo-modal-title"
                  className="text-lg font-bold text-[#40243B]"
                >
                  Update &amp; Order Photos
                </h2>
                <p className="text-xs text-[#6A5864]">{photoModalProp.title}</p>
              </div>
              <button
                type="button"
                aria-label="Close photo editor"
                onClick={() => setPhotoModalProp(null)}
                className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#FFFAF1] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <PropertyPhotoManager
              images={photoModalProp.images}
              onChange={(next) =>
                setPhotoModalProp((prev) =>
                  prev ? { ...prev, images: next } : null
                )
              }
            />

            <div className="mt-4 flex justify-end gap-2 border-t border-[#E7E0D7] pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPhotoModalProp(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={savingPhotos}
                onClick={saveExistingPhotos}
              >
                {savingPhotos ? "Saving..." : "Save Photo Order"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
