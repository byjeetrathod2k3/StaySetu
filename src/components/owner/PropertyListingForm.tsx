"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PropertyPhotoManager } from "@/components/owner/PropertyPhotoManager";
import { formatINR } from "@/lib/utils";

interface PropertyListingFormProps {
  localities: { id: string; name: string }[];
  amenities: { id: string; name: string }[];
  onSuccess?: (result: { id: string; slug: string; status: string }) => void;
}

export function PropertyListingForm({
  localities,
  amenities,
  onSuccess,
}: PropertyListingFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState<
    "pg" | "hostel" | "coliving" | "private_room" | "shared_apartment"
  >("pg");
  const [genderPolicy, setGenderPolicy] = useState<"boys" | "girls" | "unisex">(
    "boys"
  );
  const [localityId, setLocalityId] = useState(
    localities[0]?.id || "loc_navrangpura"
  );
  const [addressLine, setAddressLine] = useState("");
  const [pinCode, setPinCode] = useState("380009");
  const [description, setDescription] = useState("");
  const [minRent, setMinRent] = useState(7500);
  const [securityDeposit, setSecurityDeposit] = useState(7500);
  const [totalBeds, setTotalBeds] = useState(10);
  const [availableBeds, setAvailableBeds] = useState(3);
  const [foodIncluded, setFoodIncluded] = useState(true);
  const [foodType, setFoodType] = useState("veg_only");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [contactConsent, setContactConsent] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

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

  async function handleCreateProperty(submitForReview: boolean) {
    setErrorMsg(null);
    setStatusMsg(null);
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
          maxRent: Number(minRent),
          securityDeposit: Number(securityDeposit),
          totalBeds: Number(totalBeds),
          availableBeds: Number(availableBeds),
          foodIncluded,
          foodType,
          amenityIds: selectedAmenities,
          images,
          contactConsent,
          contactPhone: contactConsent ? contactPhone : undefined,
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
      setStep(1);
      if (onSuccess) {
        onSuccess(data);
      } else {
        router.push("/owner");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-xl border border-[#E7E0D7] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E0D7] pb-3">
        <div>
          <h2 className="text-lg font-bold text-[#40243B]">
            Submit Property Listing (Step {step} of 3)
          </h2>
          <p className="text-xs text-[#6A5864]">
            100% free listing · No brokerage · Photos ordered as shown below
          </p>
        </div>
        <span className="text-xs text-[#6A5864]">Draft autosaved locally</span>
      </div>

      {statusMsg && (
        <div className="mt-4 rounded-lg border border-[#b6ded6] bg-[#eef7f5] p-3 text-xs font-semibold text-[#126859]">
          {statusMsg}
        </div>
      )}

      {step === 1 && (
        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Property Name
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Navrang Residency Boys PG"
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Type
              </label>
              <Select
                value={propertyType}
                onChange={(e) =>
                  setPropertyType(e.target.value as typeof propertyType)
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
                Gender Policy
              </label>
              <Select
                value={genderPolicy}
                onChange={(e) =>
                  setGenderPolicy(e.target.value as typeof genderPolicy)
                }
                className="mt-1"
              >
                <option value="boys">Boys</option>
                <option value="girls">Girls</option>
                <option value="unisex">Unisex / Co-living</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Locality
              </label>
              <Select
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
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
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                maxLength={6}
                className="mt-1"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Street Address
            </label>
            <Input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Near Commerce Six Road, Navrangpura, Ahmedabad"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#40243B]">
              Description (min 20 chars)
            </label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe rooms, nearby landmarks, food, and study environment..."
              className="mt-1"
            />
          </div>
          {errorMsg && (
            <p className="text-xs font-medium text-[#AE432E]">{errorMsg}</p>
          )}
          <div className="flex justify-end">
            <Button
              type="button"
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
                setStep(2);
              }}
            >
              Next: Rent, Photos &amp; Amenities →
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Monthly Rent (₹)
              </label>
              <Input
                type="number"
                value={minRent}
                onChange={(e) => setMinRent(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Deposit (₹)
              </label>
              <Input
                type="number"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Total Beds
              </label>
              <Input
                type="number"
                value={totalBeds}
                onChange={(e) => setTotalBeds(Number(e.target.value))}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#40243B]">
                Available Beds
              </label>
              <Input
                type="number"
                value={availableBeds}
                onChange={(e) => setAvailableBeds(Number(e.target.value))}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#40243B]">
              <input
                type="checkbox"
                checked={foodIncluded}
                onChange={(e) => setFoodIncluded(e.target.checked)}
                className="h-4 w-4 accent-[#40243B]"
              />
              Meals included in rent
            </label>
            <Select
              value={foodType}
              onChange={(e) => setFoodType(e.target.value)}
            >
              <option value="veg_only">Pure Veg Only</option>
              <option value="veg_nonveg">Veg &amp; Non-Veg</option>
              <option value="none">No Meals</option>
            </Select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#40243B]">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {amenities.map((am) => {
                const active = selectedAmenities.includes(am.id);
                return (
                  <button
                    key={am.id}
                    type="button"
                    onClick={() =>
                      setSelectedAmenities((prev) =>
                        active
                          ? prev.filter((x) => x !== am.id)
                          : [...prev, am.id]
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

          <div className="flex justify-between">
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              ← Back
            </Button>
            <Button type="button" onClick={() => setStep(3)}>
              Next: Contact &amp; Preview →
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mt-4 space-y-4">
          <div className="space-y-1 rounded-lg border border-[#E7E0D7] bg-[#FFFAF1] p-4 text-sm">
            <div className="font-bold text-[#40243B]">
              {title || "Untitled Property"}
            </div>
            <div className="text-xs text-[#6A5864]">
              {propertyType.toUpperCase()} · {genderPolicy} ·{" "}
              {formatINR(minRent)}/mo · {availableBeds}/{totalBeds} beds open ·{" "}
              {images.length} photo(s)
            </div>
            <div className="text-xs text-[#6A5864]">
              {addressLine} ({pinCode})
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-[#E7E0D7] p-4">
            <label className="flex cursor-pointer items-start gap-2 text-xs font-medium text-[#162B2B]">
              <input
                type="checkbox"
                checked={contactConsent}
                onChange={(e) => setContactConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#126859]"
              />
              <span>
                I explicitly authorize StaySetu to display my phone number on
                this public listing for direct Call/WhatsApp inquiries.
              </span>
            </label>
            {contactConsent && (
              <Input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98250 XXXXX"
              />
            )}
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-[#AE432E]">{errorMsg}</p>
          )}

          <div className="flex flex-wrap justify-between gap-2">
            <Button type="button" variant="outline" onClick={() => setStep(2)}>
              ← Back
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => handleCreateProperty(false)}
              >
                Save Draft
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={() => handleCreateProperty(true)}
              >
                {submitting ? "Submitting..." : "Submit for Review"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
