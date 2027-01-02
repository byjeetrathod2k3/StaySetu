"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  Check,
  Command,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminGovernancePanel } from "@/components/admin/AdminGovernancePanel";
import { DataSourcesPanel } from "@/components/admin/DataSourcesPanel";
import { ExcelImportDashboard } from "@/components/admin/ExcelImportDashboard";
import { OwnerOutreachPanel } from "@/components/admin/OwnerOutreachPanel";
import { SeoGrowthSuite } from "@/components/admin/seo/SeoGrowthSuite";
import { PropertyPhotoManager } from "@/components/owner/PropertyPhotoManager";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { formatDateShort, formatINR } from "@/lib/utils";

interface AdminProperty {
  id: string;
  ownerId: string;
  title: string;
  slug: string;
  description: string;
  localityId: string;
  localityName: string;
  addressLine: string;
  propertyType: string;
  genderPolicy: string;
  listingBy: string;
  pinCode: string;
  minRent: number;
  maxRent: number;
  securityDeposit: number;
  availableBeds: number;
  totalBeds: number;
  electricityCharges: string;
  foodIncluded: boolean;
  foodType: string;
  mealDetails: string;
  furnishedStatus: string;
  curfewTime: string;
  visitorPolicy: string;
  contactConsent: boolean;
  contactPhone: string | null;
  whatsappNumber: string | null;
  contactEmail: string | null;
  amenityIds: string[];
  images: string[];
  status: string;
  verificationStatus: string;
  isDemo: boolean;
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  role: string;
  isActive: boolean;
  verificationStatus: string;
  suspendedReason: string | null;
}

interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string;
  status: string;
}

interface AdPlacement {
  id: string;
  slotKey: string;
  label: string;
  locationDescription: string;
  adUnitId: string | null;
  isEnabled: boolean;
}

interface AuditItem {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  reason: string | null;
  result: string;
  createdAt: string;
}

interface RedirectItem {
  id: string;
  sourcePath: string;
  targetPath: string;
  statusCode: number;
  isActive: boolean;
}

interface AdminInquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertySlug: string;
  senderName: string;
  senderEmailMasked: string;
  senderPhoneMasked: string | null;
  moveInDate: string | null;
  message: string;
  status: string;
  createdAt: string;
  waSentCount?: number;
  waLastSentAt?: string | null;
}

type AdminSection =
  | "overview"
  | "properties"
  | "outreach"
  | "users"
  | "reports"
  | "inquiries"
  | "imports"
  | "sources"
  | "seo"
  | "ads"
  | "governance"
  | "audit";

