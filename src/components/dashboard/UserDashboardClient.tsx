"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Download,
  Heart,
  LogOut,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatDateShort } from "@/lib/utils";
import type { PropertyCardDTO } from "@/lib/queries";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PrivacyCentreCard } from "@/components/dashboard/PrivacyCentreCard";

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  isRead: boolean;
}

interface UserDashboardClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    roles: string[];
    occupation: string | null;
    bio: string | null;
    preferredLanguage: string;
    currentCity: string | null;
    preferredLocalities: string[];
    monthlyBudget: number | null;
    moveInDate: string | null;
    profileVisibility: string;
    contactDisclosure: boolean;
    verificationStatus: string;
    avatarUrl: string | null;
    completion: number;
  };
  savedSearches: { id: string; name: string; queryParams: string }[];
  inquiries: { id: string; message: string; status: string; createdAt: string }[];
  recommendedProps: PropertyCardDTO[];
  localities: { slug: string; name: string }[];
}

export function UserDashboardClient({
  user,
  savedSearches,
  inquiries,
  recommendedProps,
  localities,
}: UserDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"profile" | "saved" | "security">(
    "profile"
  );
  const [searches, setSearches] = useState(savedSearches);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);

  // Profile state
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [occupation, setOccupation] = useState(user.occupation || "");
  const [bio, setBio] = useState(user.bio || "");
  const [preferredLanguage, setPreferredLanguage] = useState(user.preferredLanguage || "en");
  const [currentCity, setCurrentCity] = useState(user.currentCity || "Ahmedabad");
  const [monthlyBudget, setMonthlyBudget] = useState(user.monthlyBudget || 9000);
  const [moveInDate, setMoveInDate] = useState(user.moveInDate || "");
  const [profileVisibility, setProfileVisibility] = useState(user.profileVisibility || "registered");
  const [contactDisclosure, setContactDisclosure] = useState(user.contactDisclosure);
  const [completion, setCompletion] = useState(user.completion);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Roommate state
  const [showRoommateForm, setShowRoommateForm] = useState(false);
  const [rmSaved, setRmSaved] = useState(false);
  const [rmError, setRmError] = useState<string | null>(null);
  const [headline, setHeadline] = useState("");
  const [rmBio, setRmBio] = useState("");
  const [listingMode, setListingMode] = useState<"room_wanted" | "room_available">("room_wanted");
  const [occupationType, setOccupationType] = useState<"student" | "working_professional" | "freelancer">("student");
  const [localitySlug, setLocalitySlug] = useState("navrangpura");
  const [rmBudgetMax, setRmBudgetMax] = useState(10000);
  const [foodPreference, setFoodPreference] = useState("veg");
  const [smokingPreference, setSmokingPreference] = useState("non_smoker");
  const [sleepSchedule, setSleepSchedule] = useState("flexible");

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [secMsg, setSecMsg] = useState<string | null>(null);
  const [secErr, setSecErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => setNotifs(d.items || []))
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: phone || null,
          occupation: occupation || null,
          bio: bio || null,
          preferredLanguage,
          currentCity,
          monthlyBudget: Number(monthlyBudget) >= 1000 ? Number(monthlyBudget) : null,
          moveInDate: moveInDate || null,
          profileVisibility,
          contactDisclosure,
        }),
      });
      if (res.ok) {
        const fresh = await fetch("/api/user/profile").then((r) => r.json());
        if (fresh.profile) setCompletion(fresh.profile.completion);
        setProfileMsg("Profile saved.");
      } else {
        const err = await res.json().catch(() => ({}));
        setProfileMsg(err.error || "Could not save profile.");
      }
    } catch {
      setProfileMsg("Network error while saving profile.");
    }
  }

  async function saveRoommateProfile(e: React.FormEvent) {
    e.preventDefault();
    setRmError(null);
    const res = await fetch("/api/roommates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingMode,
        headline,
        bio: rmBio,
        occupationType,
        gender: "prefer_not_to_say",
        preferredLocalities: [localitySlug],
        budgetMin: 4000,
        budgetMax: Number(rmBudgetMax),
        foodPreference,
        smokingPreference,
        sleepSchedule,
        cleanlinessLevel: 4,
        wfhFrequency: "sometimes",
        openToTeamUp: true,
        isVisible: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRmError(data.error || "Could not save profile");
    } else {
      setRmSaved(true);
      setTimeout(() => setRmSaved(false), 3000);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setSecErr(null);
    setSecMsg(null);
    const res = await fetch("/api/user/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSecErr(data.error || "Failed to update password");
    } else {
      setCurrentPassword("");
      setNewPassword("");
      setSecMsg("Password updated.");
    }
  }

  async function deleteSearch(id: string) {
    await fetch(`/api/user/saved-searches?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setSearches((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        "Are you sure you want to permanently delete your StaySetu account and personal data?"
      )
    ) {
      return;
    }
    const res = await fetch("/api/user/account", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      {/* Simple Profile Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E7E0D7] bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#40243B] text-lg font-bold text-[#DCE78A] shrink-0">
            {name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-[#40243B]">{name}</h1>
              <Badge variant="outline">{completion}% complete</Badge>
            </div>
            <p className="text-xs text-[#6A5864]">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/list-property">
            <Button variant="outline" size="sm">
              List Property
            </Button>
          </Link>
          {user.roles.includes("owner") && (
            <Link href="/owner">
              <Button size="sm">Owner Portal</Button>
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Minimal Profile Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E7E0D7] pb-3">
        {[
          { id: "profile" as const, label: "Profile Settings" },
          { id: "saved" as const, label: "Saved & Roommate" },
          { id: "security" as const, label: "Security & Privacy" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
              activeTab === tab.id
                ? "bg-[#40243B] text-white"
                : "border border-[#E7E0D7] bg-white text-[#6A5864] hover:text-[#40243B]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Profile & Preferences Form */}
      {activeTab === "profile" && (
      <form
        onSubmit={saveProfile}
        className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-4"
      >
        <div className="border-b border-[#E7E0D7] pb-3">
          <h2 className="text-lg font-bold text-[#40243B]">
            Your Profile &amp; Stay Preferences
          </h2>
          <p className="text-xs text-[#6A5864]">
            Update your personal details and accommodation preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Full Name *
            </label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Phone Number (Optional)
            </label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98250 XXXXX"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Occupation / College (Optional)
            </label>
            <Input
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="e.g. CEPT Student / Software Engineer"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Current City
            </label>
            <Input
              value={currentCity}
              onChange={(e) => setCurrentCity(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Monthly Budget ₹ (Optional)
            </label>
            <Input
              type="number"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(Number(e.target.value))}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Expected Move-in Date (Optional)
            </label>
            <Input
              type="date"
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Preferred Language
            </label>
            <Select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="mt-1"
            >
              <option value="en">English</option>
              <option value="gu">ગુજરાતી (Gujarati)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Profile Visibility
            </label>
            <Select
              value={profileVisibility}
              onChange={(e) => setProfileVisibility(e.target.value)}
              className="mt-1"
            >
              <option value="registered">Registered Members Only</option>
              <option value="public">Public</option>
              <option value="private">Private (Hidden)</option>
            </Select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#40243B]">
            Short Bio (Optional)
          </label>
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your accommodation preferences..."
            className="mt-1"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[#162B2B] cursor-pointer">
          <input
            type="checkbox"
            checked={contactDisclosure}
            onChange={(e) => setContactDisclosure(e.target.checked)}
            className="h-4 w-4 accent-[#40243B]"
          />
          Allow matched owners/roommates to view my authorized phone number
        </label>

        {profileMsg && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#126859]">
            <CheckCircle2 className="h-4 w-4" />
            {profileMsg}
          </p>
        )}

        <Button type="submit">Save Profile</Button>
      </form>
      )}

      {/* Saved Searches, Inquiries & Notifications */}
      {activeTab === "saved" && (
      <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-[#E7E0D7] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#40243B]">Saved Searches</h2>
            <Link href="/search" className="text-xs font-semibold text-[#AE432E] hover:underline">
              Explore →
            </Link>
          </div>
          {searches.length === 0 ? (
            <p className="mt-2 text-xs text-[#6A5864]">No saved searches yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E7E0D7]">
              {searches.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <Link
                    href={`/search?${s.queryParams}`}
                    className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-[#40243B] hover:text-[#AE432E]"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{s.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteSearch(s.id)}
                    className="shrink-0 py-1 text-[#6A5864] hover:text-[#AE432E] cursor-pointer"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[#E7E0D7] bg-white p-5">
          <h2 className="flex items-center gap-1.5 text-base font-bold text-[#40243B]">
            <Bell className="h-4 w-4 text-[#AE432E]" />
            Activity &amp; Inquiries ({inquiries.length})
          </h2>
          {notifs.length === 0 && inquiries.length === 0 ? (
            <p className="mt-2 text-xs text-[#6A5864]">No recent activity.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {inquiries.slice(0, 3).map((inq) => (
                <li key={inq.id} className="rounded-lg bg-[#FFFAF1] p-2.5">
                  <div className="flex justify-between">
                    <Badge variant="verified">{inq.status}</Badge>
                    <span className="text-[#6A5864]">{formatDateShort(inq.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[#162B2B] line-clamp-2">{inq.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Optional Roommate Profile */}
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#126859]" />
            <h2 className="text-base font-bold text-[#40243B]">Roommate Profile</h2>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowRoommateForm((s) => !s)}
          >
            {showRoommateForm ? "Hide Form" : "Edit Roommate Profile"}
          </Button>
        </div>

        {showRoommateForm && (
          <form onSubmit={saveRoommateProfile} className="space-y-3 pt-2 border-t border-[#E7E0D7]">
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={listingMode}
                onChange={(e) =>
                  setListingMode(e.target.value as "room_wanted" | "room_available")
                }
              >
                <option value="room_wanted">Room Wanted</option>
                <option value="room_available">Room Available</option>
              </Select>
              <Select
                value={occupationType}
                onChange={(e) =>
                  setOccupationType(
                    e.target.value as "student" | "working_professional" | "freelancer"
                  )
                }
              >
                <option value="student">Student</option>
                <option value="working_professional">Working Professional</option>
                <option value="freelancer">Freelancer</option>
              </Select>
            </div>
            <Input
              required
              minLength={10}
              placeholder="Headline (e.g. CEPT student looking for 2BHK near Navrangpura)"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
            <Textarea
              required
              minLength={15}
              placeholder="Short bio: routine, WFH/college schedule, habits..."
              value={rmBio}
              onChange={(e) => setRmBio(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Select value={localitySlug} onChange={(e) => setLocalitySlug(e.target.value)}>
                {localities.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    {l.name}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                value={rmBudgetMax}
                onChange={(e) => setRmBudgetMax(Number(e.target.value))}
                placeholder="Max Budget ₹"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Select value={foodPreference} onChange={(e) => setFoodPreference(e.target.value)}>
                <option value="veg">Veg</option>
                <option value="non_veg">Non-Veg</option>
                <option value="no_preference">Any Food</option>
              </Select>
              <Select value={smokingPreference} onChange={(e) => setSmokingPreference(e.target.value)}>
                <option value="non_smoker">Non-Smoker</option>
                <option value="outside_only">Outside Only</option>
                <option value="okay">Okay</option>
              </Select>
              <Select value={sleepSchedule} onChange={(e) => setSleepSchedule(e.target.value)}>
                <option value="early_bird">Early Bird</option>
                <option value="night_owl">Night Owl</option>
                <option value="flexible">Flexible</option>
              </Select>
            </div>
            {rmError && <p className="text-xs text-[#AE432E]">{rmError}</p>}
            {rmSaved && <p className="text-xs font-semibold text-[#126859]">Roommate profile published!</p>}
            <Button type="submit" size="sm">Publish Roommate Profile</Button>
          </form>
        )}
      </section>

        <div className="text-right">
          <Link href="/saved" className="inline-flex items-center gap-1 text-xs font-semibold text-[#40243B] underline">
            <Heart className="h-3.5 w-3.5" /> View Saved Stays
          </Link>
        </div>
      </div>
      )}
      {activeTab === "security" && (
      <div className="space-y-6">
      <section className="rounded-xl border border-[#E7E0D7] bg-white p-6 space-y-5">
        <form onSubmit={changePassword} className="space-y-3">
          <h2 className="text-base font-bold text-[#40243B]">Change Password</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              type="password"
              required
              placeholder="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              type="password"
              required
              minLength={8}
              placeholder="New password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Button type="submit" size="sm">Update Password</Button>
          </div>
          {secErr && <p className="text-xs text-[#AE432E]">{secErr}</p>}
          {secMsg && <p className="text-xs text-[#126859]">{secMsg}</p>}
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E0D7] pt-4">
          <div className="text-xs text-[#6A5864]">
            DPDP Act 2023: Export a JSON copy of your personal data or permanently delete your account.
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/user/account"
              download="staysetu-my-data.json"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7E0D7] bg-white px-3 text-xs font-semibold text-[#40243B] hover:bg-[#FFFAF1]"
            >
              <Download className="h-4 w-4" />
              Export Data (JSON)
            </a>
            <Button type="button" variant="danger" size="sm" onClick={handleDeleteAccount}>
              <Trash2 className="h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </div>
      </section>

      <PrivacyCentreCard />
      </div>
      )}
    </div>
  );
}
