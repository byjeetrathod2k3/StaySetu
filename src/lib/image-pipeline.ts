/**
 * Client-side pre-upload image validation, HEIC/HEIF conversion,
 * EXIF-safe decoding, intelligent compression, and XHR upload with progress.
 */

export type DetectedImageFormat = "jpeg" | "png" | "webp" | "heic" | "unknown";

export const MAX_INPUT_BYTES = 25 * 1024 * 1024; // 25 MB raw input guard
export const MAX_DIRECT_SERVER_BYTES = 4 * 1024 * 1024; // 4 MB safe under Vercel's 4.5 MB limit
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB server limit
const MAX_CANVAS_DIMENSION = 4096; // Browser 2D canvas safety ceiling

const HEIC_BRANDS = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "mif1",
  "msf1",
  "heif",
]);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeSavingsPercent(
  originalBytes: number,
  compressedBytes: number
): number {
  if (originalBytes <= 0 || compressedBytes >= originalBytes) return 0;
  return Math.round(((originalBytes - compressedBytes) / originalBytes) * 100);
}

export function detectImageFormatFromBytes(
  bytes: Uint8Array,
  mimeType = "",
  fileName = ""
): DetectedImageFormat {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (bytes.length >= 12) {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (riff === "RIFF" && webp === "WEBP") {
      return "webp";
    }
    const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (ftyp === "ftyp") {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
      if (HEIC_BRANDS.has(brand)) {
        return "heic";
      }
    }
  }

  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  if (
    lowerMime.includes("heic") ||
    lowerMime.includes("heif") ||
    lowerName.endsWith(".heic") ||
    lowerName.endsWith(".heif")
  ) {
    return "heic";
  }
  if (lowerMime === "image/jpeg" || lowerMime === "image/jpg") return "jpeg";
  if (lowerMime === "image/png") return "png";
  if (lowerMime === "image/webp") return "webp";
  return "unknown";
}

export async function detectFileFormat(file: File): Promise<DetectedImageFormat> {
  const slice = await file.slice(0, 16).arrayBuffer();
  return detectImageFormatFromBytes(
    new Uint8Array(slice),
    file.type,
    file.name
  );
}

function replaceExtension(fileName: string, newExt: string): string {
  const base = fileName.replace(/\.[^/.]+$/, "");
  return `${base || "photo"}.${newExt}`;
}

async function decodeToBitmap(blob: Blob): Promise<{
  width: number;
  height: number;
  drawToCanvas: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: "from-image",
      });
      return {
        width: bitmap.width,
        height: bitmap.height,
        drawToCanvas: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      drawToCanvas: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), mimeType, quality);
  });
}

export interface ProcessedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  originalFormat: DetectedImageFormat;
  outputMime: string;
  savingsPercent: number;
  wasConverted: boolean;
}

