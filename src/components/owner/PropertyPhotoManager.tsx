"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PropertyPhotoManagerProps {
  images: string[];
  onChange: (next: string[]) => void;
  maxPhotos?: number;
}

export function PropertyPhotoManager({
  images,
  onChange,
  maxPhotos = 10,
}: PropertyPhotoManagerProps) {
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setUploading(true);
    try {
      const nextImages = [...images];
      for (const file of Array.from(files)) {
        if (nextImages.length >= maxPhotos) {
          setError(`Maximum ${maxPhotos} photos allowed per property.`);
          break;
        }
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/owner/photos", {
          method: "POST",
          body: fd,
        });
        const out = await res.json();
        if (!res.ok) {
          setError(out.error || "Failed to upload image");
          continue;
        }
        if (out.url) {
          nextImages.push(out.url);
        }
      }
      onChange(nextImages);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function handleAddUrl() {
    setError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith("/uploads/") &&
      !trimmed.startsWith("/images/") &&
      !trimmed.startsWith("https://")
    ) {
      setError("Image URL must start with https://, /uploads/, or /images/.");
      return;
    }
    if (images.length >= maxPhotos) {
      setError(`Maximum ${maxPhotos} photos allowed per property.`);
      return;
    }
    onChange([...images, trimmed]);
    setUrlInput("");
  }

  function movePhoto(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  }

  function setCover(idx: number) {
    if (idx <= 0 || idx >= images.length) return;
    const copy = [...images];
    const [picked] = copy.splice(idx, 1);
    onChange([picked, ...copy]);
  }

  function removePhoto(idx: number) {
    onChange(images.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
            Property Photos ({images.length}/{maxPhotos})
          </h3>
          <p className="text-[11px] text-[#6A5864]">
            Upload authorized JPEG, PNG, or WebP photos (max 5 MB each). Photo #1
            is your cover photo.
          </p>
        </div>

        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#40243B] px-3 text-xs font-semibold text-white hover:bg-[#40243B]/90">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? "Uploading..." : "Upload Photos"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploading || images.length >= maxPhotos}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      <div className="rounded-lg border border-[#E7E0D7] bg-white px-3 py-2.5 text-[11px] text-[#40243B]">
        <p className="font-semibold">
          Photo Checklist for Better Inquiries (aim for 4+ clear photos):
        </p>
        <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[#6A5864]">
          <li>• Building Exterior / Gate</li>
          <li>• Bedroom / Sharing Beds</li>
          <li>• Attached / Common Bathroom</li>
          <li>• Dining / Common Area</li>
        </ul>
        <p className="mt-1 text-[10px] text-[#6A5864]">
          Tip: Shoot in bright daylight, hold phone horizontally (landscape), and avoid screenshots or watermarks.
        </p>
      </div>

      {/* Optional Authorized HTTPS URL input */}
      <div className="flex gap-2">
        <Input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Or paste authorized https:// image URL..."
          className="bg-white text-xs"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddUrl}
          disabled={!urlInput.trim() || images.length >= maxPhotos}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          Add URL
        </Button>
      </div>

      {error && (
        <p className="text-xs font-medium text-[#AE432E]" role="alert">
          {error}
        </p>
      )}

      {images.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E7E0D7] bg-white p-4 text-center text-xs text-[#6A5864]">
          No photos added yet. Listings without photos display StaySetu&apos;s
          &ldquo;No property photo available&rdquo; placeholder until you upload.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((src, idx) => (
            <div
              key={`${src}-${idx}`}
              className="group relative overflow-hidden rounded-lg border border-[#E7E0D7] bg-white"
            >
              <div className="relative aspect-[4/3] w-full bg-[#FFFAF1]">
                <img
                  src={src}
                  alt={`Property photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    idx === 0
                      ? "bg-[#DCE78A] text-[#40243B]"
                      : "bg-[#40243B]/80 text-white"
                  }`}
                >
                  {idx === 0 ? "#1 Cover" : `#${idx + 1}`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 border-t border-[#E7E0D7] px-1.5 py-1">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => movePhoto(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move photo ${idx + 1} earlier`}
                    className="rounded p-1 text-[#6A5864] hover:bg-[#FFFAF1] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePhoto(idx, 1)}
                    disabled={idx === images.length - 1}
                    aria-label={`Move photo ${idx + 1} later`}
                    className="rounded p-1 text-[#6A5864] hover:bg-[#FFFAF1] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setCover(idx)}
                      title="Set as cover photo (#1)"
                      aria-label={`Set photo ${idx + 1} as cover`}
                      className="rounded p-1 text-[#40243B] hover:bg-[#DCE78A]/40 cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    title="Remove photo"
                    aria-label={`Remove photo ${idx + 1}`}
                    className="rounded p-1 text-[#AE432E] hover:bg-[#AE432E]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