export function AdminPortalClient({
  initialProperties,
  initialUsers,
  initialReports,
  initialPlacements,
  initialAuditLogs,
  initialRedirects,
  initialGlobalAds,
  initialPublisherId,
  inquiriesCount,
  initialInquiries = [],
  analyticsCount,
  localities = [],
  amenities = [],
}: {
  initialProperties: AdminProperty[];
  initialUsers: AdminUser[];
  initialReports: AdminReport[];
  initialPlacements: AdPlacement[];
  initialAuditLogs: AuditItem[];
  initialRedirects: RedirectItem[];
  initialGlobalAds: boolean;
  initialPublisherId: string;
  inquiriesCount: number;
  initialInquiries?: AdminInquiry[];
  analyticsCount: number;
  localities?: { id: string; name: string }[];
  amenities?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  const [properties, setProperties] = useState(initialProperties);
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const [placements, setPlacements] = useState(initialPlacements);
  const [auditLogs] = useState(initialAuditLogs);
  const [redirects, setRedirects] = useState(initialRedirects);
  const [inquiries, setInquiries] = useState<AdminInquiry[]>(initialInquiries);
  const [inqQuery, setInqQuery] = useState("");
  const [inqStatusFilter, setInqStatusFilter] = useState("all");
  const [inqWaFilter, setInqWaFilter] = useState<"all" | "not_sent" | "sent">("all");
  const [revealedPii, setRevealedPii] = useState<
    Record<string, { senderEmail: string; senderPhone: string | null }>
  >({});
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [waLoadingId, setWaLoadingId] = useState<string | null>(null);
  const [waModal, setWaModal] = useState<{
    inquiryId: string;
    pgTitle: string;
    ownerName: string;
    ownerPhoneMasked: string;
    isMagicLink?: boolean;
    isReminder?: boolean;
    lang: "en" | "hinglish" | "gu" | "hi";
    portalUrl: string;
    message: string;
    whatsappUrl: string | null;
    whatsappWebUrl: string | null;
    whatsappAppUrl: string | null;
  } | null>(null);
  const [waCopied, setWaCopied] = useState(false);
  const [globalAds, setGlobalAds] = useState(initialGlobalAds);
  const [publisherId, setPublisherId] = useState(initialPublisherId);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingProp, setEditingProp] = useState<AdminProperty | null>(null);
  const [editPropError, setEditPropError] = useState<string | null>(null);
  const [savingProp, setSavingProp] = useState(false);
  const [attachNewOwner, setAttachNewOwner] = useState(false);
  const [newOwnerForm, setNewOwnerForm] = useState({
    name: "",
    businessName: "",
    phone: "",
    email: "",
  });
  const [addingProp, setAddingProp] = useState(false);
  const [creatingProp, setCreatingProp] = useState(false);
  const [createPropError, setCreatePropError] = useState<string | null>(null);
  const [newProp, setNewProp] = useState({
    title: "",
    description: "",
    propertyType: "pg" as "pg" | "hostel" | "coliving" | "private_room" | "shared_apartment",
    genderPolicy: "boys" as "boys" | "girls" | "unisex",
    localityId: localities[0]?.id || "loc_navrangpura",
    addressLine: "",
    pinCode: "380009",
    minRent: 7000,
    maxRent: 16000,
    securityDeposit: 0,
    availableBeds: 2,
    totalBeds: 6,
    foodIncluded: false,
    foodType: "veg_only" as "veg_only" | "veg_nonveg" | "none",
    furnishedStatus: "fully_furnished" as "fully_furnished" | "semi_furnished" | "unfurnished",
    status: "published" as "published" | "pending_review" | "draft",
    verificationStatus: "verified" as "verified" | "pending" | "unverified",
    contactConsent: true,
    contactPhone: "",
    whatsappNumber: "",
    roomName: "Standard Sharing",
    sharingCapacity: 2,
    isAc: false,
    attachedBathroom: false,
    amenityIds: [] as string[],
    images: [] as string[],
  });

  // SEO & Content form states
  const [sourcePath, setSourcePath] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [artTitle, setArtTitle] = useState("");
  const [artExcerpt, setArtExcerpt] = useState("");
  const [artContent, setArtContent] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function moderateProperty(
    propertyId: string,
    status: string,
    verificationStatus?: string
  ) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "moderate_property",
        propertyId,
        status,
        verificationStatus,
      }),
    });
    if (res.ok) {
      setProperties((prev) =>
        prev.map((p) =>
          p.id === propertyId
            ? {
                ...p,
                status,
                verificationStatus: verificationStatus || p.verificationStatus,
              }
            : p
        )
      );
      setMsg(`Updated property ${propertyId} → ${status}`);
    } else {
      const errData = await res.json().catch(() => ({}));
      setMsg(`Error: ${errData.error || "Failed to moderate property."}`);
    }
  }

  async function saveEditedProperty() {
    if (!editingProp) return;
    setEditPropError(null);

    if (editingProp.title.trim().length < 3) {
      setEditPropError("Property title must be at least 3 characters.");
      return;
    }
    if (editingProp.pinCode && !/^\d{6}$/.test(editingProp.pinCode.trim())) {
      setEditPropError("PIN code must be a valid 6-digit number.");
      return;
    }
    const minR = Math.max(0, Number(editingProp.minRent) || 0);
    const maxR = Math.max(0, Number(editingProp.maxRent) || 0);
    if (maxR > 0 && maxR < minR) {
      setEditPropError("Max rent cannot be less than Min rent.");
      return;
    }
    const avail = Math.max(0, Number(editingProp.availableBeds) || 0);
    const total = Math.max(0, Number(editingProp.totalBeds) || 0);
    if (total > 0 && avail > total) {
      setEditPropError("Available beds cannot exceed Total beds.");
      return;
    }
    if (
      editingProp.contactEmail?.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editingProp.contactEmail.trim())
    ) {
      setEditPropError("Please enter a valid contact email address.");
      return;
    }

    if (attachNewOwner) {
      if (newOwnerForm.name.trim().length < 2) {
        setEditPropError("New owner name must be at least 2 characters.");
        return;
      }
      const phoneDigits = newOwnerForm.phone.replace(/\D/g, "");
      if (phoneDigits.length < 10) {
        setEditPropError("New owner mobile number must be at least 10 digits.");
        return;
      }
      if (
        newOwnerForm.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newOwnerForm.email.trim())
      ) {
        setEditPropError("Please enter a valid new owner email address.");
        return;
      }
    }

    setSavingProp(true);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_property",
          propertyId: editingProp.id,
          ownerId: attachNewOwner ? undefined : editingProp.ownerId,
          newOwner: attachNewOwner
            ? {
                name: newOwnerForm.name.trim(),
                businessName: newOwnerForm.businessName.trim() || undefined,
                phone: newOwnerForm.phone.trim(),
                email: newOwnerForm.email.trim() || undefined,
              }
            : undefined,
          title: editingProp.title.trim(),
          description: editingProp.description.trim(),
          localityId: editingProp.localityId,
          addressLine: editingProp.addressLine.trim(),
          pinCode: editingProp.pinCode.trim(),
          minRent: minR,
          maxRent: maxR || minR,
          securityDeposit: Math.max(0, Number(editingProp.securityDeposit) || 0),
          availableBeds: avail,
          totalBeds: total,
          propertyType: editingProp.propertyType,
          genderPolicy: editingProp.genderPolicy,
          listingBy: editingProp.listingBy,
          furnishedStatus: editingProp.furnishedStatus,
          electricityCharges: editingProp.electricityCharges,
          foodIncluded: editingProp.foodIncluded,
          foodType: editingProp.foodType,
          mealDetails: editingProp.mealDetails,
          curfewTime: editingProp.curfewTime,
          visitorPolicy: editingProp.visitorPolicy,
          status: editingProp.status,
          verificationStatus: editingProp.verificationStatus,
          contactConsent: editingProp.contactConsent,
          contactPhone: editingProp.contactPhone || "",
          whatsappNumber: editingProp.whatsappNumber || "",
          contactEmail: editingProp.contactEmail || "",
          amenityIds: editingProp.amenityIds,
          images: editingProp.images,
        }),
      });
      if (res.ok) {
        const resData = await res.json().catch(() => ({}));
        const nextLocalityName =
          localities.find((l) => l.id === editingProp.localityId)?.name ||
          editingProp.localityName;
        const resolvedOwner = resData.resolvedOwner as
          | { id: string; name: string; email: string; phone: string | null; role: string }
          | null
          | undefined;
        if (resolvedOwner) {
          setUsers((prev) => {
            const exists = prev.some((u) => u.id === resolvedOwner.id);
            if (exists) {
              return prev.map((u) =>
                u.id === resolvedOwner.id ? { ...u, ...resolvedOwner } : u
              );
            }
            return [
              {
                ...resolvedOwner,
                isActive: true,
                verificationStatus: "unverified",
                suspendedReason: null,
              },
              ...prev,
            ];
          });
        }
        const updatedProp = {
          ...editingProp,
          localityName: nextLocalityName,
          ownerId: resolvedOwner?.id || editingProp.ownerId,
          contactPhone:
            editingProp.contactPhone || resolvedOwner?.phone || editingProp.contactPhone,
          whatsappNumber:
            editingProp.whatsappNumber || resolvedOwner?.phone || editingProp.whatsappNumber,
        };
        setProperties((prev) =>
          prev.map((p) => (p.id === updatedProp.id ? updatedProp : p))
        );
        setMsg(`Saved changes to "${updatedProp.title}" and synced live site.`);
        setEditingProp(null);
        setAttachNewOwner(false);
        setNewOwnerForm({ name: "", businessName: "", phone: "", email: "" });
      } else {
        const errData = await res.json().catch(() => ({}));
        setEditPropError(errData.error || "Failed to save property changes.");
      }
    } finally {
      setSavingProp(false);
    }
  }

  async function handleCreateProperty(e: React.FormEvent) {
    e.preventDefault();
    setCreatePropError(null);
    setCreatingProp(true);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newProp,
          minRent: Number(newProp.minRent),
          maxRent: Number(newProp.maxRent),
          securityDeposit: Number(newProp.securityDeposit),
          availableBeds: Number(newProp.availableBeds),
          totalBeds: Number(newProp.totalBeds),
          sharingCapacity: Number(newProp.sharingCapacity),
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setCreatePropError(out.error || "Failed to add property");
        return;
      }
      if (out.property) {
        setProperties((prev) => [out.property, ...prev]);
      }
      setMsg(`Added "${newProp.title}" (${out.property?.status || newProp.status}) to database.`);
      setAddingProp(false);
      setNewProp((prev) => ({
        ...prev,
        title: "",
        description: "",
        addressLine: "",
        contactPhone: "",
        whatsappNumber: "",
        amenityIds: [],
        images: [],
      }));
    } catch {
      setCreatePropError("Network error while creating property.");
    } finally {
      setCreatingProp(false);
    }
  }

  async function deleteProperty(prop: AdminProperty) {
    if (!confirm(`Permanently delete "${prop.title}"? This cannot be undone.`)) {
      return;
    }
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_property", propertyId: prop.id }),
    });
    if (res.ok) {
      setProperties((prev) => prev.filter((p) => p.id !== prop.id));
      setMsg(`Deleted "${prop.title}" from StaySetu.`);
    } else {
      const errData = await res.json().catch(() => ({}));
      setMsg(`Error: ${errData.error || "Failed to delete property."}`);
    }
  }

  async function toggleUserSuspension(u: AdminUser) {
    if (u.isActive) {
      const reason = prompt("Enter mandatory suspension reason (min 5 chars):");
      if (!reason || reason.trim().length < 5) return;
      const res = await fetch("/api/admin/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suspend_user", userId: u.id, reason }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((x) =>
            x.id === u.id ? { ...x, isActive: false, suspendedReason: reason } : x
          )
        );
        setMsg(`Suspended account ${u.email}`);
      } else {
        const errData = await res.json().catch(() => ({}));
        setMsg(`Error: ${errData.error || "Failed to suspend account."}`);
      }
    } else {
      const res = await fetch("/api/admin/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore_user",
          userId: u.id,
          reason: "Restored by administrator",
        }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((x) =>
            x.id === u.id ? { ...x, isActive: true, suspendedReason: null } : x
          )
        );
        setMsg(`Restored account ${u.email}`);
      } else {
        const errData = await res.json().catch(() => ({}));
        setMsg(`Error: ${errData.error || "Failed to restore account."}`);
      }
    }
  }

  async function resolveReport(reportId: string, status: string) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "resolve_report",
        reportId,
        status,
        resolutionNotes: "Reviewed by admin",
      }),
    });
    if (res.ok) {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
    } else {
      const errData = await res.json().catch(() => ({}));
      setMsg(`Error: ${errData.error || "Failed to update report."}`);
    }
  }

  async function saveGlobalAds(enabled: boolean) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_ads_global",
        enabled,
        publisherId,
      }),
    });
    if (res.ok) {
      setGlobalAds(enabled);
      setMsg(`Global AdSense ${enabled ? "ENABLED" : "DISABLED"}`);
    } else {
      const errData = await res.json().catch(() => ({}));
      setMsg(`Error: ${errData.error || "Failed to update AdSense settings."}`);
    }
  }

  async function toggleSlot(slotId: string, isEnabled: boolean) {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_ad_slot",
        slotId,
        isEnabled,
      }),
    });
    if (res.ok) {
      setPlacements((prev) =>
        prev.map((p) => (p.id === slotId ? { ...p, isEnabled } : p))
      );
    } else {
      const errData = await res.json().catch(() => ({}));
      setMsg(`Error: ${errData.error || "Failed to toggle ad slot."}`);
    }
  }

  async function handleCreateRedirect(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_redirect", sourcePath, targetPath }),
    });
    if (res.ok) {
      setRedirects((prev) => [
        {
          id: `red_${Date.now()}`,
          sourcePath,
          targetPath,
          statusCode: 301,
          isActive: true,
        },
        ...prev,
      ]);
      setSourcePath("");
      setTargetPath("");
      setMsg("301 SEO Redirect added.");
    }
  }

  async function handleCreateArticle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_article",
        title: artTitle,
        excerpt: artExcerpt,
        content: artContent,
        category: "guide",
        isPublished: true,
      }),
    });
    if (res.ok) {
      setArtTitle("");
      setArtExcerpt("");
      setArtContent("");
      setMsg("Guide published to /guides.");
    }
  }

  const navItems: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "properties", label: "Properties & Moderation", icon: Building2 },
    { id: "outreach", label: "Owner Outreach (WhatsApp)", icon: MessageCircle },
    { id: "users", label: "Users & Roles", icon: Users },
    { id: "reports", label: "Reports & Complaints", icon: Flag },
    { id: "inquiries", label: "Inquiries", icon: Mail },
    { id: "imports", label: "Data Imports", icon: Upload },
    { id: "sources", label: "Data Sources & Licensing", icon: ShieldCheck },
    { id: "seo", label: "Content & SEO", icon: FileText },
    { id: "ads", label: "Advertisements", icon: Megaphone },
    { id: "governance", label: "Governance & Privacy", icon: ShieldCheck },
    { id: "audit", label: "Audit Logs", icon: Activity },
  ];

  const propColumns: ColumnDef<AdminProperty>[] = [
    {
      key: "title",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.title,
      csvValue: (r) => r.title,
      render: (r) => (
        <div className="min-w-[200px]">
          <Link
            href={`/property/${r.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 font-semibold text-[#40243B] hover:text-[#AE432E] hover:underline"
          >
            <span>{r.title}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </Link>
          <div className="mt-0.5 text-[11px] text-[#6A5864]">
            {r.localityName} · {r.propertyType.toUpperCase()} · {r.genderPolicy} ·{" "}
            {r.pinCode} · {r.images.length} photo(s)
          </div>
        </div>
      ),
    },
    {
      key: "rent",
      header: "Rent / Beds",
      sortable: true,
      sortValue: (r) => r.minRent,
      csvValue: (r) => String(r.minRent),
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-semibold text-[#162B2B]">
            {formatINR(r.minRent)}
          </span>
          <div className="text-[11px] text-[#6A5864]">
            {r.availableBeds}/{r.totalBeds} beds
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      csvValue: (r) => r.status,
      render: (r) => {
        const label =
          r.status === "published"
            ? "Published"
            : r.status === "pending_review"
              ? "Pending Review"
              : r.status === "suspended"
                ? "Suspended"
                : r.status === "draft"
                  ? "Draft"
                  : r.status;
        const variant =
          r.status === "published"
            ? "verified"
            : r.status === "suspended" || r.status === "rejected"
              ? "danger"
              : r.status === "draft"
                ? "outline"
                : "warning";
        return <Badge variant={variant}>{label}</Badge>;
      },
    },
    {
      key: "verification",
      header: "Verification",
      csvValue: (r) => r.verificationStatus,
      render: (r) => {
        const label =
          r.verificationStatus === "verified"
            ? "Verified"
            : r.verificationStatus === "pending"
              ? "Pending"
              : r.verificationStatus === "rejected"
                ? "Rejected"
                : "Unverified";
        const variant =
          r.verificationStatus === "verified"
            ? "verified"
            : r.verificationStatus === "rejected"
              ? "danger"
              : r.verificationStatus === "pending"
                ? "warning"
                : "outline";
        return <Badge variant={variant}>{label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => {
        const isPublished = r.status === "published";
        const isVerified = r.verificationStatus === "verified";
        const isSuspended = r.status === "suspended";
        return (
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditPropError(null);
                setAttachNewOwner(false);
                setNewOwnerForm({
                  name: "",
                  businessName: "",
                  phone: r.whatsappNumber || r.contactPhone || "",
                  email: r.contactEmail || "",
                });
                setEditingProp(r);
              }}
            >
              Edit &amp; Photos
            </Button>
            {!isPublished && !isVerified && (
              <Button
                size="sm"
                variant="verified"
                onClick={() => moderateProperty(r.id, "published", "verified")}
              >
                Publish &amp; Verify
              </Button>
            )}
            {!isPublished && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => moderateProperty(r.id, "published")}
              >
                {isSuspended ? "Restore" : "Publish"}
              </Button>
            )}
            {isPublished && !isVerified && (
              <Button
                size="sm"
                variant="verified"
                onClick={() => moderateProperty(r.id, "published", "verified")}
              >
                Verify
              </Button>
            )}
            {isPublished && isVerified && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => moderateProperty(r.id, "published", "unverified")}
              >
                Unverify
              </Button>
            )}
            {isPublished && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => moderateProperty(r.id, "draft")}
              >
                Unpublish
              </Button>
            )}
            {!isSuspended && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => moderateProperty(r.id, "suspended")}
              >
                Suspend
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              title="Delete property"
              onClick={() => deleteProperty(r)}
            >
              <Trash2 className="h-3.5 w-3.5 text-[#AE432E]" />
            </Button>
          </div>
        );
      },
    },
  ];

  const userColumns: ColumnDef<AdminUser>[] = [
    {
      key: "name",
      header: "User",
      sortable: true,
      sortValue: (r) => r.name,
      csvValue: (r) => `${r.name} <${r.email}>`,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#40243B]">{r.name}</div>
          <div className="text-[11px] text-[#6A5864]">{r.email}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      csvValue: (r) => r.role,
      render: (r) => <Badge variant="accent">{r.role}</Badge>,
    },
    {
      key: "active",
      header: "Account Status",
      csvValue: (r) => (r.isActive ? "Active" : "Suspended"),
      render: (r) => (
        <Badge variant={r.isActive ? "verified" : "danger"}>
          {r.isActive ? "Active" : "Suspended"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <Button
          size="sm"
          variant={r.isActive ? "danger" : "verified"}
          onClick={() => toggleUserSuspension(r)}
        >
          {r.isActive ? "Suspend" : "Restore"}
        </Button>
      ),
    },
  ];

  const auditColumns: ColumnDef<AuditItem>[] = [
    {
      key: "action",
      header: "Action",
      sortable: true,
      sortValue: (r) => r.action,
      csvValue: (r) => r.action,
      render: (r) => <span className="font-mono font-semibold text-[#40243B]">{r.action}</span>,
    },
    {
      key: "entity",
      header: "Entity",
      csvValue: (r) => `${r.entityType}:${r.entityId || ""}`,
      render: (r) => (
        <span>
          {r.entityType} {r.entityId ? `(${r.entityId.slice(0, 10)})` : ""}
        </span>
      ),
    },
    {
      key: "role",
      header: "Actor Role",
      csvValue: (r) => r.actorRole || "system",
      render: (r) => <Badge variant="outline">{r.actorRole || "system"}</Badge>,
    },
    {
      key: "reason",
      header: "Reason",
      csvValue: (r) => r.reason || "",
      render: (r) => <span className="text-[#6A5864]">{r.reason || "—"}</span>,
    },
    {
      key: "date",
      header: "Timestamp",
      sortable: true,
      sortValue: (r) => r.createdAt,
      csvValue: (r) => r.createdAt,
      render: (r) => <span>{formatDateShort(r.createdAt)}</span>,
    },
  ];

  async function handleAdminLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FFFAF1]">
      {/* Dedicated Enterprise Admin Bar (No Public Header/Footer) */}
      <div className="sticky top-0 z-30 border-b border-[#E7E0D7] bg-[#40243B] text-[#FFFAF1]">
        <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/brand/logo-dark.png"
              alt="StaySetu"
              className="h-7 w-auto object-contain"
            />
            <span className="rounded bg-[#DCE78A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#40243B]">
              Admin Console
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="accent"
              onClick={() => setCmdOpen(true)}
            >
              <Command className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Jump (Ctrl+K)</span>
            </Button>
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-white/20 px-2.5 text-xs font-medium text-[#FFFAF1] hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Public Site</span>
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-white/20 px-2.5 text-xs font-medium text-[#FFFAF1] hover:bg-[#AE432E] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-[calc(100vh-3.5rem)] w-full flex-col lg:flex-row">
        {/* Collapsible Enterprise Sidebar */}
        <aside
          className={`shrink-0 border-b border-[#E7E0D7] bg-white px-3 py-3 transition-all lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-4 ${
            collapsed ? "lg:w-16" : "lg:w-64"
          }`}
        >
          <div className="space-y-1">
            <div className="hidden lg:flex items-center justify-between px-2 pb-2.5 border-b border-[#E7E0D7] mb-2">
              {!collapsed && (
                <span className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  StaySetu Admin
                </span>
              )}
              <button
                type="button"
                aria-label="Toggle sidebar"
                onClick={() => setCollapsed((c) => !c)}
                className="rounded p-1 text-[#6A5864] hover:bg-[#FFFAF1] cursor-pointer"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    title={item.label}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#40243B] text-[#FFFAF1]"
                        : "text-[#6A5864] hover:bg-[#FFFAF1] hover:text-[#40243B]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Admin Workspace */}
        <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          {/* Action Toolbar */}
          <div className="flex flex-col justify-between gap-2 border-b border-[#E7E0D7] pb-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-[#40243B]">
                {navItems.find((n) => n.id === section)?.label}
              </h1>
              <p className="text-xs text-[#6A5864]">
                Role-enforced StaySetu operations console.
              </p>
            </div>
          </div>

          {msg && (
            <div className="rounded-lg border border-[#b6ded6] bg-[#eef7f5] p-3 text-xs font-semibold text-[#126859]">
              {msg}
            </div>
          )}

          {/* Overview */}
          {section === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <div className="text-xs text-[#6A5864]">Total Users</div>
                  <div className="mt-1 text-2xl font-bold text-[#40243B]">{users.length}</div>
                </div>
                <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <div className="text-xs text-[#6A5864]">Published Stays</div>
                  <div className="mt-1 text-2xl font-bold text-[#126859]">
                    {properties.filter((p) => p.status === "published").length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <div className="text-xs text-[#6A5864]">Pending Review</div>
                  <div className="mt-1 text-2xl font-bold text-[#AE432E]">
                    {properties.filter((p) => p.status === "pending_review").length}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <div className="text-xs text-[#6A5864]">Open Reports</div>
                  <div className="mt-1 text-2xl font-bold text-[#AE432E]">
                    {reports.filter((r) => r.status === "open").length}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSection("inquiries")}
                  className="rounded-xl border border-[#E7E0D7] bg-white p-4 text-left transition-colors hover:border-[#40243B] cursor-pointer"
                >
                  <div className="text-xs text-[#6A5864]">Inquiries</div>
                  <div className="mt-1 text-2xl font-bold text-[#40243B]">{inquiriesCount}</div>
                </button>
                <div className="rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <div className="text-xs text-[#6A5864]">Tracked Events</div>
                  <div className="mt-1 text-2xl font-bold text-[#40243B]">{analyticsCount}</div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E7E0D7] bg-white p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#40243B]">
                  <BarChart3 className="h-4 w-4 text-[#126859]" />
                  Recent Administrative Activity
                </h2>
                <ul className="mt-3 divide-y divide-[#E7E0D7] text-xs">
                  {auditLogs.slice(0, 6).map((a) => (
                    <li key={a.id} className="flex items-center justify-between py-2">
                      <span>
                        <strong className="text-[#40243B]">{a.action}</strong> on{" "}
                        {a.entityType} {a.entityId ? `(${a.entityId.slice(0, 10)})` : ""}
                      </span>
                      <span className="text-[#6A5864]">{formatDateShort(a.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Properties & Moderation */}
          {section === "properties" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#6A5864]">
                  Manage, verify, edit, or directly add PG and hostel listings to the live database.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setCreatePropError(null);
                    setAddingProp(true);
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Property
                </Button>
              </div>
              <DataTable
              data={properties}
              columns={propColumns}
              searchPlaceholder="Search properties, locality, PIN..."
              searchKeys={(r) =>
                `${r.title} ${r.localityName} ${r.pinCode} ${r.propertyType} ${r.status} ${r.verificationStatus}`
              }
              statusFilter={{
                label: "Status",
                getValue: (r) => r.status,
                options: [
                  { value: "published", label: "Published" },
                  { value: "pending_review", label: "Pending Review" },
                  { value: "draft", label: "Draft" },
                  { value: "suspended", label: "Suspended" },
                ],
              }}
              bulkActions={[
                {
                  label: "Approve & Publish",
                  variant: "verified",
                  onAction: async (ids) => {
                    for (const id of ids) await moderateProperty(id, "published");
                  },
                },
                {
                  label: "Suspend Selected",
                  variant: "danger",
                  onAction: async (ids) => {
                    if (!confirm(`Suspend ${ids.length} properties?`)) return;
                    for (const id of ids) await moderateProperty(id, "suspended");
                  },
                },
              ]}
              exportFilename="staysetu-properties-moderation.csv"
            />
            </div>
          )}

          {/* Users & Roles */}
          {section === "users" && (
            <DataTable
              data={users}
              columns={userColumns}
              searchPlaceholder="Search users by name or email..."
              searchKeys={(r) => `${r.name} ${r.email} ${r.role}`}
              statusFilter={{
                label: "Role",
                getValue: (r) => r.role,
                options: [
                  { value: "seeker", label: "Seeker" },
                  { value: "owner", label: "Owner" },
                  { value: "admin", label: "Admin" },
                ],
              }}
              exportFilename="staysetu-users.csv"
            />
          )}

          {/* Reports */}
          {section === "reports" && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="text-sm text-[#6A5864]">No open reports.</p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7E0D7] bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#40243B]">
                        <ShieldAlert className="h-4 w-4 text-[#AE432E]" />
                        {r.reason} ({r.targetType}: {r.targetId})
                      </div>
                      <p className="mt-1 text-xs text-[#6A5864]">{r.details}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={r.status === "open" ? "danger" : "verified"}>
                        {r.status}
                      </Badge>
                      {r.status === "open" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveReport(r.id, "resolved")}
                        >
                          Mark Resolved
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Inquiries */}
          {section === "inquiries" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#b6ded6] bg-[#eef7f5] px-4 py-3 text-xs text-[#126859]">
                <strong>DPDP Act 2023 Data Minimization:</strong> Contact details are masked by default. Clicking{" "}
                <strong>Reveal Contact</strong> logs an audit entry in <em>Audit Logs</em> for moderation &amp; support accountability.
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Input
                  placeholder="Search by property, sender, or message..."
                  value={inqQuery}
                  onChange={(e) => setInqQuery(e.target.value)}
                  className="h-9 sm:max-w-sm text-xs"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    aria-label="Filter inquiries by status"
                    value={inqStatusFilter}
                    onChange={(e) => setInqStatusFilter(e.target.value)}
                    className="h-9 w-full sm:w-44 text-xs"
                  >
                    <option value="all">All Statuses ({inquiries.length})</option>
                    <option value="new">New ({inquiries.filter((i) => i.status === "new").length})</option>
                    <option value="replied">Replied ({inquiries.filter((i) => i.status === "replied").length})</option>
                    <option value="visit_scheduled">
                      Visit Scheduled ({inquiries.filter((i) => i.status === "visit_scheduled").length})
                    </option>
                    <option value="closed">Closed ({inquiries.filter((i) => i.status === "closed").length})</option>
                  </Select>
                  <Select
                    aria-label="Filter inquiries by WhatsApp sent status"
                    value={inqWaFilter}
                    onChange={(e) => setInqWaFilter(e.target.value as "all" | "not_sent" | "sent")}
                    className="h-9 w-full sm:w-44 text-xs"
                  >
                    <option value="all">All WhatsApp ({inquiries.length})</option>
                    <option value="not_sent">
                      Not Sent Yet ({inquiries.filter((i) => (i.waSentCount || 0) === 0).length})
                    </option>
                    <option value="sent">
                      WhatsApp Sent ({inquiries.filter((i) => (i.waSentCount || 0) > 0).length})
                    </option>
                  </Select>
                  {(inqQuery || inqStatusFilter !== "all" || inqWaFilter !== "all") && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setInqQuery("");
                        setInqStatusFilter("all");
                        setInqWaFilter("all");
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {(() => {
                const q = inqQuery.trim().toLowerCase();
                const filteredInq = inquiries.filter((iq) => {
                  if (inqStatusFilter !== "all" && iq.status !== inqStatusFilter) return false;
                  const sentCount = iq.waSentCount || 0;
                  if (inqWaFilter === "not_sent" && sentCount > 0) return false;
                  if (inqWaFilter === "sent" && sentCount === 0) return false;
                  if (!q) return true;
                  return (
                    iq.propertyTitle.toLowerCase().includes(q) ||
                    iq.senderName.toLowerCase().includes(q) ||
                    iq.message.toLowerCase().includes(q)
                  );
                });

                if (filteredInq.length === 0) {
                  return <p className="text-sm text-[#6A5864]">No inquiries matching your filter.</p>;
                }

                return (
                  <div className="space-y-3">
                    {filteredInq.map((iq) => {
                      const pii = revealedPii[iq.id];
                      return (
                        <div
                          key={iq.id}
                          className="rounded-xl border border-[#E7E0D7] bg-white p-4 space-y-3"
                        >
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-[#40243B]">
                                  {iq.senderName}
                                </span>
                                <Badge variant={iq.status === "new" ? "demo" : "verified"}>
                                  {iq.status.replace("_", " ")}
                                </Badge>
                                {(iq.waSentCount || 0) > 0 ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                    <Check className="h-3 w-3" />
                                    WhatsApp Sent ({iq.waSentCount}x
                                    {iq.waLastSentAt ? ` · ${formatDateShort(iq.waLastSentAt)}` : ""})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                    WhatsApp Not Sent
                                  </span>
                                )}
                                <span className="text-xs text-[#6A5864]">
                                  {formatDateShort(iq.createdAt)}
                                </span>
                              </div>
                              <div className="mt-1 text-xs text-[#6A5864]">
                                Property:{" "}
                                {iq.propertySlug ? (
                                  <Link
                                    href={`/property/${iq.propertySlug}`}
                                    target="_blank"
                                    className="font-semibold text-[#40243B] hover:text-[#AE432E] hover:underline"
                                  >
                                    {iq.propertyTitle}
                                  </Link>
                                ) : (
                                  <span className="font-semibold text-[#40243B]">
                                    {iq.propertyTitle}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <Button
                                type="button"
                                size="sm"
                                disabled={waLoadingId === iq.id}
                                className={
                                  (iq.waSentCount || 0) > 0
                                    ? "bg-[#126859] text-white hover:bg-[#0e5246]"
                                    : "bg-[#25D366] text-white hover:bg-[#22bf5b]"
                                }
                                onClick={async () => {
                                  const isResend = (iq.waSentCount || 0) > 0;
                                  setWaLoadingId(iq.id);
                                  try {
                                    const res = await fetch("/api/admin/inquiries", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        action: "prepare_owner_whatsapp",
                                        inquiryId: iq.id,
                                        lang: "en",
                                        isReminder: isResend,
                                      }),
                                    });
                                    const d = await res.json();
                                    if (res.ok) {
                                      setWaModal(d);
                                      setWaCopied(false);
                                    } else {
                                      setMsg(d.error || "Could not prepare WhatsApp message");
                                    }
                                  } finally {
                                    setWaLoadingId(null);
                                  }
                                }}
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                {waLoadingId === iq.id
                                  ? "Preparing..."
                                  : (iq.waSentCount || 0) > 0
                                  ? "Resend WhatsApp"
                                  : "WhatsApp Owner"}
                              </Button>

                              {!pii && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={revealingId === iq.id}
                                  onClick={async () => {
                                    setRevealingId(iq.id);
                                    try {
                                      const res = await fetch("/api/admin/inquiries", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          action: "reveal_pii",
                                          inquiryId: iq.id,
                                          reason: "Admin Console inquiry review",
                                        }),
                                      });
                                      const d = await res.json();
                                      if (res.ok) {
                                        setRevealedPii((prev) => ({
                                          ...prev,
                                          [iq.id]: {
                                            senderEmail: d.senderEmail,
                                            senderPhone: d.senderPhone,
                                          },
                                        }));
                                      } else {
                                        setMsg(d.error || "Could not reveal contact");
                                      }
                                    } finally {
                                      setRevealingId(null);
                                    }
                                  }}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  {revealingId === iq.id ? "Revealing..." : "Reveal Contact"}
                                </Button>
                              )}

                              <Select
                                aria-label="Update inquiry status"
                                value={iq.status}
                                onChange={async (e) => {
                                  const nextStatus = e.target.value;
                                  const res = await fetch("/api/admin/inquiries", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                      action: "update_status",
                                      inquiryId: iq.id,
                                      status: nextStatus,
                                    }),
                                  });
                                  if (res.ok) {
                                    setInquiries((prev) =>
                                      prev.map((row) =>
                                        row.id === iq.id ? { ...row, status: nextStatus } : row
                                      )
                                    );
                                    setMsg(`Inquiry status updated to ${nextStatus}`);
                                  }
                                }}
                                className="h-8 w-36 text-xs"
                              >
                                <option value="new">New</option>
                                <option value="replied">Replied</option>
                                <option value="visit_scheduled">Visit Scheduled</option>
                                <option value="closed">Closed</option>
                              </Select>
                            </div>
                          </div>

                          <p className="rounded-lg bg-[#FFFAF1] p-3 text-xs leading-relaxed text-[#162B2B]">
                            {iq.message}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6A5864]">
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5 text-[#40243B]" />
                              {pii ? pii.senderEmail : iq.senderEmailMasked}
                            </span>
                            {(pii?.senderPhone || iq.senderPhoneMasked) && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3.5 w-3.5 text-[#126859]" />
                                {pii ? pii.senderPhone : iq.senderPhoneMasked}
                              </span>
                            )}
                            {iq.moveInDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-[#AE432E]" />
                                Move-in: {iq.moveInDate}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {waModal && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
                  onClick={() => setWaModal(null)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="wa-inquiry-modal-title"
                    className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-[#FFFAF1] p-4 shadow-2xl sm:p-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            <MessageCircle className="h-3 w-3" />
                            Forward Lead to Owner
                          </span>
                          <span className="inline-flex items-center rounded-full bg-[#DCE78A] px-2.5 py-0.5 text-[11px] font-bold text-[#40243B]">
                            {waModal.isMagicLink
                              ? "1-Tap Magic Claim Link"
                              : "Login-Protected Portal Link"}
                          </span>
                        </div>
                        <h3
                          id="wa-inquiry-modal-title"
                          className="mt-2 text-lg font-bold text-[#40243B]"
                        >
                          {waModal.pgTitle}
                        </h3>
                        <p className="text-xs text-[#6A5864]">
                          Owner: <strong className="text-[#40243B]">{waModal.ownerName}</strong> •{" "}
                          <span className="font-mono font-semibold text-[#40243B]">
                            {waModal.ownerPhoneMasked}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="Close WhatsApp modal"
                        onClick={() => setWaModal(null)}
                        className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#E7E0D7]/50 hover:text-[#40243B] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Message Tone & Language Switcher */}
                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6A5864]">
                          Message Style
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { isRem: false, label: "Initial Lead Alert" },
                              { isRem: true, label: "Follow-up Reminder (Re-notify)" },
                            ] as const
                          ).map((mode) => {
                            const active = Boolean(waModal.isReminder) === mode.isRem;
                            return (
                              <button
                                key={String(mode.isRem)}
                                type="button"
                                disabled={waLoadingId === waModal.inquiryId}
                                onClick={async () => {
                                  setWaLoadingId(waModal.inquiryId);
                                  try {
                                    const res = await fetch("/api/admin/inquiries", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        action: "prepare_owner_whatsapp",
                                        inquiryId: waModal.inquiryId,
                                        lang: waModal.lang,
                                        isReminder: mode.isRem,
                                      }),
                                    });
                                    const d = await res.json();
                                    if (res.ok) {
                                      setWaModal(d);
                                      setWaCopied(false);
                                    }
                                  } finally {
                                    setWaLoadingId(null);
                                  }
                                }}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                  active
                                    ? "border-[#126859] bg-[#126859] text-white"
                                    : "border-[#E7E0D7] bg-white text-[#6A5864] hover:border-[#126859]"
                                }`}
                              >
                                {mode.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6A5864]">
                          Message Language
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: "en", label: "English (Main)" },
                              { id: "hinglish", label: "Namaste Hinglish" },
                              { id: "gu", label: "ગુજરાતી (Gujarati)" },
                              { id: "hi", label: "हिन्दी (Hindi)" },
                            ] as const
                          ).map((l) => {
                            const active = waModal.lang === l.id;
                            return (
                              <button
                                key={l.id}
                                type="button"
                                disabled={waLoadingId === waModal.inquiryId}
                                onClick={async () => {
                                  setWaLoadingId(waModal.inquiryId);
                                  try {
                                    const res = await fetch("/api/admin/inquiries", {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        action: "prepare_owner_whatsapp",
                                        inquiryId: waModal.inquiryId,
                                        lang: l.id,
                                        isReminder: Boolean(waModal.isReminder),
                                      }),
                                    });
                                    const d = await res.json();
                                    if (res.ok) {
                                      setWaModal(d);
                                      setWaCopied(false);
                                    }
                                  } finally {
                                    setWaLoadingId(null);
                                  }
                                }}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                  active
                                    ? "border-[#40243B] bg-[#40243B] text-[#FFFAF1]"
                                    : "border-[#E7E0D7] bg-white text-[#6A5864] hover:border-[#40243B] hover:text-[#40243B]"
                                }`}
                              >
                                {l.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-[#E7E0D7] bg-white p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A5864]">
                          WhatsApp Message Preview
                        </span>
                        <Link
                          href="/owner?tab=inquiries"
                          target="_blank"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#40243B] underline"
                        >
                          Owner Portal Link
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                      <Textarea
                        readOnly
                        rows={10}
                        value={waModal.message}
                        className="bg-[#FAF4E8] font-mono text-xs"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                        {(waModal.whatsappAppUrl || waModal.whatsappUrl) && (
                          <a
                            href={waModal.whatsappAppUrl || waModal.whatsappUrl || "#"}
                            onClick={() => {
                              fetch("/api/admin/inquiries", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "mark_whatsapp_sent",
                                  inquiryId: waModal.inquiryId,
                                  lang: waModal.lang,
                                  isReminder: Boolean(waModal.isReminder),
                                }),
                              })
                                .then((r) => (r.ok ? r.json() : null))
                                .then((d) => {
                                  if (d?.ok) {
                                    setInquiries((prev) =>
                                      prev.map((row) =>
                                        row.id === waModal.inquiryId
                                          ? {
                                              ...row,
                                              waSentCount: (row.waSentCount || 0) + 1,
                                              waLastSentAt: d.waLastSentAt,
                                            }
                                          : row
                                      )
                                    );
                                  }
                                });
                            }}
                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#22bf5b] md:hidden"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Open WhatsApp App</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {waModal.whatsappWebUrl && (
                          <a
                            href={waModal.whatsappWebUrl}
                            target="staysetu_whatsapp_web"
                            rel="noopener noreferrer"
                            onClick={() => {
                              fetch("/api/admin/inquiries", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "mark_whatsapp_sent",
                                  inquiryId: waModal.inquiryId,
                                  lang: waModal.lang,
                                  isReminder: Boolean(waModal.isReminder),
                                }),
                              })
                                .then((r) => (r.ok ? r.json() : null))
                                .then((d) => {
                                  if (d?.ok) {
                                    setInquiries((prev) =>
                                      prev.map((row) =>
                                        row.id === waModal.inquiryId
                                          ? {
                                              ...row,
                                              waSentCount: (row.waSentCount || 0) + 1,
                                              waLastSentAt: d.waLastSentAt,
                                            }
                                          : row
                                      )
                                    );
                                  }
                                });
                            }}
                            className="hidden h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#22bf5b] md:inline-flex"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Open WhatsApp Web</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {waModal.whatsappUrl && (
                          <a
                            href={waModal.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              fetch("/api/admin/inquiries", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "mark_whatsapp_sent",
                                  inquiryId: waModal.inquiryId,
                                  lang: waModal.lang,
                                  isReminder: Boolean(waModal.isReminder),
                                }),
                              })
                                .then((r) => (r.ok ? r.json() : null))
                                .then((d) => {
                                  if (d?.ok) {
                                    setInquiries((prev) =>
                                      prev.map((row) =>
                                        row.id === waModal.inquiryId
                                          ? {
                                              ...row,
                                              waSentCount: (row.waSentCount || 0) + 1,
                                              waLastSentAt: d.waLastSentAt,
                                            }
                                          : row
                                      )
                                    );
                                  }
                                });
                            }}
                            className="hidden h-9 items-center gap-1 rounded-lg border border-[#E7E0D7] bg-white px-2.5 text-xs font-medium text-[#6A5864] hover:bg-[#FAF4E8] hover:text-[#40243B] md:inline-flex"
                          >
                            <span>App</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-10 sm:h-9"
                          onClick={async () => {
                            await navigator.clipboard.writeText(waModal.message);
                            setWaCopied(true);
                            setTimeout(() => setWaCopied(false), 2000);
                          }}
                        >
                          {waCopied ? (
                            <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          {waCopied ? "Copied!" : "Copy Message"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="verified"
                          className="h-10 sm:h-9"
                          onClick={async () => {
                            const res = await fetch("/api/admin/inquiries", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "mark_whatsapp_sent",
                                inquiryId: waModal.inquiryId,
                                lang: waModal.lang,
                                isReminder: Boolean(waModal.isReminder),
                              }),
                            });
                            const d = await res.json().catch(() => null);
                            if (res.ok && d?.ok) {
                              setInquiries((prev) =>
                                prev.map((row) =>
                                  row.id === waModal.inquiryId
                                    ? {
                                        ...row,
                                        waSentCount: (row.waSentCount || 0) + 1,
                                        waLastSentAt: d.waLastSentAt,
                                      }
                                    : row
                                )
                              );
                              setMsg("Marked inquiry as WhatsApp sent.");
                              setWaModal(null);
                            }
                          }}
                        >
                          <Check className="mr-1 h-3.5 w-3.5" />
                          Mark as Sent
                        </Button>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="w-full sm:w-auto"
                        onClick={() => setWaModal(null)}
                      >
                        Done
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Data Imports */}
          {section === "imports" && <ExcelImportDashboard />}

          {/* Data Sources & Licensing */}
          {section === "sources" && <DataSourcesPanel />}

          {/* Owner Outreach (WhatsApp) */}
          {section === "outreach" && (
            <OwnerOutreachPanel properties={properties} />
          )}

          {/* Content & SEO */}
          {section === "seo" && (
            <SeoGrowthSuite
              redirects={redirects}
              onAddRedirect={async (src, tgt) => {
                const res = await fetch("/api/admin/moderation", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "create_redirect",
                    sourcePath: src,
                    targetPath: tgt,
                  }),
                });
                if (res.ok) {
                  setRedirects((prev) => [
                    {
                      id: `red_${Date.now()}`,
                      sourcePath: src,
                      targetPath: tgt,
                      statusCode: 301,
                      isActive: true,
                    },
                    ...prev,
                  ]);
                  setMsg("301 SEO Redirect added.");
                }
              }}
            />
          )}

          {/* Advertisements */}
          {section === "ads" && (
            <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-[#40243B]">
                    Google AdSense Control Centre (Disabled by Default)
                  </h2>
                  <p className="text-xs text-[#6A5864]">
                    Keep global ads disabled until site approval is granted.
                  </p>
                </div>
                <Button
                  variant={globalAds ? "danger" : "verified"}
                  onClick={() => saveGlobalAds(!globalAds)}
                >
                  {globalAds ? "Disable Global Ads" : "Enable Global Ads"}
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                  value={publisherId}
                  onChange={(e) => setPublisherId(e.target.value)}
                  className="max-w-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => saveGlobalAds(globalAds)}
                >
                  Save Publisher ID
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {placements.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between rounded-lg border border-[#E7E0D7] p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#40243B]">{pl.label}</div>
                      <div className="text-xs text-[#6A5864]">{pl.locationDescription}</div>
                    </div>
                    <Button
                      size="sm"
                      variant={pl.isEnabled ? "primary" : "outline"}
                      onClick={() => toggleSlot(pl.id, !pl.isEnabled)}
                    >
                      {pl.isEnabled ? "Enabled" : "Disabled"}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Governance & Privacy */}
          {section === "governance" && <AdminGovernancePanel />}

          {/* Audit Logs */}
          {section === "audit" && (
            <DataTable
              data={auditLogs}
              columns={auditColumns}
              searchPlaceholder="Search audit logs..."
              searchKeys={(r) => `${r.action} ${r.entityType} ${r.reason || ""}`}
              exportFilename="staysetu-audit-logs.csv"
            />
          )}
        </main>
      </div>

      {/* Super Admin Property Edit & Ordered Photos Modal */}
      {editingProp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-prop-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#E7E0D7] pb-3">
              <div>
                <h2
                  id="admin-edit-prop-title"
                  className="text-lg font-bold text-[#40243B]"
                >
                  Edit Property &amp; Photos
                </h2>
                <p className="text-xs text-[#6A5864]">
                  {editingProp.localityName} · PIN {editingProp.pinCode}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close property editor"
                onClick={() => setEditingProp(null)}
                className="rounded-lg p-1.5 text-[#6A5864] hover:bg-[#FFFAF1] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              {editPropError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {editPropError}
                </div>
              )}

              {/* 1. Basic Info & Location */}
              <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1]/60 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  1. Basic Info &amp; Location
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Property Title *
                  </label>
                  <Input
                    value={editingProp.title}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, title: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Locality
                    </label>
                    <Select
                      value={editingProp.localityId}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          localityId: e.target.value,
                        })
                      }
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      PIN Code
                    </label>
                    <Input
                      maxLength={6}
                      value={editingProp.pinCode}
                      onChange={(e) =>
                        setEditingProp({ ...editingProp, pinCode: e.target.value })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Full Address
                    </label>
                    <Input
                      value={editingProp.addressLine}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          addressLine: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    About / Description
                  </label>
                  <Textarea
                    rows={3}
                    value={editingProp.description}
                    onChange={(e) =>
                      setEditingProp({
                        ...editingProp,
                        description: e.target.value,
                      })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              {/* 2. Pricing & Capacity */}
              <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  2. Pricing &amp; Bed Capacity
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Min Rent (₹)
                    </label>
                    <Input
                      type="number"
                      min={0}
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Max Rent (₹)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={editingProp.maxRent}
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Deposit (₹)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={editingProp.securityDeposit}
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Available Beds
                    </label>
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Total Beds
                    </label>
                    <Input
                      type="number"
                      min={0}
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
                </div>
              </div>

              {/* 3. Classification, Furnishing & Moderation */}
              <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  3. Classification &amp; Moderation
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Type
                    </label>
                    <Select
                      value={editingProp.propertyType}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          propertyType: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="pg">PG</option>
                      <option value="hostel">Hostel</option>
                      <option value="coliving">Co-Living</option>
                      <option value="private_room">Private Room</option>
                      <option value="shared_apartment">Shared Flat</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Gender
                    </label>
                    <Select
                      value={editingProp.genderPolicy}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          genderPolicy: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="boys">Boys</option>
                      <option value="girls">Girls</option>
                      <option value="unisex">Unisex</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Furnishing
                    </label>
                    <Select
                      value={editingProp.furnishedStatus}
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Listing By
                    </label>
                    <Select
                      value={editingProp.listingBy}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          listingBy: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="owner">Direct Owner</option>
                      <option value="operator">Managed Operator</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Status
                    </label>
                    <Select
                      value={editingProp.status}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          status: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="published">Published</option>
                      <option value="pending_review">Pending Review</option>
                      <option value="draft">Draft</option>
                      <option value="suspended">Suspended</option>
                      <option value="archived">Archived</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Verification
                    </label>
                    <Select
                      value={editingProp.verificationStatus}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          verificationStatus: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="unverified">Unverified</option>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 4. Food, Electricity & House Rules */}
              <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                  4. Food, Electricity &amp; House Rules
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      id="edit-food-included"
                      type="checkbox"
                      checked={editingProp.foodIncluded}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          foodIncluded: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#40243B]"
                    />
                    <label
                      htmlFor="edit-food-included"
                      className="text-xs font-semibold text-[#40243B] cursor-pointer"
                    >
                      Meals / Food Included
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Food Type
                    </label>
                    <Select
                      value={editingProp.foodType}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          foodType: e.target.value,
                        })
                      }
                      className="mt-1"
                    >
                      <option value="veg_only">Pure Veg Only</option>
                      <option value="veg_nonveg">Veg &amp; Non-Veg</option>
                      <option value="none">No Food</option>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Electricity Charges
                    </label>
                    <Input
                      value={editingProp.electricityCharges}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          electricityCharges: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Meal Details
                    </label>
                    <Input
                      placeholder="e.g. Breakfast & Dinner included"
                      value={editingProp.mealDetails}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          mealDetails: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Curfew Time
                    </label>
                    <Input
                      value={editingProp.curfewTime}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          curfewTime: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Visitor Policy
                    </label>
                    <Input
                      value={editingProp.visitorPolicy}
                      onChange={(e) =>
                        setEditingProp({
                          ...editingProp,
                          visitorPolicy: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Amenities */}
              {amenities.length > 0 && (
                <div className="space-y-2 rounded-xl border border-[#E7E0D7] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                    5. Amenities ({editingProp.amenityIds.length} selected)
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 max-h-36 overflow-y-auto pt-1">
                    {amenities.map((am) => {
                      const active = editingProp.amenityIds.includes(am.id);
                      return (
                        <button
                          key={am.id}
                          type="button"
                          onClick={() =>
                            setEditingProp({
                              ...editingProp,
                              amenityIds: active
                                ? editingProp.amenityIds.filter((id) => id !== am.id)
                                : [...editingProp.amenityIds, am.id],
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-[#40243B] bg-[#40243B] text-[#FFFAF1]"
                              : "border-[#E7E0D7] bg-[#FFFAF1]/60 text-[#6A5864] hover:border-[#40243B]"
                          }`}
                        >
                          {am.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6. Owner & Contact Details */}
              <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
                    6. Owner &amp; Contact Details
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAttachNewOwner(false)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        !attachNewOwner
                          ? "border-[#40243B] bg-[#40243B] text-[#FFFAF1]"
                          : "border-[#E7E0D7] bg-white text-[#6A5864]"
                      }`}
                    >
                      Select Existing Owner
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttachNewOwner(true)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        attachNewOwner
                          ? "border-[#40243B] bg-[#40243B] text-[#FFFAF1]"
                          : "border-[#E7E0D7] bg-white text-[#6A5864]"
                      }`}
                    >
                      + Attach / Create New Owner
                    </button>
                  </div>
                </div>

                {attachNewOwner ? (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#b6ded6] bg-[#eef7f5]/60 p-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Owner Full Name *
                      </label>
                      <Input
                        placeholder="e.g. Rameshbhai Patel"
                        value={newOwnerForm.name}
                        onChange={(e) =>
                          setNewOwnerForm({ ...newOwnerForm, name: e.target.value })
                        }
                        className="mt-1 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Business / PG Group Name (optional)
                      </label>
                      <Input
                        placeholder="e.g. KRR Hospitality"
                        value={newOwnerForm.businessName}
                        onChange={(e) =>
                          setNewOwnerForm({ ...newOwnerForm, businessName: e.target.value })
                        }
                        className="mt-1 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Owner Mobile / WhatsApp (10 digits) *
                      </label>
                      <Input
                        placeholder="9876543210"
                        value={newOwnerForm.phone}
                        onChange={(e) => {
                          const v = e.target.value;
                          setNewOwnerForm({ ...newOwnerForm, phone: v });
                          if (!editingProp.contactPhone) {
                            setEditingProp({ ...editingProp, contactPhone: v, whatsappNumber: editingProp.whatsappNumber || v });
                          }
                        }}
                        className="mt-1 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Owner Email (optional)
                      </label>
                      <Input
                        type="email"
                        placeholder="Auto-generated if blank"
                        value={newOwnerForm.email}
                        onChange={(e) =>
                          setNewOwnerForm({ ...newOwnerForm, email: e.target.value })
                        }
                        className="mt-1 bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Assigned Owner Account
                      </label>
                      <Select
                        value={editingProp.ownerId}
                        onChange={(e) =>
                          setEditingProp({
                            ...editingProp,
                            ownerId: e.target.value,
                          })
                        }
                        className="mt-1"
                      >
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.role}{u.phone ? ` · ${u.phone}` : ""} · {u.email})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#40243B]">
                        Contact Email
                      </label>
                      <Input
                        type="email"
                        placeholder="owner@example.com"
                        value={editingProp.contactEmail || ""}
                        onChange={(e) =>
                          setEditingProp({
                            ...editingProp,
                            contactEmail: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#40243B]">
                      Contact Phone
                    </label>
                    <Input
                      placeholder="+91 9876543210"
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
                    <label className="block text-xs font-semibold text-[#40243B]">
                      WhatsApp Number
                    </label>
                    <Input
                      placeholder="+91 9876543210"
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
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#40243B] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={editingProp.contactConsent}
                    onChange={(e) =>
                      setEditingProp({
                        ...editingProp,
                        contactConsent: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#126859]"
                  />
                  Show direct phone &amp; WhatsApp publicly on listing (Owner Contact Consent)
                </label>
              </div>

              <PropertyPhotoManager
                images={editingProp.images}
                onChange={(next) =>
                  setEditingProp({ ...editingProp, images: next })
                }
              />

              <div className="flex flex-col-reverse gap-2 border-t border-[#E7E0D7] pt-3 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingProp(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={savingProp}
                  onClick={saveEditedProperty}
                >
                  {savingProp ? "Saving..." : "Save & Sync Live Site"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Property Modal */}
      {addingProp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add new property"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setAddingProp(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E7E0D7] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E7E0D7] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#40243B]">
                  Add New Property (Admin)
                </h2>
                <p className="text-xs text-[#6A5864]">
                  Create and publish a listing directly into the database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingProp(false)}
                className="rounded-lg p-1 text-[#6A5864] hover:bg-[#FFFAF1]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProperty} className="mt-4 space-y-4">
              {createPropError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {createPropError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Property Title *
                </label>
                <Input
                  required
                  minLength={3}
                  placeholder="e.g. SSV PG for Gents"
                  value={newProp.title}
                  onChange={(e) =>
                    setNewProp({ ...newProp, title: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Property Type
                  </label>
                  <Select
                    value={newProp.propertyType}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        propertyType: e.target.value as typeof newProp.propertyType,
                      })
                    }
                    className="mt-1"
                  >
                    <option value="pg">PG</option>
                    <option value="hostel">Hostel</option>
                    <option value="coliving">Co-living</option>
                    <option value="private_room">Private Room</option>
                    <option value="shared_apartment">Shared Flat</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Gender Policy
                  </label>
                  <Select
                    value={newProp.genderPolicy}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        genderPolicy: e.target.value as typeof newProp.genderPolicy,
                      })
                    }
                    className="mt-1"
                  >
                    <option value="boys">Boys / Gents</option>
                    <option value="girls">Girls</option>
                    <option value="unisex">Co-ed / Unisex</option>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Locality *
                  </label>
                  <Select
                    value={newProp.localityId}
                    onChange={(e) =>
                      setNewProp({ ...newProp, localityId: e.target.value })
                    }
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
                  <label className="block text-xs font-semibold text-[#40243B]">
                    6-Digit PIN Code *
                  </label>
                  <Input
                    required
                    pattern="\d{6}"
                    maxLength={6}
                    value={newProp.pinCode}
                    onChange={(e) =>
                      setNewProp({ ...newProp, pinCode: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Full Address *
                </label>
                <Input
                  required
                  minLength={5}
                  placeholder="Street, cross road, landmark, area"
                  value={newProp.addressLine}
                  onChange={(e) =>
                    setNewProp({ ...newProp, addressLine: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#40243B]">
                  Description *
                </label>
                <Textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder="Describe room sharing options, nearby landmarks, and house rules..."
                  value={newProp.description}
                  onChange={(e) =>
                    setNewProp({ ...newProp, description: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Min Rent (₹/mo)
                  </label>
                  <Input
                    type="number"
                    min={1000}
                    required
                    value={newProp.minRent}
                    onChange={(e) =>
                      setNewProp({ ...newProp, minRent: Number(e.target.value) })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Max Rent (₹/mo)
                  </label>
                  <Input
                    type="number"
                    min={1000}
                    required
                    value={newProp.maxRent}
                    onChange={(e) =>
                      setNewProp({ ...newProp, maxRent: Number(e.target.value) })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Deposit (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={newProp.securityDeposit}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        securityDeposit: Number(e.target.value),
                      })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Available Beds
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={newProp.availableBeds}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        availableBeds: Number(e.target.value),
                      })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Total Beds
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={newProp.totalBeds}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        totalBeds: Number(e.target.value),
                      })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Contact Phone
                  </label>
                  <Input
                    placeholder="+91 98XXXXXXXX"
                    value={newProp.contactPhone}
                    onChange={(e) =>
                      setNewProp({ ...newProp, contactPhone: e.target.value })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Listing Status
                  </label>
                  <Select
                    value={newProp.status}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        status: e.target.value as typeof newProp.status,
                      })
                    }
                    className="mt-1"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="draft">Draft</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#40243B]">
                    Verification
                  </label>
                  <Select
                    value={newProp.verificationStatus}
                    onChange={(e) =>
                      setNewProp({
                        ...newProp,
                        verificationStatus: e.target.value as typeof newProp.verificationStatus,
                      })
                    }
                    className="mt-1"
                  >
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="unverified">Unverified</option>
                  </Select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#40243B]">
                    <input
                      type="checkbox"
                      checked={newProp.foodIncluded}
                      onChange={(e) =>
                        setNewProp({ ...newProp, foodIncluded: e.target.checked })
                      }
                    />
                    Meals Included
                  </label>
                </div>
              </div>

              {amenities.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#40243B] mb-1.5">
                    Amenities
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-32 overflow-y-auto rounded-lg border border-[#E7E0D7] p-2.5">
                    {amenities.map((am) => {
                      const checked = newProp.amenityIds.includes(am.id);
                      return (
                        <label
                          key={am.id}
                          className="flex items-center gap-1.5 text-xs text-[#40243B] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewProp({
                                ...newProp,
                                amenityIds: checked
                                  ? newProp.amenityIds.filter((x) => x !== am.id)
                                  : [...newProp.amenityIds, am.id],
                              })
                            }
                          />
                          {am.name}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <PropertyPhotoManager
                images={newProp.images}
                onChange={(next) => setNewProp({ ...newProp, images: next })}
              />

              <div className="flex justify-end gap-2 border-t border-[#E7E0D7] pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddingProp(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creatingProp}>
                  {creatingProp ? "Creating..." : "Create & Save Property"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      {cmdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin command palette"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E7E0D7] bg-white p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Input
              autoFocus
              placeholder="Jump to module (e.g. properties, users, audit)..."
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
            />
            <div className="mt-2 max-h-64 overflow-y-auto space-y-1">
              {navItems
                .filter((n) =>
                  n.label.toLowerCase().includes(cmdQuery.toLowerCase())
                )
                .map((n) => {
                  const Icon = n.icon;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setSection(n.id);
                        setCmdOpen(false);
                        setCmdQuery("");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#40243B] hover:bg-[#FFFAF1] cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-[#AE432E]" />
                      {n.label}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
