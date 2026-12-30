"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_DIRECT_SERVER_BYTES,
  computeSavingsPercent,
  detectFileFormat,
  formatBytes,
  processImageForUpload,
  runWithConcurrency,
  uploadImageWithProgress,
} from "@/lib/image-pipeline";

interface PropertyPhotoManagerProps {
  images: string[];
  onChange: (next: string[]) => void;
  maxPhotos?: number;
}

interface UploadQueueItem {
  id: string;
  fileName: string;
  rawFile: File;
  processedFile?: File;
  previewUrl: string | null;
  originalSize: number;
  compressedSize?: number;
  savingsPercent?: number;
  progress: number;
  status: "queued" | "processing" | "uploading" | "done" | "error";
  error?: string;
}

export function PropertyPhotoManager({
  images,
  onChange,
  maxPhotos = 10,
}: PropertyPhotoManagerProps) {
  const [urlInput, setUrlInput] = useState("");
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [replacingIdx, setReplacingIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const latestImagesRef = useRef<string[]>(images);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const queuePreviewsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    latestImagesRef.current = images;
  }, [images]);

  // Revoke any remaining object URLs on unmount to prevent memory leaks
  useEffect(() => {
    const previews = queuePreviewsRef.current;
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  function updateQueueItem(id: string, patch: Partial<UploadQueueItem>) {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function removeQueueItem(id: string) {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        queuePreviewsRef.current.delete(target.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  }

  async function processAndUploadJob(
    jobId: string,
    rawFile: File,
    existingProcessedFile?: File,
    replaceIndex?: number
  ) {
    try {
      let fileToUpload = existingProcessedFile;

      if (!fileToUpload) {
        const detected = await detectFileFormat(rawFile);
        if (detected === "unknown") {
          throw new Error(
            "Unsupported file format. Please select JPEG, PNG, WebP, or HEIC/HEIF photos."
          );
        }

        // Fast-path: JPEG/PNG/WebP <= 4 MB upload directly for fast server-side sharp() optimization.
        // HEIC/HEIF or files > 4 MB convert/pre-shrink once on client to avoid double-uploads or 413 errors.
        if (
          detected !== "heic" &&
          rawFile.size > 0 &&
          rawFile.size <= MAX_DIRECT_SERVER_BYTES
        ) {
          fileToUpload = rawFile;
          updateQueueItem(jobId, {
            processedFile: rawFile,
            status: "uploading",
            progress: 15,
            error: undefined,
          });
        } else {
          updateQueueItem(jobId, {
            status: "processing",
            progress: 10,
            error: undefined,
          });
          const processed = await processImageForUpload(rawFile);
          fileToUpload = processed.file;

          const previewUrl = URL.createObjectURL(processed.file);
          queuePreviewsRef.current.add(previewUrl);

          updateQueueItem(jobId, {
            processedFile: processed.file,
            previewUrl,
            compressedSize: processed.compressedSize,
            savingsPercent: processed.savingsPercent,
            status: "uploading",
            progress: 20,
          });
        }
      } else {
        updateQueueItem(jobId, {
          status: "uploading",
          progress: 20,
          error: undefined,
        });
      }

      let uploadRes;
      try {
        uploadRes = await uploadImageWithProgress(fileToUpload, (pct) => {
          updateQueueItem(jobId, { progress: Math.max(20, pct) });
        });
      } catch (uploadErr) {
        // Fallback: if direct HEIC upload failed on server, convert in browser and retry once
        const msg = uploadErr instanceof Error ? uploadErr.message : "";
        if (fileToUpload === rawFile && msg.toLowerCase().includes("heic")) {
          updateQueueItem(jobId, { status: "processing", progress: 15 });
          const converted = await processImageForUpload(rawFile);
          fileToUpload = converted.file;
          uploadRes = await uploadImageWithProgress(fileToUpload, (pct) => {
            updateQueueItem(jobId, { status: "uploading", progress: Math.max(20, pct) });
          });
        } else {
          throw uploadErr;
        }
      }

      const { url, compressedSize, savingsPercent } = uploadRes;

      const current = [...latestImagesRef.current];
      if (
        typeof replaceIndex === "number" &&
        replaceIndex >= 0 &&
        replaceIndex < current.length
      ) {
        current[replaceIndex] = url;
      } else if (current.length < maxPhotos) {
        current.push(url);
      }
      latestImagesRef.current = current;
      onChange(current);

      const finalCompressedSize = compressedSize ?? fileToUpload.size;
      const finalSavings =
        savingsPercent ?? computeSavingsPercent(rawFile.size, finalCompressedSize);

      updateQueueItem(jobId, {
        status: "done",
        progress: 100,
        compressedSize: finalCompressedSize,
        savingsPercent: finalSavings,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to process or upload image.";
      updateQueueItem(jobId, { status: "error", error: msg });
    }
  }

  async function enqueueFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setError(null);

    const activePendingCount = queue.filter(
      (q) => q.status === "queued" || q.status === "processing" || q.status === "uploading"
    ).length;
    const remainingSlots = Math.max(
      0,
      maxPhotos - latestImagesRef.current.length - activePendingCount
    );

    if (remainingSlots <= 0) {
      setError(`Maximum ${maxPhotos} photos allowed per property.`);
      return;
    }

    const accepted = incoming.slice(0, remainingSlots);
    if (incoming.length > remainingSlots) {
      setError(
        `Only ${remainingSlots} slot(s) remaining (max ${maxPhotos} photos). Extra files were skipped.`
      );
    }

    const newJobs: UploadQueueItem[] = accepted.map((file) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const isDirectPreviewable =
        file.type === "image/jpeg" ||
        file.type === "image/png" ||
        file.type === "image/webp";
      const previewUrl = isDirectPreviewable ? URL.createObjectURL(file) : null;
      if (previewUrl) queuePreviewsRef.current.add(previewUrl);

      return {
        id,
        fileName: file.name,
        rawFile: file,
        previewUrl,
        originalSize: file.size,
        progress: 0,
        status: "queued",
      };
    });

    setQueue((prev) => [...newJobs, ...prev]);

    // Controlled concurrency of 3 keeps batch uploads fast without freezing UI
    await runWithConcurrency(newJobs, 3, async (job) => {
      await processAndUploadJob(job.id, job.rawFile);
    });
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      enqueueFiles(e.target.files);
      e.target.value = "";
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      enqueueFiles(e.dataTransfer.files);
    }
  }

  function triggerReplace(idx: number) {
    setReplacingIdx(idx);
    replaceInputRef.current?.click();
  }

  async function handleReplaceSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const targetIdx = replacingIdx;
    e.target.value = "";
    setReplacingIdx(null);
    if (!file || targetIdx === null) return;

    const id = `replace-${Date.now()}`;
    const job: UploadQueueItem = {
      id,
      fileName: file.name,
      rawFile: file,
      previewUrl: null,
      originalSize: file.size,
      progress: 0,
      status: "queued",
    };
    setQueue((prev) => [job, ...prev]);
    await processAndUploadJob(id, file, undefined, targetIdx);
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

  const isBusy = queue.some(
    (q) => q.status === "queued" || q.status === "processing" || q.status === "uploading"
  );

  return (
    <div className="space-y-3 rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#40243B]">
            Property Photos ({images.length}/{maxPhotos})
          </h3>
          <p className="text-[11px] text-[#6A5864]">
            Supports JPEG, PNG, WebP &amp; HEIC/HEIF. Auto-compressed before upload. Photo #1 is cover.
          </p>
        </div>

        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#40243B] px-3 text-xs font-semibold text-white hover:bg-[#40243B]/90">
          <Upload className="h-3.5 w-3.5" />
          <span>{isBusy ? "Processing..." : "Select Photos"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
            multiple
            disabled={images.length >= maxPhotos}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {/* Hidden single-file input for replacing an existing photo */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        onChange={handleReplaceSelect}
        className="hidden"
      />

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-3 text-center text-xs transition-colors ${
          isDragging
            ? "border-[#40243B] bg-[#DCE78A]/25 text-[#40243B]"
            : "border-[#E7E0D7] bg-white text-[#6A5864]"
        }`}
      >
        Drag &amp; drop multiple photos here (auto-converts iPhone HEIC &amp; compresses large files)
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

      {/* Processing & Upload Queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#40243B]">
            <span>Upload Queue ({queue.length})</span>
            {queue.some((q) => q.status === "done") && (
              <button
                type="button"
                onClick={() =>
                  setQueue((prev) => {
                    prev
                      .filter((q) => q.status === "done")
                      .forEach((q) => {
                        if (q.previewUrl) {
                          URL.revokeObjectURL(q.previewUrl);
                          queuePreviewsRef.current.delete(q.previewUrl);
                        }
                      });
                    return prev.filter((q) => q.status !== "done");
                  })
                }
                className="text-[11px] text-[#6A5864] underline hover:text-[#40243B]"
              >
                Clear completed
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-lg border border-[#E7E0D7] bg-white p-2 text-xs"
              >
                <div className="h-10 w-12 shrink-0 overflow-hidden rounded bg-[#FAF4E8]">
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-[#6A5864]">
                      IMG
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-[#40243B]">
                      {item.fileName}
                    </span>
                    <span className="shrink-0 text-[10px] text-[#6A5864]">
                      {formatBytes(item.originalSize)}
                      {item.compressedSize !== undefined &&
                        ` → ${formatBytes(item.compressedSize)}`}
                      {item.savingsPercent && item.savingsPercent > 0
                        ? ` (-${item.savingsPercent}%)`
                        : ""}
                    </span>
                  </div>

                  {(item.status === "processing" || item.status === "uploading") && (
                    <div className="mt-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FAF4E8]">
                        <div
                          className="h-full bg-[#40243B] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#6A5864]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {item.status === "processing"
                          ? "Optimizing & converting..."
                          : `Uploading ${item.progress}%...`}
                      </p>
                    </div>
                  )}

                  {item.status === "done" && (
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Uploaded
                    </p>
                  )}

                  {item.status === "error" && (
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-[#AE432E]">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.error}</span>
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {item.status === "error" && (
                    <button
                      type="button"
                      onClick={() =>
                        processAndUploadJob(
                          item.id,
                          item.rawFile,
                          item.processedFile
                        )
                      }
                      title="Retry upload"
                      aria-label={`Retry ${item.fileName}`}
                      className="rounded p-1 text-[#40243B] hover:bg-[#FAF4E8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {(item.status === "error" || item.status === "done") && (
                    <button
                      type="button"
                      onClick={() => removeQueueItem(item.id)}
                      title="Dismiss"
                      aria-label={`Dismiss ${item.fileName}`}
                      className="rounded p-1 text-[#6A5864] hover:bg-[#FAF4E8]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Authorized HTTPS URL input */}
      <div className="flex flex-col gap-2 sm:flex-row">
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
          className="shrink-0"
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
                  loading="lazy"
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
                  <button
                    type="button"
                    onClick={() => triggerReplace(idx)}
                    title="Replace photo"
                    aria-label={`Replace photo ${idx + 1}`}
                    className="rounded p-1 text-[#6A5864] hover:bg-[#FFFAF1] hover:text-[#40243B] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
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