export async function processImageForUpload(
  file: File
): Promise<ProcessedImageResult> {
  if (file.size === 0) {
    throw new Error("File is empty (0 bytes).");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Maximum allowed input is ${formatBytes(MAX_INPUT_BYTES)}.`
    );
  }

  const format = await detectFileFormat(file);
  if (format === "unknown") {
    throw new Error(
      "Unsupported file format. Please select JPEG, PNG, WebP, or HEIC/HEIF photos."
    );
  }

  let workingBlob: Blob = file;
  let wasConverted = false;

  if (format === "heic") {
    // Try native hardware decode first (instant on iOS/macOS Safari, zero WASM download)
    let nativeDecoded = false;
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file, {
          imageOrientation: "from-image",
        });
        bitmap.close();
        nativeDecoded = true;
      } catch {
        nativeDecoded = false;
      }
    }

    if (!nativeDecoded) {
      try {
        const heic2any = (await import("heic2any")).default;
        const converted = await Promise.race([
          heic2any({
            blob: file,
            toType: "image/jpeg",
            quality: 0.85,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error("HEIC conversion timed out after 15s.")),
              15_000
            )
          ),
        ]);
        workingBlob = Array.isArray(converted) ? converted[0] : converted;
        wasConverted = true;
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : "Could not convert HEIC/HEIF image.";
        throw new Error(`HEIC conversion failed: ${msg}`);
      }
    }
  }

  const decoded = await decodeToBitmap(workingBlob);
  let targetW = decoded.width;
  let targetH = decoded.height;

  if (targetW <= 0 || targetH <= 0) {
    decoded.cleanup();
    throw new Error("Invalid image dimensions.");
  }

  // Only scale down if exceeding browser 2D canvas safety ceiling (preserves aspect ratio)
  const maxDim = Math.max(targetW, targetH);
  if (maxDim > MAX_CANVAS_DIMENSION) {
    const ratio = MAX_CANVAS_DIMENSION / maxDim;
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    decoded.cleanup();
    throw new Error("Browser canvas context unavailable.");
  }

  try {
    decoded.drawToCanvas(ctx, targetW, targetH);
  } finally {
    decoded.cleanup();
  }

  // Single fast pass at 0.82 (server sharp() handles final WebP optimization)
  let targetMime = "image/webp";
  let targetExt = "webp";
  let bestBlob = await canvasToBlob(canvas, targetMime, 0.82);

  if (!bestBlob || bestBlob.type !== "image/webp") {
    targetMime = format === "png" ? "image/png" : "image/jpeg";
    targetExt = format === "png" ? "png" : "jpg";
    bestBlob = await canvasToBlob(canvas, targetMime, 0.82);
  }

  // Only do one additional pass if still above the 4 MB serverless upload limit
  if (bestBlob && bestBlob.size > MAX_DIRECT_SERVER_BYTES && targetMime !== "image/png") {
    const candidate = await canvasToBlob(canvas, targetMime, 0.68);
    if (candidate) {
      bestBlob = candidate;
    }
  }

  // Release canvas memory immediately
  canvas.width = 0;
  canvas.height = 0;

  if (!bestBlob) {
    throw new Error("Failed to encode compressed image.");
  }

  // Preserve original file if already a valid server format under 5 MB and compression didn't save space
  if (
    !wasConverted &&
    format !== "heic" &&
    file.size <= MAX_UPLOAD_BYTES &&
    bestBlob.size >= file.size
  ) {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      width: targetW,
      height: targetH,
      originalFormat: format,
      outputMime: file.type || `image/${format === "jpeg" ? "jpeg" : format}`,
      savingsPercent: 0,
      wasConverted: false,
    };
  }

  if (bestBlob.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `Compressed image is still ${formatBytes(bestBlob.size)} (max ${formatBytes(MAX_UPLOAD_BYTES)}). Please choose a smaller photo.`
    );
  }

  const outputFile = new File(
    [bestBlob],
    replaceExtension(file.name, targetExt),
    {
      type: targetMime,
      lastModified: Date.now(),
    }
  );

  return {
    file: outputFile,
    originalSize: file.size,
    compressedSize: outputFile.size,
    width: targetW,
    height: targetH,
    originalFormat: format,
    outputMime: targetMime,
    savingsPercent: computeSavingsPercent(file.size, outputFile.size),
    wasConverted: wasConverted || targetMime !== file.type,
  };
}

export interface UploadResult {
  url: string;
  originalSize?: number;
  compressedSize?: number;
  savingsPercent?: number;
}

export function uploadImageWithProgress(
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/owner/photos");
    xhr.timeout = 60_000;

    if (signal) {
      if (signal.aborted) {
        reject(new Error("Upload cancelled."));
        return;
      }
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300 && data.url) {
          onProgress(100);
          resolve({
            url: String(data.url),
            originalSize: typeof data.originalSize === "number" ? data.originalSize : undefined,
            compressedSize: typeof data.compressedSize === "number" ? data.compressedSize : undefined,
            savingsPercent: typeof data.savingsPercent === "number" ? data.savingsPercent : undefined,
          });
        } else {
          reject(new Error(data.error || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Please retry."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));

    const fd = new FormData();
    fd.append("file", file);
    xhr.send(fd);
  });
}

export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let idx = 0;
  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (idx < items.length) {
        const current = items[idx++];
        await worker(current);
      }
    }
  );
  await Promise.all(runners);
}
