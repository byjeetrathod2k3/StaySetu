import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB raw input (4.5 MB on Vercel serverless edge)
const SUPABASE_BUCKET = "property-photos";

type ServerFormat = "jpg" | "png" | "webp" | "heic";

const MIME_BY_EXT: Record<"jpg" | "png" | "webp", string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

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

function detectImageExtension(buf: Buffer): ServerFormat | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    if (HEIC_BRANDS.has(brand)) {
      return "heic";
    }
  }
  return null;
}

async function optimizeImageOnServer(
  buffer: Buffer,
  detected: ServerFormat
): Promise<{ outputBuffer: Buffer; ext: "jpg" | "png" | "webp" }> {
  let workingBuffer: Buffer = buffer;
  let workingFormat: "jpg" | "png" | "webp" = detected === "heic" ? "jpg" : detected;

  if (detected === "heic") {
    try {
      const heicConvert = (await import("heic-convert")).default;
      const converted = await heicConvert({
        buffer,
        format: "JPEG",
        quality: 0.9,
      });
      workingBuffer = Buffer.isBuffer(converted)
        ? converted
        : Buffer.from(
            converted instanceof ArrayBuffer
              ? new Uint8Array(converted)
              : converted
          );
      workingFormat = "jpg";
    } catch (err) {
      throw new Error(
        err instanceof Error
          ? `HEIC conversion failed on server: ${err.message}`
          : "HEIC conversion failed on server."
      );
    }
  }

  try {
    const sharpMod = await import("sharp");
    const sharp = sharpMod.default;
    // .rotate() applies EXIF orientation without cropping, stretching, or resizing
    // effort: 2 keeps server compression fast (~2-3x faster than effort: 4)
    const webpBuf = await sharp(workingBuffer)
      .rotate()
      .webp({ quality: 80, effort: 2 })
      .toBuffer();

    if (detected === "heic" || webpBuf.length < workingBuffer.length) {
      return { outputBuffer: webpBuf, ext: "webp" };
    }
    return { outputBuffer: workingBuffer, ext: workingFormat };
  } catch {
    return { outputBuffer: workingBuffer, ext: workingFormat };
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 10 MB" },
        { status: 400 }
      );
    }

    const rawBuffer: Buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageExtension(rawBuffer);
    if (!detected) {
      return NextResponse.json(
        {
          error:
            "Unsupported image format. Only valid JPEG, PNG, WebP, or HEIC/HEIF files are allowed.",
        },
        { status: 400 }
      );
    }

    let outputBuffer: Buffer = rawBuffer;
    let ext: "jpg" | "png" | "webp";
    try {
      const optimized = await optimizeImageOnServer(rawBuffer, detected);
      outputBuffer = optimized.outputBuffer;
      ext = optimized.ext;
    } catch (convErr) {
      return NextResponse.json(
        {
          error:
            convErr instanceof Error
              ? convErr.message
              : "Could not convert image.",
        },
        { status: 400 }
      );
    }

    const originalSize = rawBuffer.length;
    const compressedSize = outputBuffer.length;
    const savingsPercent =
      compressedSize < originalSize
        ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
        : 0;

    const filename = `${crypto.randomUUID()}.${ext}`;
    const sb = getSupabaseAdmin();
    if (sb) {
      const { data: bucketData } = await sb.storage.getBucket(SUPABASE_BUCKET);
      if (!bucketData) {
        const { error: bucketErr } = await sb.storage.createBucket(
          SUPABASE_BUCKET,
          {
            public: true,
            fileSizeLimit: MAX_BYTES,
            allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
          }
        );
        if (bucketErr && !bucketErr.message.toLowerCase().includes("already")) {
          throw bucketErr;
        }
      }

      const objectPath = `properties/${filename}`;
      const { error: uploadErr } = await sb.storage
        .from(SUPABASE_BUCKET)
        .upload(objectPath, outputBuffer, {
          contentType: MIME_BY_EXT[ext],
          cacheControl: "31536000",
          upsert: false,
        });
      if (uploadErr) {
        throw uploadErr;
      }

      const { data: pubData } = sb.storage
        .from(SUPABASE_BUCKET)
        .getPublicUrl(objectPath);

      return NextResponse.json(
        {
          ok: true,
          url: pubData.publicUrl,
          originalSize,
          compressedSize,
          savingsPercent,
        },
        { status: 201 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "properties");
    await fs.mkdir(uploadDir, { recursive: true });

    const destPath = path.join(uploadDir, filename);
    await fs.writeFile(destPath, outputBuffer);

    return NextResponse.json(
      {
        ok: true,
        url: `/uploads/properties/${filename}`,
        originalSize,
        compressedSize,
        savingsPercent,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Photo upload error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Upload failed: ${detail}` }, { status: 500 });
  }
}
