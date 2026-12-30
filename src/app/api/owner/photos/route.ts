import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const SUPABASE_BUCKET = "property-photos";

const MIME_BY_EXT: Record<"jpg" | "png" | "webp", string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function detectImageExtension(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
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
        { error: "Image must be between 1 byte and 5 MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImageExtension(buffer);
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported image format. Only valid JPEG, PNG, or WebP files are allowed." },
        { status: 400 }
      );
    }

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
        .upload(objectPath, buffer, {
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
        { ok: true, url: pubData.publicUrl },
        { status: 201 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "properties");
    await fs.mkdir(uploadDir, { recursive: true });

    const destPath = path.join(uploadDir, filename);
    await fs.writeFile(destPath, buffer);

    return NextResponse.json(
      { ok: true, url: `/uploads/properties/${filename}` },
      { status: 201 }
    );
  } catch (err) {
    console.error("Photo upload error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Upload failed: ${detail}` }, { status: 500 });
  }
}
